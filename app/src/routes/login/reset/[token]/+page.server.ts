import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { resetLinkValid, resetPassword } from '#lib/server/auth/password-reset.js';
import { authRefusal } from '#lib/server/auth/auth-messages.js';
import { MIN_PASSWORD_LENGTH } from '#lib/server/auth/auth.js';
import { mailer } from '#lib/server/mail/index.js';

// A plain form needs no JavaScript; hydrating it would reset what was typed before it finished.
export const csr = false;

export const load: PageServerLoad = ({ params, setHeaders, locals }) => {
	// The token is in the URL; a link to another site must not carry it along. Not `no-referrer`:
	// with it the browser sends the form with `Origin: null`, which the CSRF check refuses.
	setHeaders({ 'referrer-policy': 'same-origin' });
	return {
		valid: resetLinkValid(database(), params.token),
		// Led to the account for a new link: the request of one below the login is for visitors.
		loggedIn: locals.user !== undefined,
		// Without mail a new link comes only from an admin.
		resetByMail: mailer() !== undefined,
		minPasswordLength: MIN_PASSWORD_LENGTH
	};
};

export const actions = {
	default: async ({ request, params, getClientAddress }) => {
		const password = String((await request.formData()).get('password') ?? '');
		const refused = await resetPassword(database(), getClientAddress(), params.token, password);
		if (refused) {
			return fail(400, {
				...authRefusal(refused.error),
				linkInvalid: refused.error === 'reset-link-invalid'
			});
		}
		// Loaded again, as by the language switch, this address would call the used link invalid.
		redirect(303, '/login/reset?done');
	}
} satisfies Actions;
