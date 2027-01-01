import { expect, it } from 'vitest';
import { errorTitle } from './error-titles';

it.each([
	['a missing page', 404, undefined, 'Page not found'],
	['a source that no longer exists', 404, 'source', 'This source no longer exists'],
	['the setup once it is done', 404, 'setup', 'Already set up'],
	['a link that lost its token', 404, 'link', 'Link incomplete'],
	['a link for a password that lost its token', 404, 'reset-link', 'Link incomplete'],
	['a page the visitor may not open', 403, undefined, 'Access denied'],
	['an unexpected error', 500, undefined, 'Error'],
	['any other status', 400, undefined, 'Error']
] as const)('names %s', (_, status, gone, title) => {
	expect(errorTitle(status, gone)).toBe(title);
});
