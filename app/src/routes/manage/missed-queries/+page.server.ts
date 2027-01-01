import { error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import {
	frequentWords,
	listMissedQueries,
	queryList,
	removeMissedQueries,
	sourceNames,
	type MissedOutcome
} from '#lib/server/missed-queries.js';
import { listedRows, listPage, readListParams } from '#lib/list.js';

export const load: PageServerLoad = ({ url }) => {
	const db = database();
	const nameOf = sourceNames(db);
	const spec = queryList(nameOf);
	const params = readListParams(url, spec);
	const ids = new Map(
		(db.prepare('SELECT slug, id FROM sources').all() as { slug: string; id: number }[]).map(
			({ slug, id }) => [slug, id]
		)
	);
	const named = (slugs: string[] | null) => slugs && slugs.map(nameOf);
	/** Without an ID the source is gone. */
	const linked = (slugs: string[] | null) =>
		slugs?.map((slug) => ({ id: ids.get(slug), name: nameOf(slug) }));
	const all = listMissedQueries(db);
	const queries = listPage(all, params, spec);
	const { outcome, missing } = params.filters;
	const withPages = (
		db
			.prepare(
				`SELECT DISTINCT slug FROM live_pages AS pages JOIN sources ON sources.id = pages.source_id`
			)
			.all() as { slug: string }[]
	).map(({ slug }) => slug);
	const leftOut = ({ sources, readable }: MissedOutcome) => {
		const searched = sources ?? readable;
		if (searched === 'all') return false;
		return !searched || withPages.some((slug) => !searched.includes(slug));
	};
	const isListed = ({ result, unknownWords }: MissedOutcome) =>
		(!outcome || result === outcome) && (!missing || unknownWords?.includes(missing));
	return {
		queries: {
			...queries,
			rows: queries.rows.map((query) => ({
				...query,
				/** Whether Start searches a source with pages that one of the asks did not. */
				startSearchesMore: query.outcomes.some(leftOut),
				outcomes: query.outcomes.map((outcome) => ({
					...outcome,
					sources: linked(outcome.sources),
					readable: outcome.readable === 'all' ? outcome.readable : named(outcome.readable),
					otherSources: linked(outcome.otherSources),
					outsideSources: linked(outcome.outsideSources)
				}))
			}))
		},
		/**
		 * The words missing most often in what is listed without the filter by one; null where no question
		 * misses any.
		 */
		words: all.some(({ outcomes }) => outcomes.some(({ unknownWords }) => unknownWords))
			? frequentWords(listedRows(all, { ...params, filters: outcome ? { outcome } : {} }, spec))
			: null,
		search: params.search,
		outcome,
		missing,
		/** How many of the questions listed have an outcome too that the filters do not list. */
		withOthers: listedRows(all, params, spec).filter(({ outcomes }) => !outcomes.every(isListed))
			.length,
		/** When the latest of all was asked: what came later is not in the list yet. */
		upTo: all[0]?.lastAskedAt ?? ''
	};
};

export const actions = {
	remove: async ({ request }) => {
		// One already gone is what was asked for.
		removeMissedQueries(database(), [Number((await request.formData()).get('id'))]);
	},
	removeListed: async ({ request }) => {
		const data = await request.formData();
		const search = String(data.get('search') ?? '').trim();
		const outcome = String(data.get('outcome') ?? '');
		const missing = String(data.get('missing') ?? '');
		// Without any it would empty the whole list.
		if (!search && !outcome && !missing) error(400);
		const upTo = String(data.get('upTo') ?? '');
		const db = database();
		const filters: Record<string, string> = {
			...(outcome && { outcome }),
			...(missing && { missing })
		};
		const params = { search, filters, sort: 'asked', descending: true, page: 1 };
		// An entry asked since the page was loaded stays: nobody has seen that.
		const ids = listedRows(listMissedQueries(db), params, queryList(sourceNames(db)))
			.filter((query) => query.lastAskedAt <= upTo)
			.map((query) => query.id);
		removeMissedQueries(db, ids);
		return { removed: ids.length };
	}
} satisfies Actions;
