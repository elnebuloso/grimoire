import type { RequestHandler } from './$types';
import { INSTANCE_TITLE, TZ } from '$app/env/private';
import { database } from '#lib/server/db/index.js';
import {
	foundByKey,
	listMissedQueries,
	queryList,
	sourceNames,
	type MissedOutcome,
	type MissedQuery
} from '#lib/server/missed-queries.js';
import { listedRows, readListParams } from '#lib/list.js';
import { listedCount, missedFilters } from '#lib/copied-lists.js';
import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import { dateIn, formatDate } from '#lib/time-zone.js';

/**
 * The questions the page lists for the same search, filter and sort, on all its pages, as text for the people
 * who write the documentation. It leaves the page: no key and no owner is named in it, also not by the search
 * that found them.
 */
export const GET: RequestHandler = ({ url }) => {
	const db = database();
	const nameOf = sourceNames(db);
	const spec = queryList(nameOf);
	const params = readListParams(url, spec);
	const all = listMissedQueries(db);
	const queries = listedRows(all, params, spec);
	const { search } = params;
	const { outcome, missing } = params.filters;
	const text = [
		m.missed_list_heading({
			name: INSTANCE_TITLE,
			date: formatDate(dateIn(TZ, new Date()), getLocale()),
			count: listedCount(queries.length, all.length, [
				queries.some((query) => foundByKey(query, search, nameOf))
					? m.missed_list_by_key()
					: search && m.list_filter_search({ search }),
				...missedFilters(outcome, missing)
			])
		}),
		...queries.map((query) => line(query, nameOf))
	].join('\n');
	return new Response(text, {
		headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }
	});
};

function line(query: MissedQuery, nameOf: (slug: string) => string): string {
	// Agents send several lines too.
	const question = query.question.replace(/\s+/g, ' ').trim();
	const asked = m.missed_list_asked({ question, count: query.count });
	const outcomes = query.outcomes.map((outcome) => result(outcome, nameOf));
	// Each with what was searched for it: else the gap of a key passes for one of the documentation.
	return outcomes.length === 1
		? `- ${asked}: ${outcomes[0]}`
		: [`- ${asked}:`, ...outcomes.map((text) => `  - ${text}`)].join('\n');
}

function result(outcome: MissedOutcome, nameOf: (slug: string) => string): string {
	const searched = outcome.sources ?? (outcome.readable === 'all' ? null : outcome.readable);
	const names = (slugs: string[]) => slugs.map(nameOf).join(', ');
	return [
		outcome.unknownWords
			? (outcome.result === 'similar' ? m.missed_list_similar : m.missed_list_partly)({
					words: outcome.unknownWords.join(', ')
				})
			: m.missed_list_nothing(),
		searched && m.missed_list_only({ names: names(searched) || m.apikeys_no_sources() }),
		// Else somebody writes a page that exists.
		outcome.otherSources && m.missed_list_elsewhere({ names: names(outcome.otherSources) }),
		outcome.outsideSources && m.missed_list_outside({ names: names(outcome.outsideSources) })
	]
		.filter(Boolean)
		.join('; ');
}
