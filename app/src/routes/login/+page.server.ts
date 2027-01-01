import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import { homeOf } from '#lib/server/auth/access.js';
import { login, SESSION_COOKIE, sessionCookieOptions, sessionUser } from '#lib/server/auth/auth.js';
import { authRefusal } from '#lib/server/auth/auth-messages.js';
import { currentPasswordRefusal } from '#lib/server/current-password-refusal.js';
import type { Forgettable } from '#lib/forms.js';
import { oidcProviders } from '#lib/server/oidc/index.js';
import { createsAccounts } from '#lib/server/oidc/decision.js';
import { refusedLogin } from '#lib/server/oidc/refusal.js';
import { mailer } from '#lib/server/mail/index.js';
import { returnPath } from '#lib/server/path-on-this-site.js';

// A plain form needs no JavaScript; hydrating it would reset what was typed before it finished.
export const csr = false;

function existingSlugs(slugs: string[]): string[] {
	if (slugs.length === 0) return [];
	const known = new Set(
		(database().prepare('SELECT slug FROM sources').all() as { slug: string }[]).map(
			(source) => source.slug
		)
	);
	return slugs.filter((slug) => known.has(slug));
}

export const load: PageServerLoad = ({ url }) => {
	const providers = oidcProviders();
	return {
		resetByMail: mailer() !== undefined,
		providers: providers.map(({ key, label }) => ({ key, label })),
		// The names of those whose first login can create an account.
		signUpWith: providers.filter(createsAccounts).map(({ label }) => label),
		next: returnPath(url),
		problem: refusedLogin(url),
		// Set when a form was sent after its session had ended.
		ended: url.searchParams.has('ended'),
		loggedOut: url.searchParams.has('logged-out'),
		// Set by an import on the setup page.
		imported: url.searchParams.has('imported'),
		// The sources that import found unable to sync; only existing ones, so a link cannot put
		// other text on the page.
		refused: existingSlugs(url.searchParams.getAll('refused'))
	};
};

export const actions = {
	default: async ({ request, cookies, getClientAddress, url }) => {
		const data = await request.formData();
		const form = {
			email: String(data.get('email') ?? ''),
			password: String(data.get('password') ?? '')
		};
		// What the form itself lacks is said at once, before anything is checked.
		const problems: Forgettable[] = [];
		if (!form.email.trim()) problems.push(authRefusal('email-invalid'));
		if (!form.password) problems.push(authRefusal('password-missing'));
		if (problems.length > 0) return fail(400, { problems, email: form.email });
		const db = database();
		const result = await login(db, getClientAddress(), form);
		if ('error' in result) {
			return fail(400, { problems: [currentPasswordRefusal(result.error)], email: form.email });
		}
		cookies.set(SESSION_COOKIE, result.session, sessionCookieOptions);
		// Back to the page whose request found the session ended, else where the user works.
		redirect(303, returnPath(url) || homeOf(sessionUser(db, result.session)!));
	}
} satisfies Actions;
