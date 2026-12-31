import type { DatabaseSync } from 'node:sqlite';
import { redactUrl } from '../redact-url';
import { parseSchedule } from '../sync/schedule';
import type {
	OverlapFix,
	SourceFields,
	StoredSourceFields,
	Visibility
} from '#lib/source-fields.js';
import { encryptSecret } from '../secret-encryption';
import { m } from '#lib/paraglide/messages.js';
import { isSlug, MAX_NAME_LENGTH, MAX_SLUG_LENGTH, slugify } from '../../slug';
import {
	compareSources,
	directoryKey,
	repositoryKey,
	resolvingExclusion,
	type Overlap
} from './duplicates';
import type { Refusal } from '#lib/forms.js';

/** A new slug, and the current one typed again to show the admin knows what changes. */
export interface SlugChangeForm {
	slug: string;
	confirmation: string;
}

/** A source as the management area may show it: the access token is reduced to whether there is one. */
export interface SourceSettings extends StoredSourceFields {
	id: number;
	slug: string;
	hasToken: boolean;
}

export interface SourceForm extends SourceFields {
	/** Empty keeps the stored token. */
	token: string;
	removeToken: boolean;
}

export type SaveResult = { id: number } | { error: string };

function nameProblem(name: string): string | undefined {
	if (!name.trim()) return m.error_name_missing();
	if (name.trim().length > MAX_NAME_LENGTH) return m.error_name_too_long({ max: MAX_NAME_LENGTH });
	return undefined;
}

interface SourceRow {
	id: number;
	slug: string;
	name: string;
	description: string;
	git_url: string;
	docs_url: string | null;
	branch: string;
	path: string;
	exclusions: string;
	sync_schedule: string | null;
	paused: number;
	visibility: Visibility;
	username: string | null;
	has_token: number;
}

const SOURCE_COLUMNS = `id, slug, name, description, git_url, docs_url, branch, path, exclusions, sync_schedule, paused,
	visibility, username, encrypted_token IS NOT NULL AS has_token`;

function toSettings(row: SourceRow): SourceSettings {
	return {
		id: row.id,
		slug: row.slug,
		name: row.name,
		description: row.description,
		gitUrl: redactUrl(row.git_url),
		docsUrl: row.docs_url,
		branch: row.branch,
		path: row.path,
		exclusions: JSON.parse(row.exclusions) as string[],
		schedule: row.sync_schedule,
		paused: row.paused === 1,
		visibility: row.visibility,
		username: row.username,
		hasToken: row.has_token === 1
	};
}

export function listSources(db: DatabaseSync): SourceSettings[] {
	const rows = db
		.prepare(`SELECT ${SOURCE_COLUMNS} FROM sources ORDER BY slug`)
		.all() as unknown as SourceRow[];
	return rows.map(toSettings);
}

export function findSource(db: DatabaseSync, sourceId: number): SourceSettings | undefined {
	const row = db.prepare(`SELECT ${SOURCE_COLUMNS} FROM sources WHERE id = ?`).get(sourceId) as
		SourceRow | undefined;
	return row && toSettings(row);
}

function sourceSlugTaken(db: DatabaseSync, slug: string, sourceId: number | undefined): boolean {
	return (
		db
			.prepare('SELECT 1 FROM sources WHERE slug = ? AND id IS NOT ?')
			.get(slug, sourceId ?? null) !== undefined
	);
}

/**
 * Why the source cannot be saved like this; undefined when it can. A new source takes its slug
 * from the name; an existing one keeps its slug. `stored` is the source as `storedSource` read it.
 */
// Far beyond any real pattern; `matchesGlob` throws past 64 KiB, and a stored pattern it cannot
// read fails every page of the management area and every sync of the source.
const MAX_EXCLUSION_LENGTH = 1000;
// `matchesGlob` expands braces with exponential cost, on the server thread: 13 groups took 6 s, 16
// did not finish in a minute; 4 take milliseconds.
const MAX_EXCLUSION_BRACES = 4;

export function sourceProblem(
	db: DatabaseSync,
	sourceId: number | undefined,
	stored: StoredSource | undefined,
	form: SourceForm
): Refusal | undefined {
	const nameIssue = nameProblem(form.name);
	if (nameIssue) return { error: nameIssue, field: 'name' };
	if (sourceId === undefined) {
		// The slug of a new source comes from its name.
		const slug = slugify(form.name);
		if (!slug) return { error: m.error_slug_empty(), field: 'name' };
		if (sourceSlugTaken(db, slug, undefined)) {
			return { error: m.error_source_slug_taken({ slug }), field: 'name' };
		}
	}

	const locationIssue = locationProblem(stored, form);
	if (locationIssue) return locationIssue;

	const docsUrlProblem = checkDocsUrl(form.docsUrl.trim());
	if (docsUrlProblem) return { error: docsUrlProblem, field: 'docsUrl' };

	const schedule = form.schedule.trim();
	if (schedule) {
		try {
			parseSchedule(schedule);
		} catch (error) {
			// The detail comes from the cron parser and stays English.
			return { error: m.error_schedule({ detail: (error as Error).message }), field: 'schedule' };
		}
	}

	return undefined;
}

