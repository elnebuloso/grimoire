import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { Refusal } from '#lib/forms.js';
import { ENCRYPTION_KEY, GIT_ALLOWED_HOSTS, SYNC_SCHEDULE, TZ } from '$app/env/private';
import { countKeysWithout } from '#lib/server/api-keys.js';
import { database } from '#lib/server/db/index.js';
import { unreadableTokens } from '#lib/server/instance-export.js';
import { deleteSource } from '#lib/server/db/sources.js';
import { cancelSync, requestSyncInBackground, runningSyncs } from '#lib/server/sync/index.js';
import { redactUrl } from '#lib/server/redact-url.js';
import { connectionPolicy } from '#lib/server/sync/connection-policy.js';
import { nextRun } from '#lib/server/sync/schedule.js';
import { checkAccess, checkSourceAccess } from '#lib/server/admin/source-access.js';
import { directoryKey } from '#lib/server/admin/duplicates.js';
import { readFormSecret } from '#lib/server/admin/form-secret.js';
import { addExclusions, readSourceFields, type OverlapFix } from '#lib/source-fields.js';
import { dateIn } from '#lib/time-zone.js';
import { m } from '#lib/paraglide/messages.js';
import {
	changeSourceSlug,
	findSource,
	locationProblem,
	newSlugProblem,
	parseIdParam,
	saveSource,
	savingChanges,
	setSourcePaused,
	sourceConflict,
	sourceProblem,
	storedSource,
	suggestedName,
	type SourceConflict,
	type SourceForm,
	type SourceSettings,
	type SavingChanges,
	type StoredSource
} from '#lib/server/admin/sources.js';
import { unmatchedExclusions } from '#lib/server/sync/unmatched-exclusions.js';
import { overlapsOf, previewPage, sourceStatus } from '#lib/server/admin/status.js';
import { readSettings, syncsAutomatically } from '#lib/server/settings.js';

/** A 404 that the error page tells from that of an address that never was one. */
function sourceGone(): never {
	error(404, m.error_source_gone(), { gone: 'source' });
}

/** The source of the page; undefined for `/manage/sources/new`. */
function sourceFor(params: { id: string }): SourceSettings | undefined {
	const id = parseIdParam(params.id);
	if (id === 'new') return undefined;
	if (!id) error(404);
	return findSource(database(), id) ?? sourceGone();
}

export const load: PageServerLoad = ({ params, url }) => {
	const source = sourceFor(params);
	// A new source has its settings only.
	if (!source && params.tab) error(404);
	const schedule = source?.schedule ?? SYNC_SCHEDULE;
	const previewFile = url.searchParams.get('preview');
	// A preview link from before the sub pages: the preview lives on Pages now.
	if (source && previewFile !== null && !params.tab)
		redirect(303, `${url.pathname}/pages${url.search}`);
	const { syncsPaused } = readSettings(database());
	const tab = params.tab ?? 'status';
	// Only what the tab shows; the head needs the state and the overlaps, which every tab gets.
	const status =
		source &&
		sourceStatus(database(), source.id, {
			pages: tab === 'pages',
			history: tab === 'history',
			deadLinks: tab === 'status'
		});
	return {
		source,
		tab,
		// Only whether: the token itself never reaches the page.
		tokenUnreadable:
			source !== undefined &&
			unreadableTokens(database(), ENCRYPTION_KEY.sourceTokens, [source.slug]).length > 0,
		status,
		unmatchedExclusions: unmatchedExclusions(status?.warnings ?? []),
		overlaps: source ? overlapsOf(database(), source.id) : [],
		keysWithout: source && countKeysWithout(database(), source.id, dateIn(TZ, new Date())),
		syncs: runningSyncs(),
		preview:
			source && previewFile
				? {
						file: previewFile,
						snippets: previewPage(database(), source.slug, previewFile)
					}
				: undefined,
		globalSchedule: SYNC_SCHEDULE,
		syncsPaused,
		nextCheck:
			source?.paused || syncsPaused ? undefined : nextRun(schedule, new Date(), TZ)?.toISOString()
	};
};

/**
 * The form as sent, the values to send back into it, and the problem of a damaged carried token.
 * Secrets are not sent back, not even into the form they came from: an entered token returns only
 * encrypted, so a test or a rejected save keeps it without the page ever holding it in plain text.
 */
function readSourceForm(data: FormData) {
	const fields = readSourceFields(data);
	const token = readFormSecret(data, ENCRYPTION_KEY.formSecrets);
	const form: SourceForm = { ...fields, token: token.value, removeToken: token.remove };
	const values = {
		...fields,
		gitUrl: redactUrl(fields.gitUrl),
		removeToken: token.remove,
		encryptedToken: token.sealed
	};
	const damaged = token.damaged ? { error: m.error_token_damaged(), field: 'token' } : undefined;
	return { form, values, damaged };
}

