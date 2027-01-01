import { authMessage, isAuthProblem, providerMessage } from '#lib/server/auth/auth-messages.js';
import type { AuthProblem } from '#lib/server/auth/auth.js';
import { addressWith } from '#lib/login-address.js';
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

/** What the page a refused login came back to says; `cancelled` by the user, so no error. */
export function refusedLogin(url: URL): { message: string; cancelled: boolean } | undefined {
	const problem = url.searchParams.get('problem');
	if (!isAuthProblem(problem)) return undefined;
	return {
		message: providerMessage(authMessage(problem), providerByKey(url.searchParams.get('provider'))),
		cancelled: problem === 'oidc-cancelled'
	};
}
