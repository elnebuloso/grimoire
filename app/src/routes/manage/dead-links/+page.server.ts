import type { PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { parseIdParam } from '#lib/server/admin/sources.js';
import { deadLinks, type DeadLinkInSource } from '#lib/server/admin/status.js';

// The page lists every source with dead links; one with hundreds would bury the others, and
// `?source=<id>` lists all of one.
const SHOWN_PER_SOURCE = 20;

export const load: PageServerLoad = ({ url }) => {
	const id = parseIdParam(url.searchParams.get('source') ?? '');
	const only = typeof id === 'number' ? id : undefined;
	const groups: {
		sourceId: number;
		source: string;
		name: string;
		path: string;
		links: DeadLinkInSource[];
		/** Dead links of the source, also those not listed. */
		total: number;
	}[] = [];
	for (const link of deadLinks(database(), only)) {
		const group = groups.at(-1);
		if (group?.sourceId === link.sourceId) {
			group.total += 1;
			if (only || group.links.length < SHOWN_PER_SOURCE) group.links.push(link);
		} else {
			groups.push({
				sourceId: link.sourceId,
				source: link.source,
				name: link.name,
				path: link.path,
				links: [link],
				total: 1
			});
		}
	}
	return { groups, filtered: only !== undefined };
};
