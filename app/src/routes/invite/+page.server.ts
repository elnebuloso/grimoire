import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { m } from '#lib/paraglide/messages.js';

export const csr = false;

// An invitation that lost its token on the way.
export const load: PageServerLoad = () => error(404, m.error_link_incomplete(), { gone: 'link' });
