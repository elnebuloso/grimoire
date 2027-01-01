import type { RequestHandler } from './$types';
import { INSTANCE_TITLE, TZ } from '$app/env/private';
import { database } from '#lib/server/db/index.js';
import {
	listMissedQueries,
	queryList,
	sourceNames,
	type MissedQuery
} from '#lib/server/missed-queries.js';
import { listedRows, readListParams } from '#lib/list.js';
import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import { dateIn, formatDate } from '#lib/time-zone.js';

/**
 * The questions the page lists for the same search, filter and sort, on all its pages, as text for the people
 * who write the documentation. It leaves the page: no key and no owner is named in it.
 */
export const GET: RequestHandler = ({ url }) => {
	const db = database();
	const nameOf = sourceNames(db);
	const spec = queryList(nameOf);
	const queries = listedRows(listMissedQueries(db), readListParams(url, spec), spec);
	const text = [
		m.missed_list_heading({
			name: INSTANCE_TITLE,
			date: formatDate(dateIn(TZ, new Date()), getLocale()),
			count: queries.length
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
	const answer = query.unknownWords
		? m.missed_list_partly({ words: query.unknownWords.join(', ') })
		: m.missed_list_nothing();
	// Else a gap of the key passes for a gap of the documentation.
	const searched = query.sources ?? (query.readable === 'all' ? null : query.readable);
	const names = (slugs: string[]) => slugs.map(nameOf).join(', ');
	return [
		`- ${asked}: ${answer}`,
		searched && m.missed_list_only({ names: names(searched) || m.apikeys_no_sources() }),
		// Else somebody writes a page that exists.
		query.otherSources && m.missed_list_elsewhere({ names: names(query.otherSources) }),
		query.outsideSources && m.missed_list_outside({ names: names(query.outsideSources) })
	]
		.filter(Boolean)
		.join('; ');
}
