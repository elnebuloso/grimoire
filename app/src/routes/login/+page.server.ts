import { fail, redirect, type Cookies } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { ENCRYPTION_KEY } from '$app/env/private';
import { database } from '#lib/server/db/index.js';
import { homeOf } from '#lib/server/auth/access.js';
import {
	login,
	looksLikeEmail,
	normalizeEmail,
	SESSION_COOKIE,
	sessionCookieOptions,
	sessionUser
} from '#lib/server/auth/auth.js';
import { authRefusal } from '#lib/server/auth/auth-messages.js';
import { currentPasswordRefusal } from '#lib/server/current-password-refusal.js';
import type { Forgettable } from '#lib/forms.js';
import { oidcProviders } from '#lib/server/oidc/index.js';
import { flowCookieOptions, REFUSED_COOKIE } from '#lib/server/oidc/cookie.js';
import { createsAccounts } from '#lib/server/oidc/decision.js';
import { openRefusedEmail } from '#lib/server/oidc/flow.js';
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

/** The address the last login through a provider was refused for, shown once. */
function takeRefusedEmail(cookies: Cookies): string | undefined {
	const sealed = cookies.get(REFUSED_COOKIE);
	if (!sealed) return undefined;
	cookies.delete(REFUSED_COOKIE, flowCookieOptions);
	return openRefusedEmail(sealed, ENCRYPTION_KEY.oidcFlows);
}

export const load: PageServerLoad = ({ url, cookies, setHeaders }) => {
	const providers = oidcProviders();
	const email = takeRefusedEmail(cookies);
	if (email) setHeaders({ 'cache-control': 'no-store' });
	const problem = refusedLogin(url, { email });
	return {
		resetByMail: mailer() !== undefined,
		providers: providers.map(({ key, label }) => ({ key, label })),
		// The names of those whose first login can create an account.
		signUpWith: providers.filter(createsAccounts).map(({ label }) => label),
		next: returnPath(url),
		problem,
		// Filled in where the account with this address is the one to log in to.
		refusedEmail: problem?.emailTaken ? email : undefined,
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
		if (!looksLikeEmail(normalizeEmail(form.email))) problems.push(authRefusal('email-invalid'));
		if (!form.password) problems.push(authRefusal('password-missing'));
		if (problems.length > 0) {
			return fail(400, { problems, email: form.email, blocked: false });
		}
		const db = database();
		const result = await login(db, getClientAddress(), form);
		if ('error' in result) {
			return fail(400, {
				problems: [currentPasswordRefusal(result.error)],
				email: form.email,
				// Until the wait is over no password is accepted: nothing in the fields is wrong.
				blocked: result.error === 'blocked'
			});
		}
		cookies.set(SESSION_COOKIE, result.session, sessionCookieOptions);
		// Back to the page whose request found the session ended, or to the account where a refused
		// provider is linked, as its message said; else where the user works.
		const home = refusedLogin(url)?.toAccount
			? '/account'
			: homeOf(sessionUser(db, result.session)!);
		redirect(303, returnPath(url) || home);
	}
} satisfies Actions;
