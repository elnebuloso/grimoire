import { listedCount } from '#lib/copied-lists.js';
import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import { formatDateTime } from '#lib/time-zone.js';
import type { DeadLink } from '#lib/server/admin/status.js';
import type { ListSpec } from '#lib/list.js';

/** What a dead link leads to instead of a page or section. */
export const MISSING: Record<DeadLink['missing'], () => string> = {
	page: m.dead_link_page_missing,
	section: m.dead_link_section_missing,
	outside: m.dead_link_outside
};

/** What to do about it. */
export const FIX: Record<DeadLink['missing'], () => string> = {
	page: m.dead_link_page_hint,
	section: m.dead_link_section_hint,
	outside: m.dead_link_outside_hint
};

/** The problems these links have, in the order they are explained. */
export function problemsIn(links: DeadLink[]): DeadLink['missing'][] {
	return (['page', 'section', 'outside'] as const).filter((problem) =>
		links.some(({ missing }) => missing === problem)
	);
}

/** How the dead links are searched and filtered, on their page and in the list to copy. */
export const LINK_LIST: ListSpec<DeadLink> = {
	search: (link) =>
		`${link.name} ${link.source} ${link.file}#${link.anchor ?? ''} ${link.target} ${link.written ?? ''} ${link.includedFile ?? ''} ${MISSING[link.missing]()}`,
	// Reached from the overview and from the status of a source.
	filters: { source: (link) => String(link.sourceId), problem: (link) => link.missing },
	// Links of one source keep their order, by page and section.
	sorts: { source: (link) => link.source }
};

/** The file a dead link stands in, with its line where that is known. */
export function linkFile(link: DeadLink): string {
	const file = link.includedFile ?? link.file;
	return link.line ? `${file}:${link.line}` : file;
}

function place(link: DeadLink): string {
	if (link.includedFile) return `${linkFile(link)}, ${m.dead_link_included({ file: link.file })}`;
	return link.line || !link.anchor ? linkFile(link) : `${link.file}#${link.anchor}`;
}

/**
 * The dead links of one source as text, for the people who own its documentation: `total` counts those the
 * `search` and the `problem` left out too.
 */
export function linkListText(
	links: DeadLink[],
	{
		total,
		search,
		problem,
		lastSync,
		timeZone
	}: {
		total: number;
		search: string;
		problem?: string;
		lastSync: string | null;
		timeZone: string;
	}
): string {
	const repository = links.find((link) => link.repository)?.repository;
	return [
		m.dead_links_of({
			name: links[0].name,
			count: listedCount(links.length, total, [
				search && m.list_filter_search({ search }),
				// Listed are only links with a problem there is.
				problem && `${m.dead_link_missing()}: ${MISSING[links[0].missing]()}`
			])
		}),
		...(lastSync
			? [`${m.source_last_sync()}: ${formatDateTime(lastSync, getLocale(), timeZone)}`]
			: []),
		...(repository
			? [`${m.source_section_repository()}: ${repository.address} (${repository.branch})`]
			: []),
		...links.map((link) => {
			const at = link.href ? `\n  ${link.href}` : '';
			return `- ${place(link)} → ${link.written ?? link.target} (${MISSING[link.missing]()})${at}`;
		}),
		...problemsIn(links).map((problem) =>
			problem === 'outside'
				? m.dead_links_outside_note()
				: `${MISSING[problem]()}: ${FIX[problem]()}`
		)
	].join('\n');
}