/** Why no documentation can be read from where `form` says; undefined when the Git server may be asked. */
export function locationProblem(
	stored: StoredSource | undefined,
	form: SourceForm
): Refusal | undefined {
	const remoteIssue = remoteProblem(stored, form);
	if (remoteIssue) return remoteIssue;

	if (!form.branch.trim()) return { error: m.error_branch(), field: 'branch' };

	const path = form.path.trim();
	if (path.startsWith('/') || path.split('/').includes('..')) {
		return { error: m.error_path(), field: 'path' };
	}

	const exclusions = form.exclusions.split('\n').map((line) => line.trim());
	if (exclusions.some((line) => line.length > MAX_EXCLUSION_LENGTH)) {
		return {
			error: m.error_exclusion_too_long({ max: MAX_EXCLUSION_LENGTH }),
			field: 'exclusions'
		};
	}
	if (exclusions.some((line) => line.split('{').length - 1 > MAX_EXCLUSION_BRACES)) {
		return {
			error: m.error_exclusion_braces({ max: MAX_EXCLUSION_BRACES }),
			field: 'exclusions'
		};
	}

	return undefined;
}

/**
 * What a save is compared against: what grimoire sends to the Git server of a source (URL, branch,
 * credentials), what its index was built from (path, exclusions), and whether its last sync failed.
 */
export interface StoredSource {
	gitUrl: string;
	branch: string;
	username: string | null;
	encryptedToken: string | null;
	path: string;
	exclusions: string;
	error: string | null;
}

/** The stored source; undefined for a new one or one that no longer exists. */
export function storedSource(
	db: DatabaseSync,
	sourceId: number | undefined
): StoredSource | undefined {
	if (sourceId === undefined) return undefined;
	return db
		.prepare(
			`SELECT git_url AS gitUrl, branch, username, encrypted_token AS encryptedToken, path,
				exclusions, error
			FROM sources WHERE id = ?`
		)
		.get(sourceId) as StoredSource | undefined;
}

/** The patterns entered one per line. */
export function exclusionList(exclusions: string): string[] {
	return exclusions
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean);
}

function exclusionsJson(exclusions: string): string {
	return JSON.stringify(exclusionList(exclusions));
}

/** A name for a new source, from the last part of its Git URL. */
export function suggestedName(gitUrl: string): string {
	const repository = new URL(gitUrl.trim()).pathname.replace(/\/+$/, '').split('/').at(-1)!;
	const words = repository.replace(/\.git$/i, '').replace(/[-_]+/g, ' ');
	return (words.charAt(0).toUpperCase() + words.slice(1)).trim().slice(0, MAX_NAME_LENGTH);
}

/** The other sources `form` would duplicate or overlap, named in the message. */
export interface SourceConflict {
	kind: Overlap;
	names: string[];
	/** What ends the overlaps; empty for a duplicate. */
	fixes: OverlapFix[];
}

/**
 * The sources that `form` would duplicate, else all it would overlap; undefined when there are
 * none. A source that keeps its Git URL and path is not checked, so one that already was a
 * duplicate stays editable.
 */
