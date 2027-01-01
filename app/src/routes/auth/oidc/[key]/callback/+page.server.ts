import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { ENCRYPTION_KEY } from '$app/env/private';
import { database } from '#lib/server/db/index.js';
import { homeOf, mayOpen, WELCOME_PAGE } from '#lib/server/auth/access.js';
import { clientKey, createAttemptLimit } from '#lib/server/auth/attempt-limit.js';
import { accountExists, type AuthProblem } from '#lib/server/auth/auth.js';
import {
	createSession,
	deleteSessionByHash,
	SESSION_COOKIE,
	sessionCookieOptions,
	sessionUser
} from '#lib/server/auth/auth.js';
import { log } from '#lib/server/log.js';
import { providerByKey } from '#lib/server/oidc/index.js';
import { acceptInvitationWithIdentity } from '#lib/server/admin/invitations.js';
import {
	FLOW_COOKIE,
	flowCookieOptions,
	LINK_COOKIE,
	REFUSED_COOKIE
} from '#lib/server/oidc/cookie.js';
import { decideLogin } from '#lib/server/oidc/decision.js';
import {
	classifyLoginFailure,
	finishFlow,
	openFlow,
	ProviderMisconfigured,
	ProviderUnavailable,
	sealLink,
	sealRefusedEmail,
	unavailableMessage
} from '#lib/server/oidc/flow.js';
import { createLinkedUser, linkedUser } from '#lib/server/oidc/identities.js';
import { refusedAddress } from '#lib/server/oidc/refusal.js';

// A plain page: it only forwards, and must not run its load a second time in the browser.
export const csr = false;

// Each answer costs a request to the provider; a client sending answers in a loop is stopped. Only
// failures count: many people log in from one office address within minutes.
const answers = createAttemptLimit(30, 15);

/**
 * Takes the provider's answer and logs the user in. The session cookie is strict and therefore not
 * sent on a request that comes from the provider's site; the page forwards from here, a request of
 * this site, so the first page after it already sees the login. A refusal is forwarded the same
 * way: a redirect would arrive without the session of a user who was linking an account.
 */
export const load: PageServerLoad = async ({ params, url, cookies, getClientAddress, locals }) => {
	const provider = providerByKey(params.key);
	if (!provider) error(404);
	const now = new Date();
	const opened = openFlow(cookies.get(FLOW_COOKIE), provider.key, ENCRYPTION_KEY.oidcFlows, now);
	cookies.delete(FLOW_COOKIE, flowCookieOptions);
	// Back or reload after a login: the page stays in the history, its flow is gone.
	if ('problem' in opened && locals.user) redirect(303, homeOf(locals.user));
	const started = 'flow' in opened ? opened.flow : opened.expired;
	const refuse = (problem: AuthProblem) => ({
		next: refusedAddress(started, provider.key, problem)
	});
	// Names the address the provider sent, as several accounts there may be open in the browser. Only
	// in a cookie: an address would stand in the history.
	const refuseEmail = (problem: AuthProblem, email: string) => {
		const sealed = sealRefusedEmail(email, ENCRYPTION_KEY.oidcFlows, now);
		if (sealed) cookies.set(REFUSED_COOKIE, sealed, { ...flowCookieOptions, maxAge: 60 });
		return refuse(problem);
	};
	const client = clientKey(getClientAddress());
	if (!answers.take(client, now)) {
		log.info(`OIDC login through ${provider.key} refused: too many failed logins from the client`);
		return refuse('oidc-blocked');
	}
	if ('problem' in opened) {
		log.info(`OIDC login through ${provider.key} failed: the flow cookie is ${opened.problem}`);
		return refuse('oidc-failed');
	}
	const { flow } = opened;

	let claims: Record<string, unknown>;
	try {
		claims = await finishFlow(provider, url.searchParams, flow, now);
	} catch (failure) {
		if (failure instanceof ProviderUnavailable) {
			log.warn(unavailableMessage(provider.key, failure));
			return refuse(
				failure instanceof ProviderMisconfigured ? 'oidc-misconfigured' : 'oidc-unavailable'
			);
		}
		const { text, cause } = classifyLoginFailure(failure);
		const message = `OIDC login through ${provider.key} failed: ${text}`;
		// Such as invalid_client: only the operator can fix it, another try will not help.
		if (cause === 'configuration') {
			log.warn(message);
			return refuse('oidc-misconfigured');
		}
		log.info(message);
		return refuse(cause === 'cancelled' && !flow.link ? 'oidc-cancelled' : 'oidc-failed');
	}

	const db = database();
	const decision = decideLogin(
		claims,
		provider,
		{
			linkedUser: (issuer, subject) => linkedUser(db, issuer, subject),
			accountExists: (email) => accountExists(db, email)
		},
		flow
	);
	if (decision.action === 'refuse') {
		log.info(`OIDC login through ${provider.key} refused: ${decision.reason}`);
		return decision.email ? refuseEmail(decision.reason, decision.email) : refuse(decision.reason);
	}

	if (decision.action === 'link') {
		// The session cookie does not come along from the provider's site: the identity waits in a
		// cookie of its own for the next request of this site, which carries the session.
		const expiresAt = new Date(now.getTime() + 60_000).toISOString();
		const link = { provider: provider.key, ...decision.identity, session: flow.link!, expiresAt };
		cookies.set(LINK_COOKIE, sealLink(link, ENCRYPTION_KEY.oidcFlows), {
			...flowCookieOptions,
			maxAge: 60
		});
		answers.giveBack(client);
		return { next: '/account/link' };
	}

	let userId: number;
	let isNewAccount = true;
	if (decision.action === 'login') {
		userId = decision.userId;
		isNewAccount = false;
	} else if (decision.action === 'accept-invitation') {
		const accepted = acceptInvitationWithIdentity(db, flow.invite!, decision.identity, now);
		if ('error' in accepted) {
			log.info(`OIDC invitation through ${provider.key} refused: ${accepted.error}`);
			return refuse(accepted.error);
		}
		log.info(`OIDC provider ${provider.key} accepted an invitation`);
		userId = accepted.userId;
	} else {
		const { issuer, subject } = decision.identity;
		const created = createLinkedUser(db, decision.email, issuer, subject);
		// Taken by a parallel request between the decision and the insert.
		if (created === undefined) return refuseEmail('oidc-email-taken', decision.email);
		log.info(`OIDC provider ${provider.key} created an account`);
		userId = created;
	}
	if (flow.replaces) deleteSessionByHash(db, flow.replaces);
	const session = createSession(db, userId, now);
	cookies.set(SESSION_COOKIE, session, sessionCookieOptions);
	answers.giveBack(client);
	const user = sessionUser(db, session, now)!;
	if (!isNewAccount) return { next: flow.next || homeOf(user) };
	// A new account is welcomed rather than turned away from a page it has no role for.
	const open = flow.next && mayOpen(user, new URL(flow.next, url).pathname);
	return { next: open ? flow.next : WELCOME_PAGE };
};
