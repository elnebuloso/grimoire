import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { mailer } from '#lib/server/mail/index.js';
import { m } from '#lib/paraglide/messages.js';

export const csr = false;

// Where a link leads once its password is set: an address without the token, which can be loaded
// again. Without the mark it is a link that lost its token on the way, and nothing was set.
export const load: PageServerLoad = ({ url }) => {
	if (url.searchParams.has('done')) return;
	if (mailer()) error(404, m.error_reset_link_incomplete(), { gone: 'reset-link' });
	error(404, m.error_link_incomplete(), { gone: 'link' });
};
