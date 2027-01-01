import { m } from '#lib/paraglide/messages.js';
import type { DeadLink } from '#lib/server/admin/status.js';
import type { ListSpec } from '#lib/list.js';

/** What a dead link leads to instead of a page or section. */
export const MISSING: Record<DeadLink['missing'], () => string> = {
	page: m.dead_link_page_missing,
	section: m.dead_link_section_missing,
	outside: m.dead_link_outside
};

/** How the dead links are searched and filtered, on their page and in the list to copy. */
export const LINK_LIST: ListSpec<DeadLink> = {
	search: (link) =>
		`${link.name} ${link.source} ${link.file}#${link.anchor ?? ''} ${link.target} ${link.written ?? ''} ${link.includedFile ?? ''} ${MISSING[link.missing]()}`,
	// Reached from the overview and from the status of a source.
	filters: { source: (link) => String(link.sourceId) },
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

/** The dead links of one source as text, for the people who own its documentation. */
export function linkListText(links: DeadLink[]): string {
	return [
		m.dead_links_of({ name: links[0].name, count: links.length }),
		...links.map((link) => {
			const at = link.href ? `\n  ${link.href}` : '';
			return `- ${place(link)} → ${link.written ?? link.target} (${MISSING[link.missing]()})${at}`;
		}),
		...(links.some((link) => link.missing === 'outside') ? [m.dead_links_outside_note()] : [])
	].join('\n');
}
