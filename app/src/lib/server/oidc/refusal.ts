import { authMessage, isAuthProblem, providerMessage } from '#lib/server/auth/auth-messages.js';
import type { AuthProblem } from '#lib/server/auth/auth.js';
import { addressWith } from '#lib/login-address.js';
import { m } from '#lib/paraglide/messages.js';
import { createsAccounts } from './decision.js';
import type { OidcFlow } from './flow.js';
import { providerByKey } from './index.js';

/**
 * Where a login at the provider with `key` that got no session leads back to, with the reason: the
 * page it was started from. A login keeps the page it was meant to end on. `started` is the flow as
 * this server sealed it, never anything the provider sent.
 */
export function refusedAddress(
	started: Pick<OidcFlow, 'next' | 'invite' | 'link'> | undefined,
	key: string,
	problem: AuthProblem
): string {
	const reason = { problem, provider: key };
	if (started?.link) return addressWith('/account', reason);
	if (started?.invite) {
		return addressWith(`/invite/${encodeURIComponent(started.invite)}`, reason);
	}
	return addressWith('/login', { ...reason, next: started?.next });
}

/**
 * What the page a refused login came back to says; `cancelled` by the user, so no error.
 * `emailTaken` where the account exists and may still need a password. `toAccount` where the way on
 * is to log in with a password and link the provider there. `email` is the address the provider
 * sent, named where the refusal is about it; `invited` on the page of an invitation.
 */
export function refusedLogin(
	url: URL,
	{ email, invited = false }: { email?: string; invited?: boolean } = {}
): { message: string; cancelled: boolean; emailTaken: boolean; toAccount: boolean } | undefined {
	const problem = url.searchParams.get('problem');
	// The other refusals belong to forms of their own, and a link could show them here.
	if (!isAuthProblem(problem) || !problem.startsWith('oidc-')) return undefined;
	const provider = providerByKey(url.searchParams.get('provider'));
	const noAccount = problem === 'oidc-not-allowed' || problem === 'oidc-no-email';
	// Where no address would do, the refusal must not blame the one that was sent.
	const noSignup = noAccount && provider && !createsAccounts(provider);
	const cancelled = problem === 'oidc-cancelled';
	const emailTaken = problem === 'oidc-email-taken';
	let reason = authMessage(problem);
	if (noSignup) reason = m.auth_oidc_no_signup();
	if (cancelled && invited) reason = m.invite_cancelled();
	const aboutEmail =
		emailTaken || problem === 'oidc-claims' || (problem === 'oidc-not-allowed' && !noSignup);
	const named =
		provider && email && aboutEmail ? { label: `${provider.label} (${email})` } : provider;
	return {
		message: providerMessage(reason, named),
		cancelled,
		emailTaken,
		toAccount: noAccount || emailTaken
	};
}
