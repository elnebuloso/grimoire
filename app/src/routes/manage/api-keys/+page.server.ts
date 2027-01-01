import type { Actions, PageServerLoad } from './$types';
import { TZ } from '$app/env/private';
import { database } from '#lib/server/db/index.js';
import { isExpired, listApiKeys, revokeApiKey } from '#lib/server/api-keys.js';
import { keyStatuses } from '#lib/key-status.js';
import { listPage, readListParams, type ListSpec } from '#lib/list.js';
import { dateIn } from '#lib/time-zone.js';

type Key = ReturnType<typeof listApiKeys>[number] & { expired: boolean };

const keyList = (today: string): ListSpec<Key> => ({
	search: (key) => `${key.name} ${key.owner ?? ''}`,
	filters: {
		// By the whole address: one may be part of another.
		owner: (key) => key.owner ?? '',
		status: (key) => keyStatuses(key, today, TZ)
	},
	sorts: {
		name: (key) => key.name,
		validUntil: (key) => key.validUntil,
		used: (key) => key.lastUsedAt
	}
});

// Every key of every user, for the admins: they may revoke any of them, only its owner edits one.
export const load: PageServerLoad = ({ url }) => {
	const today = dateIn(TZ, new Date());
	const spec = keyList(today);
	const params = readListParams(url, spec);
	const keys = listApiKeys(database()).map((key) => ({
		...key,
		expired: isExpired(key.validUntil, today)
	}));
	return {
		keys: listPage(keys, params, spec),
		filtered: params.search !== '' || Object.keys(params.filters).length > 0,
		today
	};
};

export const actions = {
	revoke: async ({ request }) => {
		const id = Number((await request.formData()).get('id'));
		// One already gone is what was asked for.
		revokeApiKey(database(), id);
	}
} satisfies Actions;
