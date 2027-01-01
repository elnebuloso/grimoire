import type { RequestHandler } from './$types';
import { database } from '#lib/server/db/index.js';
import {
	listMissedQueries,
	queryList,
	sourceNames,
	type MissedQuery
} from '#lib/server/missed-queries.js';
import { listedRows, readListParams } from '#lib/list.js';
import { m } from '#lib/paraglide/messages.js';

/**
 * The questions the page lists for the same search and sort, on all its pages, as text for the people
 * who write the documentation. It leaves the page: no key and no owner is named in it.
 */
export const GET: RequestHandler = ({ url }) => {
	const db = database();
	const nameOf = sourceNames(db);
	const spec = queryList(nameOf);
	const queries = listedRows(listMissedQueries(db), readListParams(url, spec), spec);
	const text = [
		m.missed_list_heading({ count: queries.length }),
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
	const only = searched
		? `; ${m.missed_list_only({ names: searched.map(nameOf).join(', ') || m.apikeys_no_sources() })}`
		: '';
	return `- ${asked}: ${answer}${only}`;
}
