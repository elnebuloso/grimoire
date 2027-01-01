import type { RequestHandler } from './$types';
import { TZ } from '$app/env/private';
import { database } from '#lib/server/db/index.js';
import { deadLinks, sourceHealth } from '#lib/server/admin/status.js';
import { LINK_LIST, linkListText } from '#lib/dead-links.js';
import { listedRows, readListParams } from '#lib/list.js';
import { m } from '#lib/paraglide/messages.js';

/** The dead links the page lists for the same search, source and problem, on all its pages, as text to copy. */
export const GET: RequestHandler = ({ url }) => {
	const db = database();
	const all = deadLinks(db);
	const params = readListParams(url, LINK_LIST);
	const links = listedRows(all, params, LINK_LIST);
	const totals = Map.groupBy(all, (link) => link.sourceId);
	const lastSync = new Map(
		sourceHealth(db).map((source) => [source.sourceId, source.lastSyncedAt])
	);
	const text = [...Map.groupBy(links, (link) => link.sourceId)]
		.map(([id, ofSource]) =>
			linkListText(ofSource, {
				total: totals.get(id)!.length,
				search: params.search,
				problem: params.filters.problem,
				lastSync: lastSync.get(id) ?? null,
				timeZone: TZ
			})
		)
		.join('\n\n');
	return new Response(text || m.list_no_match(), {
		headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }
	});
};
