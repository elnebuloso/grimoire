import { error, fail } from '@sveltejs/kit';
import { INSTANCE_TITLE } from '$app/env/private';
import {
	LINK_MINUTES,
	REQUEST_WINDOW_MINUTES,
	requestPasswordReset,
	withdrawPasswordReset
} from '#lib/server/auth/password-reset.js';
import { m } from '#lib/paraglide/messages.js';
import type { Actions, PageServerLoad } from './$types';
import { database } from '#lib/server/db/index.js';
import {
	changePassword,
	hasPassword,
	MIN_PASSWORD_LENGTH,
	SESSION_COOKIE,
	type AuthProblem
} from '#lib/server/auth/auth.js';
import { hasRoles } from '#lib/server/auth/access.js';
import type { Refusal } from '#lib/forms.js';
import { mailer } from '#lib/server/mail/index.js';
import { authMessage, authRefusal, isAuthProblem } from '#lib/server/auth/auth-messages.js';
import { describeLinks, oidcProviders, providerByKey } from '#lib/server/oidc/index.js';
import { linkedIssuers, unlinkIdentity } from '#lib/server/oidc/identities.js';

export const load: PageServerLoad = ({ locals, url }) => {
	const user = locals.user!;
	const db = database();
	const providers = oidcProviders();
	const issuers = linkedIssuers(db, user.id);
	// Set on the way back from linking a provider.
	const problem = url.searchParams.get('problem');
	const linked = providerByKey(url.searchParams.get('linked'));
	const refusedBy = providerByKey(url.searchParams.get('provider'));
	return {
		email: user.email,
		admin: hasRoles(user, ['admin']),
		hasPassword: hasPassword(db, user.id),
		minPasswordLength: MIN_PASSWORD_LENGTH,
		resetByMail: mailer() !== undefined,
		passwordLinkMinutes: LINK_MINUTES,
		links: describeLinks(issuers),
		linkable: providers
			.filter((provider) => !issuers.includes(provider.issuer))
			.map(({ key, label }) => ({ key, label })),
		problem: isAuthProblem(problem)
			? namingProvider(accountRefusal(problem), refusedBy)
			: undefined,
		linked: linked?.label
	};
};

/** A wrong current password is `forgotten` where this page can mail a link for a new one. */
function accountRefusal(problem: AuthProblem): Refusal & { forgotten?: true } {
	const refusal = authRefusal(problem);
	return problem === 'wrong-current-password' && mailer()
		? { ...refusal, error: m.account_wrong_current_password(), forgotten: true }
		: refusal;
}

// Several can be linked, and the browser was at another site in between.
const namingProvider = (
	refusal: ReturnType<typeof accountRefusal>,
	provider?: { label: string }
): typeof refusal =>
	provider
		? {
				...refusal,
				error: m.account_provider_refused({ provider: provider.label, reason: refusal.error })
			}
		: refusal;

export const actions = {
	password: async ({ request, cookies, getClientAddress }) => {
		const data = await request.formData();
		const current = String(data.get('current') ?? '');
		const password = String(data.get('password') ?? '');
		// What the form itself lacks is said at once, before the current password is checked.
		const lacks: AuthProblem[] = [];
		if (!current) lacks.push('current-password-missing');
		if (password.length < MIN_PASSWORD_LENGTH) lacks.push('new-password-too-short');
		if (lacks.length > 0) return fail(400, { problems: lacks.map(accountRefusal) });
		const refused = await changePassword(
			database(),
			getClientAddress(),
			cookies.get(SESSION_COOKIE)!,
			{ current, password }
		);
		if (refused) return fail(400, { problems: [accountRefusal(refused.error)] });
		return { changed: true };
	},
	/** Mails the own address a link to set a password, as "forgot password" would. */
	passwordLink: async ({ locals, getClientAddress }) => {
		const mail = mailer();
		if (!mail) error(404);
		const email = locals.user!.email;
		const link = requestPasswordReset(database(), getClientAddress(), email);
		// Undefined when this address had its links for the hour: the same answer as blocked.
		if (!link || 'error' in link) {
			return fail(429, {
				error: m.account_password_link_blocked({
					valid: LINK_MINUTES,
					minutes: REQUEST_WINDOW_MINUTES
				})
			});
		}
		const sent = await mail.send({
			to: link.to,
			subject: m.mail_reset_subject({ name: INSTANCE_TITLE }),
			text: m.mail_reset_text({
				email: link.to,
				url: mail.link(`/login/reset/${link.token}`),
				name: INSTANCE_TITLE
			})
		});
		if (!sent) {
			withdrawPasswordReset(database(), link);
			return fail(502, { error: m.account_password_link_mail_failed({ email }) });
		}
		return { linkSent: email };
	},
	/** Removes a link of the own account; the other sessions end, since one of them may be the reason. */
	unlink: async ({ request, cookies, locals }) => {
		const issuer = String((await request.formData()).get('issuer') ?? '');
		const configured = oidcProviders().map((provider) => provider.issuer);
		const refused = unlinkIdentity(
			database(),
			locals.user!.id,
			issuer,
			configured,
			cookies.get(SESSION_COOKIE)
		);
		if (refused) return fail(400, { error: authMessage(refused.error) });
		return { unlinked: true };
	}
} satisfies Actions;
