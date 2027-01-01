import { describe, it, expect, vi } from 'vitest';
import { isRedirect } from '@sveltejs/kit';
import { ProviderMisconfigured, ProviderUnavailable } from '#lib/server/oidc/flow.js';
import { sha256 } from '#lib/server/sha256.js';

const startFlow = vi.fn();
const adminExists = vi.fn(() => true);

vi.mock('$app/env/private', () => ({
	ENCRYPTION_KEY: { oidcFlows: Buffer.alloc(32) },
	LOG_FORMAT: 'ecs',
	LOG_LEVEL: 'error',
	TZ: 'UTC'
}));
vi.mock('#lib/server/db/index.js', () => ({ database: () => undefined }));
vi.mock('#lib/server/auth/auth.js', async (original) => ({
	...(await original<typeof import('#lib/server/auth/auth.js')>()),
	checkAdminAccount: () => adminExists()
}));
vi.mock('#lib/server/oidc/index.js', () => ({
	providerByKey: (key: string) => (key === 'gitlab' ? { key: 'gitlab' } : undefined)
}));
vi.mock('#lib/server/oidc/flow.js', async (original) => ({
	...(await original<typeof import('#lib/server/oidc/flow.js')>()),
	startFlow: (...args: unknown[]) => startFlow(...args)
}));

vi.mock('#lib/server/mail/index.js', () => ({ mailer: () => undefined }));
vi.mock('#lib/server/admin/invitations.js', () => ({
	invitedEmail: (_: unknown, token: string) =>
		token === 'open-invitation' ? 'partner@example.com' : undefined
}));

async function start(
	cookies: unknown = { get: () => undefined, set: vi.fn(), delete: vi.fn() },
	fields: Record<string, string> = {}
): Promise<string> {
	const { POST } = await import('./+server');
	try {
		await POST({
			params: { key: 'gitlab' },
			request: new Request('https://grimoire.example/auth/oidc/gitlab', {
				method: 'POST',
				body: new URLSearchParams(fields)
			}),
			cookies,
			url: new URL('https://grimoire.example/auth/oidc/gitlab')
		} as never);
	} catch (thrown) {
		if (isRedirect(thrown)) return thrown.location;
		throw thrown;
	}
	throw new Error('no redirect');
}

describe('starting a login before setup', () => {
	it('leads to the setup and starts no flow while there is no admin', async () => {
		adminExists.mockReturnValueOnce(false);
		startFlow.mockClear();

		expect(await start()).toBe('/setup');
		expect(startFlow).not.toHaveBeenCalled();
	});
});

describe('starting a login at a provider that cannot be used', () => {
	it('asks to try later when the provider is down', async () => {
		startFlow.mockRejectedValue(new ProviderUnavailable('discovery failed: HTTP 503'));
		expect(await start()).toBe('/login?problem=oidc-unavailable&provider=gitlab');
	});

	it('asks to tell an admin when its settings are wrong', async () => {
		startFlow.mockRejectedValue(new ProviderMisconfigured('discovery failed: issuer mismatch'));
		expect(await start()).toBe('/login?problem=oidc-misconfigured&provider=gitlab');
	});

	it('leads back to where it was started, and never to another site', async () => {
		startFlow.mockRejectedValue(new ProviderUnavailable('discovery failed: HTTP 503'));
		expect(await start(undefined, { next: '/account?a=1&b=2' })).toBe(
			'/login?problem=oidc-unavailable&provider=gitlab&next=%2Faccount%3Fa%3D1%26b%3D2'
		);
		expect(await start(undefined, { next: 'https://evil.example/' })).toBe(
			'/login?problem=oidc-unavailable&provider=gitlab&next=%2F'
		);
		expect(await start(undefined, { invite: 'open-invitation' })).toBe(
			'/invite/open-invitation?problem=oidc-unavailable&provider=gitlab'
		);
	});

	it('leads an invitation that is no longer valid back to its page, without a flow', async () => {
		startFlow.mockClear();
		expect(await start(undefined, { invite: 'used/../invitation' })).toBe(
			'/invite/used%2F..%2Finvitation'
		);
		expect(startFlow).not.toHaveBeenCalled();
	});
});

describe('starting a login while logged in', () => {
	it('keeps the session and hands its hash to the flow, to end it once the login succeeds', async () => {
		startFlow.mockRejectedValue(new ProviderUnavailable('discovery failed: HTTP 503'));
		const cookies = { get: () => 'current-session', set: vi.fn(), delete: vi.fn() };

		await start(cookies as never);

		expect(cookies.delete).not.toHaveBeenCalled();
		expect(startFlow).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({ replaces: sha256('current-session') })
		);
	});
});
