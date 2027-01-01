import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '../db/schema';
import { createUser } from './test-user';

type Auth = typeof import('./auth');
type Reset = typeof import('./password-reset');

let auth: Auth;
let reset: Reset;
let db: DatabaseSync;

const EMAIL = 'admin@example.com';
const PASSWORD = 'correct horse battery';
const NEW_PASSWORD = 'staple battery horse';
const CLIENT = 'client';
const NOW = new Date('2026-10-30T12:00:00Z');
const minutesLater = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

// The first import transforms the modules, which on a busy machine took seconds, past the timeout
// of a hook or test; imports after `vi.resetModules` reuse the transforms and take milliseconds.
beforeAll(async () => {
	await Promise.all([import('./auth'), import('./password-reset')]);
}, 60_000);

// Request counts and failed logins live in module state, so every test gets fresh modules.
beforeEach(async () => {
	vi.resetModules();
	auth = await import('./auth');
	reset = await import('./password-reset');
	db = openDatabase(':memory:');
	await createUser(db, { email: EMAIL, password: PASSWORD, roles: ['admin'] });
});

function tokenFor(email = EMAIL, client = 'client', at = NOW): string {
	const result = reset.requestPasswordReset(db, client, email, at);
	if (!result || 'error' in result) throw new Error(`no token: ${JSON.stringify(result)}`);
	return result.token;
}

async function logsIn(password: string, at = NOW): Promise<boolean> {
	return 'session' in (await auth.login(db, `login-${password}`, { email: EMAIL, password }, at));
}

describe('requestPasswordReset', () => {
	it('issues a token for a known address in any letter case and nothing for an unknown one', () => {
		const result = reset.requestPasswordReset(db, 'client', ' Admin@Example.com ', NOW);

		expect(result).toEqual({ to: EMAIL, token: expect.any(String) });
		expect(reset.requestPasswordReset(db, 'client', 'nobody@example.com', NOW)).toBeUndefined();
	});

	it('stores only a hash of the token', () => {
		const token = tokenFor();

		expect(JSON.stringify(db.prepare('SELECT * FROM password_resets').all())).not.toContain(token);
	});

	it('blocks a client after 5 requests within an hour, whatever the addresses', () => {
		for (let request = 0; request < 5; request++) {
			expect(
				reset.requestPasswordReset(db, 'flood', `x${request}@example.com`, NOW)
			).toBeUndefined();
		}

		expect(reset.requestPasswordReset(db, 'flood', EMAIL, NOW)).toEqual({ error: 'reset-blocked' });
		expect(reset.requestPasswordReset(db, 'other', EMAIL, NOW)).toHaveProperty('token');
		expect(reset.requestPasswordReset(db, 'flood', EMAIL, minutesLater(61))).toHaveProperty(
			'token'
		);
	});

	it('sends at most 3 links an hour to one address, silently, from any clients', () => {
		for (const client of ['a', 'b', 'c']) expect(tokenFor(EMAIL, client)).toBeTruthy();

		expect(reset.requestPasswordReset(db, 'd', EMAIL, NOW)).toBeUndefined();
		expect(reset.requestPasswordReset(db, 'd', EMAIL, minutesLater(61))).toHaveProperty('token');
	});
});

