import type { RequestHandler } from './$types';
import { database } from '#lib/server/db/index.js';
import { deadLinks } from '#lib/server/admin/status.js';
import { LINK_LIST, linkListText } from '#lib/dead-links.js';
import { listedRows, readListParams } from '#lib/list.js';
import { m } from '#lib/paraglide/messages.js';

/** The dead links the page lists for the same search and source, on all its pages, as text to copy. */
export const GET: RequestHandler = ({ url }) => {
	const links = listedRows(deadLinks(database()), readListParams(url, LINK_LIST), LINK_LIST);
	const text = [...Map.groupBy(links, (link) => link.sourceId).values()]
		.map(linkListText)
		.join('\n\n');
	return new Response(text || m.list_no_match(), {
		headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }
	});
};
