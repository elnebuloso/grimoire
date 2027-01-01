import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { TZ } from '$app/env/private';
import { database } from '#lib/server/db/index.js';
import {
	createApiKey,
	isExpired,
	listApiKeys,
	revokeApiKey,
	sourceChoices,
	updateApiKey
} from '#lib/server/api-keys.js';
import { m } from '#lib/paraglide/messages.js';
import { keyStatuses } from '#lib/key-status.js';
import { listPage, readListParams, type ListSpec } from '#lib/list.js';
import { MAX_NAME_LENGTH } from '#lib/slug.js';
import { dateIn } from '#lib/time-zone.js';
import { connectTarget } from '#lib/server/connect.js';

type Key = ReturnType<typeof listApiKeys>[number] & { expired: boolean };

const keyList = (today: string): ListSpec<Key> => ({
	search: (key) => key.name,
	filters: { status: (key) => keyStatuses(key, today, TZ) },
	sorts: {
		name: (key) => key.name,
		validUntil: (key) => key.validUntil,
		used: (key) => key.lastUsedAt
	}
});

// Every user manages their own keys here. The access hook lets
// only logged-in users onto account pages.
export const load: PageServerLoad = ({ locals, url }) => {
	const today = dateIn(TZ, new Date());
	const db = database();
	const spec = keyList(today);
	const params = readListParams(url, spec);
	const keys = listApiKeys(db, locals.user!.id).map((key) => ({
		...key,
		expired: isExpired(key.validUntil, today)
	}));
	return {
		keys: listPage(keys, params, spec),
		total: keys.length,
		filtered: params.search !== '' || params.filters.status !== undefined,
		sources: sourceChoices(db),
		today,
		...connectTarget(url)
	};
};

/** Name, scope and expiry as both forms send them, or the message and field saying what is wrong. */
function readKey(data: FormData, mayHaveNone = false) {
	const name = String(data.get('name') ?? '').trim();
	const allSources = data.get('scope') === 'all';
	const sources = data.getAll('sources').map(String);
	const validUntil = String(data.get('validUntil') ?? '').trim();
	const values = { name, allSources, sources, validUntil };
	if (!name) return { values, refusal: { error: m.apikeys_error_name(), field: 'name' } };
	if (name.length > MAX_NAME_LENGTH) {
		const error = m.error_name_too_long({ max: MAX_NAME_LENGTH });
		return { values, refusal: { error, field: 'name' } };
	}
	if (!allSources && sources.length === 0 && !mayHaveNone) {
		return { values, refusal: { error: m.apikeys_error_scope(), field: 'scope' } };
	}
	if (validUntil && !isDate(validUntil)) {
		return { values, refusal: { error: m.apikeys_error_valid_until(), field: 'validUntil' } };
	}
	if (validUntil && isExpired(validUntil, dateIn(TZ, new Date()))) {
		return { values, refusal: { error: m.apikeys_error_valid_until_past(), field: 'validUntil' } };
	}
	return { values };
}

// `Date` rolls `2026-02-31` over to 3 March; only a date that reads back the same exists.
function isDate(value: string): boolean {
	const date = new Date(`${value}T00:00:00Z`);
	return (
		/^\d{4}-\d{2}-\d{2}$/.test(value) &&
		!Number.isNaN(date.getTime()) &&
		date.toISOString().slice(0, 10) === value
	);
}

// `gone` tells the page that its data is out of date.
const sourceGone = () => ({ error: m.apikeys_error_source_gone(), field: 'scope', gone: true });

export const actions = {
	create: async ({ request, locals }) => {
		const { values, refusal } = readKey(await request.formData());
		if (refusal) return fail(400, { ...refusal, values });
		const created = createApiKey(
			database(),
			values.name,
			values.allSources ? 'all' : values.sources,
			values.validUntil || null,
			locals.user!.id
		);
		// A source deleted while the form was open.
		if ('error' in created) return fail(400, { ...sourceGone(), values });
		const sources = values.allSources ? ('all' as const) : values.sources;
		return { created: { name: values.name, key: created.key, sources } };
	},
	update: async ({ request, locals }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		// A key whose sources were all deleted may stay without one: else a new expiry date would
		// take a wider access with it.
		const hasNone = listApiKeys(database(), locals.user!.id).some(
			(key) => key.id === id && key.sources.length === 0
		);
		const { values, refusal } = readKey(data, hasNone);
		if (refusal) return fail(400, { ...refusal, values });
		const updated = updateApiKey(
			database(),
			id,
			values.name,
			values.allSources ? 'all' : values.sources,
			values.validUntil || null,
			locals.user!.id
		);
		if ('error' in updated) {
			// Revoked in another window, or never this user's: the answer does not tell which.
			if (updated.error === 'unknown-key') {
				return fail(404, { error: m.apikeys_error_gone(), gone: true });
			}
			return fail(400, { ...sourceGone(), values });
		}
		return { updated: { id, name: values.name } };
	},
	revoke: async ({ request, locals }) => {
		const id = Number((await request.formData()).get('id'));
		// One already gone is what was asked for.
		revokeApiKey(database(), id, locals.user!.id);
	}
} satisfies Actions;
