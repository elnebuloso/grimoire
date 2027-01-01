import { m } from '#lib/paraglide/messages.js';

/**
 * The title of the error page. An unexpected error shows neither its message nor its status: either
 * can name internals.
 */
export function errorTitle(status: number, gone?: App.Error['gone']): string {
	if (gone === 'setup') return m.error_title_setup_done();
	if (gone === 'link' || gone === 'reset-link') return m.error_title_link_incomplete();
	if (gone === 'source') return m.error_title_source_gone();
	if (status === 404) return m.error_title_not_found();
	if (status === 403) return m.error_title_forbidden();
	return m.error_title_unexpected();
}
