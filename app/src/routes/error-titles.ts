import { m } from '#lib/paraglide/messages.js';

/**
 * The heading of the error page and the shorter name of its browser tab. An unexpected error
 * shows neither its message nor its status: either can name internals.
 */
export function errorTitles(
	status: number,
	gone?: App.Error['gone']
): { heading: string; documentTitle: string } {
	if (gone === 'setup') {
		return { heading: m.error_setup_done(), documentTitle: m.error_title_setup_done() };
	}
	if (status === 404) {
		const heading = gone === 'source' ? m.error_source_gone() : m.error_not_found();
		return { heading, documentTitle: m.error_title_not_found() };
	}
	if (status === 403) {
		return { heading: m.error_forbidden(), documentTitle: m.error_title_forbidden() };
	}
	return { heading: m.error_unexpected(), documentTitle: m.error_title_unexpected() };
}
