import { error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { listSources } from '#lib/server/admin/sources.js';
import { listMissedQueries, removeMissedQuery } from '#lib/server/missed-queries.js';
import { listPage, readListParams, type ListSpec } from '#lib/list.js';

type Query = ReturnType<typeof listMissedQueries>[number];

const QUERY_LIST: ListSpec<Query> = {
	search: (query) => query.question,
	sorts: {
		question: (query) => query.question,
		count: (query) => query.count,
		asked: (query) => query.lastAskedAt
	},
	defaultSort: '-asked'
};

export const load: PageServerLoad = ({ url }) => {
	const params = readListParams(url, QUERY_LIST);
	const names = new Map(listSources(database()).map(({ slug, name }) => [slug, name]));
	// A slug from before a rename or a deletion stands for itself.
	const named = (slugs: string[] | null) => slugs && slugs.map((slug) => names.get(slug) ?? slug);
	const queries = listPage(listMissedQueries(database()), params, QUERY_LIST);
	return {
		queries: {
			...queries,
			rows: queries.rows.map((query) => ({
				...query,
				sources: named(query.sources),
				readable: query.readable === 'all' ? query.readable : named(query.readable),
				otherSources: named(query.otherSources),
				outsideSources: named(query.outsideSources)
			}))
		},
		filtered: params.search !== ''
	};
};

export const actions = {
	remove: async ({ request }) => {
		// Removed in another window, or past its 30 days.
		if (!removeMissedQuery(database(), Number((await request.formData()).get('id')))) error(404);
	}
} satisfies Actions;