/**
 * Why the source in `form` cannot be saved as the Git server answers, as the form shows it;
 * undefined when it may be. A saved source left without a page asks for the confirmation box; a new
 * one was told so by its first step.
 */
async function accessProblem(
	stored: StoredSource | undefined,
	form: SourceForm,
	changes: SavingChanges,
	emptyConfirmed: boolean
): Promise<Refusal | undefined> {
	const ask = (countPages: boolean) =>
		checkAccess(
			ENCRYPTION_KEY.sourceTokens,
			stored,
			form,
			connectionPolicy(GIT_ALLOWED_HOSTS),
			countPages
		);
	const required = changes.access || changes.location;
	if (stored && changes.index && !emptyConfirmed) {
		const counted = await ask(true);
		if (!('error' in counted)) {
			return counted.pages === 0
				? { error: m.source_found_none(), field: 'confirmEmpty' }
				: undefined;
		}
		// What a save without the count would not have asked for must not refuse it: of a whole
		// repository there is no path to look up.
		if (required && directoryKey(form.path) !== '') return counted;
	}
	if (!required) return undefined;
	const access = await ask(false);
	return 'error' in access ? access : undefined;
}

/**
 * What the form shows for a conflict: a refused duplicate, or an overlap not yet confirmed, which
 * asks for the confirmation box.
 */
function conflictAnswer(
	conflict: SourceConflict | undefined,
	overlapConfirmed: boolean
): (Refusal & { overlapFixes?: OverlapFix[] }) | undefined {
	if (conflict?.kind === 'duplicate')
		return { error: m.error_source_duplicate({ name: conflict.names[0] }), field: 'path' };
	if (conflict?.kind === 'overlap' && !overlapConfirmed) {
		return {
			error: m.warning_source_overlap({
				names: conflict.names.map((name) => m.quoted_name({ name })).join(', ')
			}),
			field: 'confirmOverlap',
			overlapFixes: conflict.fixes
		};
	}
	return undefined;
}

// What a save is based on, without the outcome of the last sync, which a sync may change at any
// time.
function settingsOf(stored: StoredSource | undefined): string {
	return JSON.stringify(stored && { ...stored, error: undefined }) ?? '';
}

