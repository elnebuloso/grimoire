import type { PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { deadLinks } from '#lib/server/admin/status.js';
import { sourceStats } from '#lib/server/stats.js';
import { listedRows, listPage, readListParams } from '#lib/list.js';
import { LINK_LIST, problemsIn } from '#lib/dead-links.js';
import { sourceState } from '#lib/source-state.js';
import { m } from '#lib/paraglide/messages.js';

export const load: PageServerLoad = ({ url }) => {
	const db = database();
	const all = deadLinks(db);
	const params = readListParams(url, LINK_LIST);
	const listedLinks = listedRows(all, params, LINK_LIST);
	const listed = Map.groupBy(listedLinks, (link) => link.sourceId);
	const chosen = params.filters.source;
	const withDeadLinks = new Set(all.map((link) => String(link.sourceId)));
	const sources = sourceStats(db).map(({ id, slug, name, error, paused, lastSync }) => ({
		id: String(id),
		slug,
		name,
		lastSync,
		state: sourceState({ error, paused, lastSync }),
		neverSynced: lastSync === null
	}));
	const offered = sources
		.filter(({ id }) => withDeadLinks.has(id) || id === chosen)
		.toSorted((a, b) => a.name.localeCompare(b.name));
	const nameCounts = Map.groupBy(offered, ({ name }) => name);
	const options = offered.map(({ id, slug, name }) => ({
		value: id,
		label: nameCounts.get(name)!.length > 1 ? `${name} (${slug})` : name
	}));
	const source = offered.find(({ id }) => id === chosen);
	// Else the select stands blank.
	if (chosen && !source) options.push({ value: chosen, label: m.dead_links_unknown_source() });
	return {
		links: listPage(all, params, LINK_LIST),
		/** How many links of each source are listed, on all pages. */
		counts: Object.fromEntries([...listed].map(([id, links]) => [id, links.length])),
		options,
		/** Since when the links of a source are as listed, and whether the next sync is to come, by its ID. */
		synced: Object.fromEntries(offered.map(({ id, lastSync, state }) => [id, { lastSync, state }])),
		/** Where the files of a source lie whose names are no links, by its ID. */
		repositories: Object.fromEntries(
			[...listed].map(([id, links]) => [id, links.find((link) => link.repository)?.repository])
		),
		problems: problemsIn(all),
		listedProblems: problemsIn(listedLinks),
		/** The sources whose links nobody checked. */
		unchecked: sources.filter(({ neverSynced }) => neverSynced),
		/** The source of the filter: null for one that does not exist, undefined without a filter. */
		source: chosen ? (source ?? null) : undefined,
		search: params.search,
		problem: params.filters.problem
	};
};
