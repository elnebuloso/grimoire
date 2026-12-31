import { m } from '#lib/paraglide/messages.js';
import type { DeadLink } from '#lib/server/admin/status.js';

/** What a dead link leads to instead of a page or section. */
export const MISSING: Record<DeadLink['missing'], () => string> = {
	page: m.dead_link_page_missing,
	section: m.dead_link_section_missing,
	outside: m.dead_link_outside
};

/** The dead links of one source as text, for the people who own its documentation. */
export function linkListText(links: DeadLink[]): string {
	return [
		m.dead_links_of({ name: links[0].name, count: links.length }),
		...links.map((link) => {
			const file = link.anchor ? `${link.file}#${link.anchor}` : link.file;
			const at = link.href ? `\n  ${link.href}` : '';
			return `- ${file} → ${link.target} (${MISSING[link.missing]()})${at}`;
		})
	].join('\n');
}
