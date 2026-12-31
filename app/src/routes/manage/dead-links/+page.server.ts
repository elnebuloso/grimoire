import type { PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { deadLinks, type DeadLink } from '#lib/server/admin/status.js';
import { listPage, readListParams, type ListSpec } from '#lib/list.js';
import { MISSING, linkListText } from '#lib/dead-links.js';

const LINK_LIST: ListSpec<DeadLink> = {
	search: (link) =>
		`${link.name} ${link.source} ${link.file}#${link.anchor ?? ''} ${link.target} ${link.written ?? ''} ${link.includedFile ?? ''} ${MISSING[link.missing]()}`,
	// Reached from the overview and from the status of a source.
	filters: { source: (link) => String(link.sourceId) },
	// Links of one source keep their order, by page and section.
	sorts: { source: (link) => link.source }
};

export const load: PageServerLoad = ({ url }) => {
	const all = deadLinks(database());
	const params = readListParams(url, LINK_LIST);
	const links = listPage(all, params, LINK_LIST);
	// Every dead link of the sources on this page, to copy: also those the search or the page leave out.
	const bySource = Map.groupBy(all, (link) => link.sourceId);
	const shown = new Set(links.rows.map((link) => link.sourceId));
	return {
		links,
		sources: Object.fromEntries(
			[...shown].map((id) => {
				const ofSource = bySource.get(id)!;
				return [id, { total: ofSource.length, text: linkListText(ofSource) }];
			})
		),
		ofOneSource: params.filters.source !== undefined,
		searched: params.search !== ''
	};
};