export function sourceConflict(
	db: DatabaseSync,
	sourceId: number | undefined,
	stored: StoredSource | undefined,
	form: SourceForm
): SourceConflict | undefined {
	if (
		stored &&
		repositoryKey(stored.gitUrl) === repositoryKey(form.gitUrl) &&
		directoryKey(stored.path) === directoryKey(form.path)
	) {
		return undefined;
	}
	const candidate = {
		gitUrl: form.gitUrl,
		path: form.path,
		exclusions: exclusionList(form.exclusions)
	};
	const others = db
		.prepare('SELECT name, git_url, path, exclusions FROM sources WHERE id IS NOT :source')
		.all({ source: sourceId ?? null }) as {
		name: string;
		git_url: string;
		path: string;
		exclusions: string;
	}[];
	const conflicts = others.flatMap((other) => {
		const kind = compareSources(candidate, {
			gitUrl: other.git_url,
			path: other.path,
			exclusions: JSON.parse(other.exclusions) as string[]
		});
		return kind ? [{ kind, name: other.name, path: other.path }] : [];
	});
	const named = (kind: Overlap) =>
		conflicts.filter((conflict) => conflict.kind === kind).map(({ name }) => name);
	const duplicates = named('duplicate');
	if (duplicates.length > 0) return { kind: 'duplicate', names: duplicates, fixes: [] };
	if (conflicts.length === 0) return undefined;

	// A set: two sources at the same path need the same line.
	const here = new Set<string>();
	const elsewhere: OverlapFix[] = [];
	for (const { name, path } of conflicts) {
		const { outer, pattern } = resolvingExclusion(form.path, path);
		if (outer === 'a') here.add(pattern);
		else elsewhere.push({ source: name, exclusions: [pattern] });
	}
	const fixes = here.size > 0 ? [{ exclusions: [...here] }, ...elsewhere] : elsewhere;
	return { kind: 'overlap', names: named('overlap'), fixes };
}

/** What saving a form changes about a source. */
export interface SavingChanges {
	/** A new source, or a changed Git URL, branch, username or token: the Git server is asked first. */
	access: boolean;
	/** A new source, or a changed Git URL, branch or path: the path is looked up on the branch. */
	location: boolean;
	/** A changed Git URL, branch, path or exclusions: the stored index no longer matches. */
	index: boolean;
	/** The save forces a sync: a new source, a changed index, or one whose last sync failed. */
	reindex: boolean;
}

/**
 * What saving `form` changes compared to `stored`, the source as `storedSource` read it. Name,
 * description, visibility and the other settings change neither access nor index.
 */
export function savingChanges(stored: StoredSource | undefined, form: SourceForm): SavingChanges {
	if (!stored) return { access: true, location: true, index: true, reindex: true };
	const gitUrl = form.gitUrl.trim();
	const branch = form.branch.trim();
	const access =
		stored.gitUrl !== gitUrl ||
		stored.branch !== branch ||
		(stored.username ?? '') !== form.username.trim() ||
		form.token.trim() !== '' ||
		(form.removeToken && stored.encryptedToken !== null);
	const location =
		stored.gitUrl !== gitUrl ||
		stored.branch !== branch ||
		repositoryPath(stored.path) !== repositoryPath(form.path);
	const index = location || stored.exclusions !== exclusionsJson(form.exclusions);
	return { access, location, index, reindex: index || stored.error !== null };
}

/**
 * Why grimoire must not contact the Git server in `form`; undefined when it may. Checked before
 * saving and before every access test, which sends the stored token along.
 */
export function remoteProblem(
	previous: StoredSource | undefined,
	form: SourceForm
): Refusal | undefined {
	const gitUrl = form.gitUrl.trim();
	const urlProblem = checkGitUrl(gitUrl);
	if (urlProblem) return { error: urlProblem, field: 'gitUrl' };

	// A stored token goes to whatever server the URL names; moving it to another one needs the
	// admin to enter it again, so a changed URL cannot carry it off unnoticed.
	if (
		previous?.encryptedToken &&
		!form.token.trim() &&
		!form.removeToken &&
		new URL(previous.gitUrl).origin !== new URL(gitUrl).origin
	) {
		return { error: m.error_token_other_server(), field: 'token' };
	}
	return undefined;
}

/**
 * Creates a source when `sourceId` is undefined, otherwise updates it; `'not-found'` when the
 * source to update no longer exists. Saves `form` as it is: `sourceProblem` checks it first.
 * A new token is stored encrypted with `key`; an empty one keeps the stored token unless
 * `removeToken` is set.
 */
