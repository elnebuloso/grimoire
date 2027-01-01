import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { INSTANCE_TITLE } from '$app/env/private';
import { database } from '#lib/server/db/index.js';
import { requestPasswordReset, withdrawPasswordReset } from '#lib/server/auth/password-reset.js';
import { looksLikeEmail, normalizeEmail } from '#lib/server/auth/auth.js';
import { authRefusal } from '#lib/server/auth/auth-messages.js';
import { mailer } from '#lib/server/mail/index.js';
import { returnPath } from '#lib/server/path-on-this-site.js';
import { m } from '#lib/paraglide/messages.js';

// A plain form needs no JavaScript; hydrating it would reset what was typed before it finished.
export const csr = false;

// Without SMTP there is no way to send the link, so the page does not exist.
export const load: PageServerLoad = ({ url }) => {
	if (!mailer()) error(404);
	// The page the login was meant to end on.
	return { next: returnPath(url) };
};

export const actions = {
	default: async ({ request, getClientAddress }) => {
		const mail = mailer();
		if (!mail) error(404);
		const email = String((await request.formData()).get('email') ?? '');
		if (!looksLikeEmail(normalizeEmail(email))) {
			return fail(400, { ...authRefusal('email-invalid'), email });
		}
		const result = requestPasswordReset(database(), getClientAddress(), email);
		if (result && 'error' in result) {
			return fail(429, { ...authRefusal(result.error), email });
		}
		if (result) {
			const url = mail.link(`/login/reset/${result.token}`);
			// Not awaited: the answer must not take longer for an address that has an account.
			void mail
				.send({
					to: result.to,
					subject: m.mail_reset_subject({ name: INSTANCE_TITLE }),
					text: m.mail_reset_text({ email: result.to, url, name: INSTANCE_TITLE })
				})
				.then((sent) => {
					if (!sent) withdrawPasswordReset(database(), result);
				});
		}
		return { sent: email.trim() };
	}
} satisfies Actions;