export const actions = {
	/**
	 * The first step of a new source: everything about its repository, before it gets a name. Sent
	 * again from the second with `addExclusions`, the ones that end an overlap.
	 */
	check: async ({ request, params }) => {
		if (sourceFor(params)) error(404);
		const data = await request.formData();
		const added = data.get('addExclusions');
		if (typeof added === 'string') {
			const entered = String(data.get('exclusions') ?? '');
			data.set('exclusions', addExclusions(entered, added.split(/\r?\n/)));
		}
		const { form, values, damaged } = readSourceForm(data);
		const problem = damaged ?? locationProblem(undefined, form);
		if (problem) return fail(400, { ...problem, values });
		const conflict = sourceConflict(database(), undefined, undefined, form);
		if (conflict?.kind === 'duplicate')
			return fail(400, { ...conflictAnswer(conflict, false)!, values });
		const access = await checkAccess(
			ENCRYPTION_KEY.sourceTokens,
			undefined,
			form,
			connectionPolicy(GIT_ALLOWED_HOSTS),
			true
		);
		if ('error' in access) return fail(400, { ...access, values });
		// A name nobody typed follows the repository, also when that changes on a way back.
		const name = suggestedName(form.gitUrl);
		const typed = form.name.trim() && form.name !== data.get('suggestedName');
		return {
			// Overlaps do not hold up the second step: it asks for their confirmation.
			...conflictAnswer(conflict, false),
			found: {
				pages: access.pages ?? 0,
				wholeRepository: directoryKey(form.path) === '',
				name
			},
			values: typed ? values : { ...values, name }
		};
	},
	save: async ({ request, params }) => {
		const source = sourceFor(params);
		const data = await request.formData();
		const { form, values, damaged } = readSourceForm(data);
		const db = database();
		const stored = storedSource(db, source?.id);
		const changes = savingChanges(stored, form);
		const problem = damaged ?? sourceProblem(db, source?.id, stored, form);
		if (problem) return fail(400, { ...problem, values });
		const confirmed = data.get('confirmOverlap') === 'on';
		const conflict = conflictAnswer(sourceConflict(db, source?.id, stored, form), confirmed);
		if (conflict) return fail(400, { ...conflict, values });

		const emptyConfirmed = data.get('confirmEmpty') === 'on';
		const refused = await accessProblem(stored, form, changes, emptyConfirmed);
		if (refused) return fail(400, { ...refused, values });
		// The Git server may take seconds; another save may have changed this source, taken its name
		// or added the same documentation meanwhile. No await follows, so nothing changes between
		// these checks and the write.
		const current = storedSource(db, source?.id);
		// Deleted in another tab.
		if (source && !current) sourceGone();
		if (settingsOf(current) !== settingsOf(stored)) {
			return fail(400, { error: m.error_source_changed(), values });
		}
		const lateProblem = sourceProblem(db, source?.id, stored, form);
		if (lateProblem) return fail(400, { ...lateProblem, values });
		const late = conflictAnswer(sourceConflict(db, source?.id, stored, form), confirmed);
		if (late) return fail(400, { ...late, values });

		const result = saveSource(db, ENCRYPTION_KEY.sourceTokens, source?.id, form, changes);
		// Deleted in another tab while the Git server was asked.
		if (result === 'not-found') sourceGone();

		// Forced only when the index changes, so a changed path or exclusions take effect without
		// waiting for a new commit; a forced sync of a large source holds every other one for minutes.
		// Changed access gets a run of its own: one already running still uses the old token.
		// Read anew: it may have been paused while the Git server was asked.
		const syncs = syncsAutomatically(db, findSource(db, result.id)!);
		if (syncs) {
			requestSyncInBackground(result.id, { force: changes.reindex, fresh: changes.access });
		}
		// A new source opens on its status; saved settings stay in view, and the answer says
		// whether a sync of the whole source started or only a check for a new commit.
		if (!source) redirect(303, `/manage/sources/${result.id}`);
		return { saved: true, reindexing: syncs && changes.reindex };
	},
	test: async ({ request, params }) => {
		// Only the remote, not `sourceProblem`: access can be tested before the source is named.
		const source = sourceFor(params);
		const { form, values, damaged } = readSourceForm(await request.formData());
		if (damaged) return fail(400, { ...damaged, values });
		const access = await checkSourceAccess(
			database(),
			ENCRYPTION_KEY.sourceTokens,
			source?.id,
			form,
			connectionPolicy(GIT_ALLOWED_HOSTS)
		);
		return { access, values };
	},
	sync: async ({ params, url }) => {
		const source = sourceFor(params);
		if (!source) error(404);
		// Not awaited: the sync waits for every one queued before it, longer than a reverse proxy
		// keeps a request open. The page shows that it is pending, and its outcome once it ends.
		requestSyncInBackground(source.id, { force: true });
		// Back to the page by GET, so reloading it for the outcome does not queue another sync.
		redirect(303, url.pathname);
	},
	cancel: async ({ params, url }) => {
		const source = sourceFor(params);
		if (!source) error(404);
		await cancelSync(source.id);
		redirect(303, url.pathname);
	},
	pause: async ({ request, params }) => {
		const source = sourceFor(params);
		if (!source) error(404);
		const paused = (await request.formData()).get('paused') === 'on';
		setSourcePaused(database(), source.id, paused);
		// As saving does: a source back in polling is checked now, not at its next time.
		if (source.paused && syncsAutomatically(database(), { paused })) {
			requestSyncInBackground(source.id, { force: false });
		}
		return { paused };
	},
	/** Whether the slug may be changed to this, asked before the change is confirmed. */
	checkSlug: async ({ request, params }) => {
		const source = sourceFor(params);
		if (!source) error(404);
		const slug = String((await request.formData()).get('slug') ?? '');
		const refusal = newSlugProblem(database(), source, slug);
		return refusal ? fail(400, refusal) : { slugFree: true };
	},
	slug: async ({ request, params }) => {
		const source = sourceFor(params);
		if (!source) error(404);
		const data = await request.formData();
		const form = {
			slug: String(data.get('slug') ?? ''),
			confirmation: String(data.get('confirmation') ?? '')
		};
		const changed = changeSourceSlug(database(), source.id, form);
		if (changed === 'not-found') sourceGone();
		if ('error' in changed) {
			return fail(400, changed);
		}
		return { slugChanged: true };
	},
	delete: async ({ request, params }) => {
		const source = sourceFor(params);
		if (!source) redirect(303, '/manage/sources');
		// The dialog asks for the slug too; this holds for any client.
		const confirmation = String((await request.formData()).get('confirmation') ?? '');
		if (confirmation !== source.slug)
			return fail(400, {
				error: m.error_slug_confirmation({ slug: source.slug }),
				field: 'confirmation'
			});
		await deleteSource(database(), source.id);
		redirect(303, '/manage/sources');
	}
} satisfies Actions;
