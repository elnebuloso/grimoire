import { m } from '#lib/paraglide/messages.js';
import type { DeadLink } from '#lib/server/admin/status.js';

/** What a dead link leads to instead of a page or section. */
export const MISSING: Record<DeadLink['missing'], () => string> = {
	page: m.dead_link_page_missing,
	section: m.dead_link_section_missing,
	outside: m.dead_link_outside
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
		})
	].join('\n');
}