export function saveSource(
	db: DatabaseSync,
	key: Buffer,
	sourceId: number | undefined,
	form: SourceForm,
	changes: SavingChanges
): { id: number } | 'not-found' {
	const name = form.name.trim();
	const gitUrl = form.gitUrl.trim();
	const branch = form.branch.trim();
	const path = repositoryPath(form.path);
	const schedule = form.schedule.trim() || null;
	const token = form.token.trim();
	const values = {
		name,
		description: form.description.trim(),
		git_url: gitUrl,
		docs_url: form.docsUrl.trim() || null,
		branch,
		path,
		exclusions: exclusionsJson(form.exclusions),
		sync_schedule: schedule,
		paused: form.paused ? 1 : 0,
		visibility: form.visibility,
		username: form.username.trim() || null
	};
	const encryptedToken = token ? encryptSecret(token, key) : null;
	// The keys of `values` are the column names, so a new setting cannot be left out of one statement.
	const columns = Object.keys(values);

	if (sourceId === undefined) {
		const inserted = [...columns, 'slug', 'encrypted_token'];
		const result = db
			.prepare(
				`INSERT INTO sources (${inserted.join(', ')})
				VALUES (${inserted.map((column) => `:${column}`).join(', ')})`
			)
			.run({
				...values,
				slug: slugify(name),
				encrypted_token: encryptedToken
			});
		return { id: Number(result.lastInsertRowid) };
	}
	// A change the index depends on drops the commits the old index was built from, so the next
	// sync indexes again even without a new commit: a paused source gets no forced sync on save.
	const { changes: updated } = db
		.prepare(
			`UPDATE sources SET
			last_commit = CASE WHEN :index_changed THEN NULL ELSE last_commit END,
			failed_commit = CASE WHEN :index_changed THEN NULL ELSE failed_commit END,
			cancelled_commit = CASE WHEN :index_changed THEN NULL ELSE cancelled_commit END,
			${columns.map((column) => `${column} = :${column}`).join(', ')}
		WHERE id = :id`
		)
		.run({ ...values, id: sourceId, index_changed: changes.index ? 1 : 0 });
	if (updated === 0) return 'not-found';
	if (token || form.removeToken) {
		db.prepare('UPDATE sources SET encrypted_token = ? WHERE id = ?').run(encryptedToken, sourceId);
	}
	return { id: sourceId };
}

/** Takes a source out of polling, or back into it. */
export function setSourcePaused(db: DatabaseSync, sourceId: number, paused: boolean) {
	db.prepare('UPDATE sources SET paused = ? WHERE id = ?').run(paused ? 1 : 0, sourceId);
}

/** Why the slug of `source` cannot become `slug`; undefined when it can. */
export function newSlugProblem(
	db: DatabaseSync,
	source: { id: number; slug: string },
	slug: string
): Refusal | undefined {
	const wanted = slug.trim();
	const refuse = (error: string) => ({ error, field: 'slug' });
	if (!isSlug(wanted)) return refuse(m.error_slug_rule({ max: MAX_SLUG_LENGTH }));
	if (wanted === source.slug) return refuse(m.error_slug_unchanged());
	if (sourceSlugTaken(db, wanted, source.id)) return refuse(m.error_slug_taken({ slug: wanted }));
	return undefined;
}

/** Changes the slug of a source, and with it every ID of its pages. */
export function changeSourceSlug(
	db: DatabaseSync,
	sourceId: number,
	form: SlugChangeForm
): { id: number } | Refusal | 'not-found' {
	const source = findSource(db, sourceId);
	if (!source) return 'not-found';
	if (form.confirmation.trim() !== source.slug) {
		return { error: m.error_slug_confirmation({ slug: source.slug }), field: 'confirmation' };
	}
	const problem = newSlugProblem(db, source, form.slug);
	if (problem) return problem;
	db.prepare('UPDATE sources SET slug = ? WHERE id = ?').run(form.slug.trim(), sourceId);
	return { id: sourceId };
}

function checkGitUrl(gitUrl: string): string | undefined {
	// Both forms of an SSH address; `git@host:path` is no URL.
	if (/^(ssh:\/\/|[^/@\s]+@[^/:\s]+:)/i.test(gitUrl)) return m.error_git_url_ssh();
	let url: URL;
	try {
		url = new URL(gitUrl);
	} catch {
		return m.error_git_url();
	}
	if (url.protocol !== 'https:') return m.error_git_url_https();
	if (url.username || url.password) {
		return m.error_git_url_credentials();
	}
	return undefined;
}

// A trailing slash changes nothing: `docs` and `docs/` are the same directory.
function repositoryPath(path: string): string {
	return path.trim().replace(/\/+$/, '');
}

// The URL ends up in `href`: only web addresses pass, never `javascript:` or a relative path, and
// no credentials, which the link would show to everyone in the management area.
function checkDocsUrl(docsUrl: string): string | undefined {
	if (!docsUrl) return undefined;
	let url: URL;
	try {
		url = new URL(docsUrl);
	} catch {
		return m.error_docs_url();
	}
	if (url.protocol !== 'https:' && url.protocol !== 'http:') return m.error_docs_url();
	if (url.username || url.password) return m.error_docs_url_credentials();
	return undefined;
}

/** Reads the id from a route parameter: a number, or `'new'` for a form that creates one. */
export function parseIdParam(param: string): number | 'new' | undefined {
	if (param === 'new') return 'new';
	return /^[1-9]\d*$/.test(param) ? Number(param) : undefined;
}