describe('resetPassword', () => {
	describe('after too many wrong passwords', () => {
		const login = (client: string, password: string, email = EMAIL) =>
			auth.login(db, client, { email, password }, NOW);

		async function block(client: string, email = EMAIL) {
			for (let attempt = 0; attempt < 5; attempt++) await login(client, 'wrong password', email);
			expect(await login(client, PASSWORD, email)).toEqual({ error: 'blocked' });
		}

		it('lets the client that set the new password log in at once', async () => {
			await block(CLIENT);

			await reset.resetPassword(db, CLIENT, tokenFor(), NEW_PASSWORD, NOW);

			expect(await login(CLIENT, NEW_PASSWORD)).toHaveProperty('session');
		});

		it('keeps blocking another client, and the same one for another account', async () => {
			await createUser(db, { email: 'other@example.com', password: PASSWORD, roles: [] });
			await block('guesser');
			await block(CLIENT, 'other@example.com');

			await reset.resetPassword(db, CLIENT, tokenFor(), NEW_PASSWORD, NOW);

			expect(await login('guesser', NEW_PASSWORD)).toEqual({ error: 'blocked' });
			expect(await login(CLIENT, PASSWORD, 'other@example.com')).toEqual({ error: 'blocked' });
		});

		it('keeps blocking when the password was not set', async () => {
			await block(CLIENT);

			await reset.resetPassword(db, CLIENT, 'guess', NEW_PASSWORD, NOW);
			await reset.resetPassword(db, CLIENT, tokenFor(), 'short', NOW);

			expect(await login(CLIENT, PASSWORD)).toEqual({ error: 'blocked' });
		});
	});

	it('sets the new password once; the link is void afterwards', async () => {
		const token = tokenFor();

		expect(await reset.resetPassword(db, CLIENT, token, NEW_PASSWORD, NOW)).toBeUndefined();
		expect(await logsIn(NEW_PASSWORD)).toBe(true);
		expect(await logsIn(PASSWORD)).toBe(false);
		expect(reset.resetLinkValid(db, token, NOW)).toBe(false);
		expect(await reset.resetPassword(db, CLIENT, token, 'another long password', NOW)).toEqual({
			error: 'reset-link-invalid'
		});
	});

	it('lets only one of two requests with the same link through', async () => {
		const token = tokenFor();

		const results = await Promise.all([
			reset.resetPassword(db, CLIENT, token, NEW_PASSWORD, NOW),
			reset.resetPassword(db, CLIENT, token, 'another long password', NOW)
		]);

		expect(results).toContainEqual({ error: 'reset-link-invalid' });
		expect(results).toContain(undefined);
	});

	it('refuses an expired or unknown link', async () => {
		const token = tokenFor();

		expect(reset.resetLinkValid(db, token, minutesLater(59))).toBe(true);
		expect(reset.resetLinkValid(db, token, minutesLater(60))).toBe(false);
		expect(await reset.resetPassword(db, CLIENT, token, NEW_PASSWORD, minutesLater(60))).toEqual({
			error: 'reset-link-invalid'
		});
		expect(await reset.resetPassword(db, CLIENT, 'guess', NEW_PASSWORD, NOW)).toEqual({
			error: 'reset-link-invalid'
		});
		expect(await logsIn(PASSWORD)).toBe(true);
	});

	it('keeps the link for a password that is too short', async () => {
		const token = tokenFor();

		expect(await reset.resetPassword(db, CLIENT, token, 'short', NOW)).toEqual({
			error: 'password-too-short'
		});
		expect(reset.resetLinkValid(db, token, NOW)).toBe(true);
	});

	it('ends every session of the user and voids their other links', async () => {
		const session = await auth.login(db, 'laptop', { email: EMAIL, password: PASSWORD }, NOW);
		if (!('session' in session)) throw new Error(session.error);
		const first = tokenFor(EMAIL, 'a');
		const second = tokenFor(EMAIL, 'b');

		await reset.resetPassword(db, CLIENT, second, NEW_PASSWORD, NOW);

		expect(auth.sessionUser(db, session.session, NOW)).toBeUndefined();
		expect(reset.resetLinkValid(db, first, NOW)).toBe(false);
	});
});

describe('an account without a password', () => {
	beforeEach(() => db.exec(`UPDATE users SET password_hash = NULL WHERE email = '${EMAIL}'`));

	it('cannot log in or change a password, but sets a first one with a reset link', async () => {
		expect(await logsIn(PASSWORD)).toBe(false);
		expect(await logsIn('')).toBe(false);
		expect(await reset.resetPassword(db, CLIENT, tokenFor(), NEW_PASSWORD, NOW)).toBeUndefined();
		expect(await logsIn(NEW_PASSWORD)).toBe(true);
		expect(auth.hasPassword(db, 1)).toBe(true);
	});
});

describe('createPasswordLink', () => {
	const userId = () => (db.prepare('SELECT id FROM users').get() as { id: number }).id;

	it('issues a link for the account that works for 24 hours', async () => {
		const link = reset.createPasswordLink(db, userId(), NOW)!;

		expect(link.to).toBe(EMAIL);
		expect(reset.resetLinkValid(db, link.token, minutesLater(24 * 60 - 1))).toBe(true);
		expect(reset.resetLinkValid(db, link.token, minutesLater(24 * 60))).toBe(false);
	});

	it('voids the earlier links of the account, its own and requested ones', () => {
		const requested = tokenFor();
		const first = reset.createPasswordLink(db, userId(), NOW)!.token;
		const second = reset.createPasswordLink(db, userId(), NOW)!.token;

		expect(reset.resetLinkValid(db, requested, NOW)).toBe(false);
		expect(reset.resetLinkValid(db, first, NOW)).toBe(false);
		expect(reset.resetLinkValid(db, second, NOW)).toBe(true);
	});

	it('keeps the current password until the link is used', async () => {
		const { token } = reset.createPasswordLink(db, userId(), NOW)!;
		expect(await logsIn(PASSWORD)).toBe(true);

		await reset.resetPassword(db, CLIENT, token, NEW_PASSWORD, NOW);

		expect(await logsIn(PASSWORD)).toBe(false);
		expect(await logsIn(NEW_PASSWORD)).toBe(true);
	});

	it('issues nothing for an unknown account', () => {
		expect(reset.createPasswordLink(db, 999, NOW)).toBeUndefined();
	});
});
