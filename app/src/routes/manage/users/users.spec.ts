import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { isHttpError, isRedirect } from '@sveltejs/kit';
import { openDatabase } from '#lib/server/db/schema.js';
import { invitedEmail, inviteUser, listInvitations } from '#lib/server/admin/invitations.js';
import { listUsers } from '#lib/server/admin/users.js';
import { resetLinkValid } from '#lib/server/auth/password-reset.js';
import type { Mailer } from '#lib/server/mail/smtp.js';
import { login } from '#lib/server/auth/auth.js';
import { createApiKey } from '#lib/server/api-keys.js';
import { m } from '#lib/paraglide/messages.js';
import { createUser } from '#lib/server/auth/test-user.js';
import * as page from './+page.server';

let db: DatabaseSync;
let mail: Mailer | undefined;

vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
vi.mock('#lib/server/mail/index.js', () => ({ mailer: () => mail }));
vi.mock('$app/env/private', () => ({
	INSTANCE_TITLE: 'Acme Docs',
	BASE_URL: 'https://grimoire.example',
	OIDC_PROVIDERS: 'gitlab entra',
	TZ: 'Asia/Tokyo'
}));
for (const key of ['GITLAB', 'ENTRA']) {
	vi.stubEnv(`OIDC_${key}_ISSUER`, `https://${key.toLowerCase()}.example.com`);
	vi.stubEnv(`OIDC_${key}_CLIENT_ID`, 'grimoire');
	vi.stubEnv(`OIDC_${key}_CLIENT_SECRET`, 'secret');
}
// The other one signs nobody up.
vi.stubEnv('OIDC_GITLAB_ALLOWED_DOMAINS', 'example.com');

const ADMIN = { id: 1, email: 'admin@example.com', roles: ['admin'] };
const PASSWORD = 'correct horse battery';
/** The answer when what the action is for went in another window. */
const GONE = { status: 404, data: { gone: true } };
let session: string;

function action(name: keyof typeof page.actions, id: number, fields: Record<string, string> = {}) {
	return page.actions[name]({
		request: new Request(`https://grimoire.example/manage/users?/${name}`, {
			method: 'POST',
			body: new URLSearchParams({ id: String(id), ...fields })
		}),
		locals: { user: ADMIN },
		cookies: { get: (name: string) => (name === 'grimoire_session' ? session : undefined) },
		getClientAddress: () => '203.0.113.7',
		url: new URL(`https://grimoire.example/manage/users?/${name}`)
	} as never) as Promise<Record<string, unknown> | undefined>;
}

function listed(query: string) {
	return page.load({
		locals: { user: ADMIN },
		url: new URL(`https://grimoire.example/manage/users${query}`)
	} as never) as { users: { rows: { email: string }[]; total: number }; invitable?: string };
}

beforeEach(async () => {
	mail = undefined;
	db = openDatabase(':memory:');
	await createUser(db, { email: ADMIN.email, password: PASSWORD, roles: ['admin'] });
	db.exec("INSERT INTO users (id, email, password_hash) VALUES (2, 'writer@example.com', 'hash')");
	const loggedIn = await login(db, 'admin-pc', { email: ADMIN.email, password: PASSWORD });
	if (!('session' in loggedIn)) throw new Error(loggedIn.error);
	session = loggedIn.session;
});

describe('users page', () => {
	it('lists open invitations before the users, in either direction and under the role filter', () => {
		const twoDaysAgo = new Date(Date.now() - 2 * 86_400_000);
		inviteUser(db, 'new@example.com', 1, twoDaysAgo);
		inviteUser(db, 'boss@example.com', 1, new Date(), 'admin');
		const load = (search = '') =>
			page.load({
				locals: { user: ADMIN },
				url: new URL(`https://grimoire.example/manage/users${search}`)
			} as never) as { users: { rows: { email: string }[] } };
		const emails = (search?: string) => load(search).users.rows.map((row) => row.email);

		expect(load()).toMatchObject({
			users: {
				rows: [
					{ kind: 'invitation', email: 'boss@example.com', role: 'admin', daysAgo: 0 },
					{ kind: 'invitation', email: 'new@example.com', role: null, daysAgo: 2, expired: false },
					{ kind: 'user', email: 'admin@example.com', roles: ['admin'], keys: 0 },
					{ kind: 'user', email: 'writer@example.com', roles: [], keys: 0 }
				]
			},
			me: 1,
			lastAdmin: true,
			hasPassword: true,
			mailConfigured: false
		});
		expect(emails('?sort=-email')).toEqual([
			'new@example.com',
			'boss@example.com',
			'writer@example.com',
			'admin@example.com'
		]);
		expect(emails('?role=admin')).toEqual(['boss@example.com', 'admin@example.com']);
		expect(emails('?search=new')).toEqual(['new@example.com']);
		// The address of the former tab.
		expect(emails('?tab=invitations')).toHaveLength(4);
	});

	it('filters by state, together with the role', () => {
		inviteUser(db, 'new@example.com', 1);
		inviteUser(db, 'late@example.com', 1, new Date(Date.now() - 8 * 86_400_000), 'admin');
		db.exec(`INSERT INTO users (id, email) VALUES (3, 'locked@example.com');
			INSERT INTO user_identities VALUES (3, 'https://old.example.com/realms/a', '42')`);
		const emails = (search: string) => {
			const loaded = page.load({
				locals: { user: ADMIN },
				url: new URL(`https://grimoire.example/manage/users${search}`)
			} as never) as { users: { rows: { email: string }[] } };
			return loaded.users.rows.map((row) => row.email);
		};

		expect(emails('?state=account')).toEqual([
			'admin@example.com',
			'locked@example.com',
			'writer@example.com'
		]);
		expect(emails('?state=open')).toEqual(['new@example.com']);
		expect(emails('?state=expired')).toEqual(['late@example.com']);
		expect(emails('?state=no-login')).toEqual(['locked@example.com']);
		expect(emails('?state=account&role=admin')).toEqual(['admin@example.com']);
		expect(emails('?state=&role=')).toHaveLength(5);

		// Who vouched for the admin role is an admin no longer.
		expect(emails('?state=lapsed')).toEqual([]);
		inviteUser(db, 'lapsed@example.com', 2, new Date(), 'admin');
		expect(emails('?state=lapsed')).toEqual(['lapsed@example.com']);
		expect(emails('?state=open')).toEqual(['lapsed@example.com', 'new@example.com']);
		// Its row names the admin role, but accepted now it makes a user.
		expect(emails('?state=lapsed&role=user')).toEqual(['lapsed@example.com']);
		expect(emails('?state=lapsed&role=admin')).toEqual(['lapsed@example.com']);
		expect(emails('?role=admin')).toEqual([
			'lapsed@example.com',
			'late@example.com',
			'admin@example.com'
		]);
	});

	it('sorts the accounts by their keys, above the invitations', () => {
		inviteUser(db, 'new@example.com', 1);
		createApiKey(db, 'laptop', 'all', null, 2);
		const emails = (sort: string) => listed(`?sort=${sort}`).users.rows.map((row) => row.email);
		expect(emails('-keys')).toEqual(['writer@example.com', 'admin@example.com', 'new@example.com']);
		expect(emails('keys')).toEqual(['admin@example.com', 'writer@example.com', 'new@example.com']);
	});

	it('leads to one address that is part of another', () => {
		db.exec("INSERT INTO users (id, email) VALUES (3, 'ghostwriter@example.com')");
		expect(listed('?search=writer@example.com').users.total).toBe(2);
		expect(listed('?email=writer@example.com').users.rows).toMatchObject([
			{ email: 'writer@example.com' }
		]);
	});

	it('offers to invite an address nobody has, also where a filter hides who has it', () => {
		expect(listed('?search=New@example.com').invitable).toBe('new@example.com');
		expect(listed('?search=new').invitable).toBeUndefined();
		expect(listed('?search=writer@example.com&role=admin')).toMatchObject({
			users: { total: 0 },
			invitable: undefined
		});
	});

	it('tells of a password link only for who cannot log in, and nothing of the link itself', async () => {
		db.exec(`INSERT INTO users (id, email) VALUES (3, 'locked@example.com');
			INSERT INTO user_identities VALUES (3, 'https://old.example.com/realms/a', '42')`);
		const links = [await action('passwordLink', 2), await action('passwordLink', 3)] as {
			passwordLink: { link: string };
		}[];
		const loaded = page.load({
			locals: { user: ADMIN },
			url: new URL('https://grimoire.example/manage/users')
		} as never);

		expect(loaded).toMatchObject({
			users: {
				rows: [
					{ email: 'admin@example.com', passwordLinkUntil: null },
					{
						email: 'locked@example.com',
						passwordLinkUntil: expect.stringMatching(/^\d{4}-/),
						links: [
							{
								issuer: 'https://old.example.com/realms/a',
								label: 'old.example.com',
								configured: false
							}
						]
					},
					{ email: 'writer@example.com', passwordLinkUntil: null }
				]
			}
		});
		const hashes = db.prepare('SELECT token_hash AS hash FROM password_resets').all();
		const secrets = [
			...links.map(({ passwordLink }) => passwordLink.link.split('/login/reset/')[1]),
			...hashes.map(({ hash }) => String(hash))
		];
		expect(secrets).toHaveLength(4);
		for (const secret of secrets) expect(JSON.stringify(loaded)).not.toContain(secret);
	});

	it('expects a deleted user back only through a provider that creates accounts', () => {
		db.exec(`INSERT INTO users (id, email) VALUES
				(3, 'gitlab@example.com'), (4, 'entra@example.com'), (5, 'old@example.com');
			INSERT INTO user_identities VALUES (3, 'https://gitlab.example.com', '1'),
				(4, 'https://entra.example.com', '1'), (5, 'https://old.example.com', '1')`);
		const rows = listed('').users.rows as { email: string; mayReturn: boolean }[];
		expect(rows.filter((row) => row.mayReturn).map((row) => row.email)).toEqual([
			'gitlab@example.com'
		]);
	});

	it('names who sent an invitation', () => {
		inviteUser(db, 'new@example.com', 1);
		expect(listed('?search=new').users.rows).toMatchObject([{ invitedBy: ADMIN.email }]);
	});

	it('says that only one address goes, and tells a typo from it', async () => {
		const several = { status: 400, data: { error: m.invite_error_several(), field: 'email' } };
		for (const email of [
			'a@example.com, b@example.com',
			'a@example.com b@example.com',
			'Anna <a@example.com>; Ben <b@example.com>'
		]) {
			expect(await action('invite', 0, { email })).toMatchObject(several);
		}
		for (const email of ['a@example', 'Anna a@example.com']) {
			expect(await action('invite', 0, { email })).toMatchObject({
				data: { error: m.auth_email_invalid(), field: 'email' }
			});
		}
		expect(listInvitations(db)).toEqual([]);
	});

	it('refuses an address that is none before the password, and nothing else', async () => {
		const asAdmin = (email: string) => action('invite', 0, { email, role: 'admin' });
		expect(await asAdmin('foo')).toMatchObject({ status: 400, data: { field: 'email' } });
		// Whether there is an account is told only with the password.
		expect(await asAdmin('writer@example.com')).toMatchObject({ data: { field: 'current' } });
	});

	it('names the row that stands in the way of an invitation', async () => {
		inviteUser(db, 'new@example.com', 1);
		for (const email of ['New@example.com ', 'writer@example.com']) {
			expect(await action('invite', 0, { email })).toMatchObject({
				status: 400,
				data: { field: 'email', listed: email.trim().toLowerCase() }
			});
		}
	});

	it('gives the last day of an invitation in the time zone of the instance', () => {
		inviteUser(db, 'new@example.com', 1, new Date('2026-01-01T20:00:00Z'));
		const loaded = page.load({
			locals: { user: ADMIN },
			url: new URL('https://grimoire.example/manage/users?search=new')
		} as never);
		// Seven days later it is the 8th in UTC.
		expect(loaded).toMatchObject({ users: { rows: [{ expired: true, expiresOn: '2026-01-09' }] } });
	});

	it('tells of open invitations also where a search hides them', () => {
		const load = () =>
			page.load({
				locals: { user: ADMIN },
				url: new URL('https://grimoire.example/manage/users?search=nobody')
			} as never);
		expect(load()).toMatchObject({ hasInvitations: false });
		inviteUser(db, 'new@example.com', 1);
		expect(load()).toMatchObject({ hasInvitations: true, users: { total: 0 } });
	});

	it('tells the last admin and one without a password, whatever the list shows', () => {
		const load = () =>
			page.load({
				locals: { user: ADMIN },
				url: new URL('https://grimoire.example/manage/users?search=writer')
			} as never);
		expect(load()).toMatchObject({ lastAdmin: true, hasPassword: true });
		db.exec(`INSERT INTO user_roles VALUES (2, 'admin');
			UPDATE users SET password_hash = NULL WHERE id = 1`);
		expect(load()).toMatchObject({ lastAdmin: false, hasPassword: false });
	});

	it('replaces an expired invitation by one as an admin only with the current password', async () => {
		inviteUser(db, 'boss@example.com', 1, new Date(Date.now() - 8 * 86_400_000));
		const [old] = listInvitations(db);
		const invited = { email: 'boss@example.com', role: 'admin' };

		expect(await action('invite', 0, invited)).toMatchObject({
			status: 400,
			data: { field: 'current' }
		});
		expect(listInvitations(db)).toEqual([old]);
		expect(await action('invite', 0, { ...invited, current: PASSWORD })).toHaveProperty('invited');
		expect(listInvitations(db)).toMatchObject([{ role: 'admin' }]);
	});

	it('tells that a user takes the place of an expired invitation as an admin', async () => {
		const expired = new Date(Date.now() - 8 * 86_400_000);
		inviteUser(db, 'boss@example.com', 1, expired, 'admin');
		inviteUser(db, 'new@example.com', 1, expired);
		const invited = (email: string) => action('invite', 0, { email });
		expect(await invited('boss@example.com')).toMatchObject({
			invited: { role: 'user', replacesAdmin: true }
		});
		expect(await invited('new@example.com')).not.toHaveProperty('invited.replacesAdmin');
	});

	it('knows before sending whose expired invitation was for an admin, whatever the list shows', () => {
		const expired = new Date(Date.now() - 8 * 86_400_000);
		inviteUser(db, 'boss@example.com', 1, expired, 'admin');
		inviteUser(db, 'new@example.com', 1, expired);
		inviteUser(db, 'chief@example.com', 1, new Date(), 'admin');
		expect(listed('?search=nobody')).toMatchObject({ expiredAdmins: ['boss@example.com'] });
	});

	it('invites an admin only with the current password, also when sending again', async () => {
		const invited = { email: 'boss@example.com', role: 'admin' };
		expect(await action('invite', 0, invited)).toMatchObject({
			status: 400,
			data: { error: 'Enter your current password.', field: 'current' }
		});
		expect(listInvitations(db)).toEqual([]);

		expect(await action('invite', 0, { ...invited, current: PASSWORD })).toHaveProperty('invited');
		const [{ id, role }] = listInvitations(db);
		expect(role).toBe('admin');
		// Without a mail server the new link shows on the page.
		expect(await action('resend', id)).toMatchObject({ status: 400, data: { field: 'current' } });
		expect(await action('resend', id, { current: PASSWORD })).toHaveProperty(
			'invited.role',
			'admin'
		);
	});

	it('leads an admin who gives up the own role out of the management area', async () => {
		db.exec("INSERT INTO user_roles VALUES (2, 'admin')");
		const left = await action('demote', ADMIN.id).catch((error) => error);
		expect(isRedirect(left) && left.location).toBe('/');
		expect(listUsers(db)[0].roles).toEqual([]);
	});

	it('sends an invitation again with a new link, which voids the old one', async () => {
		const first = inviteUser(db, 'new@example.com', 1) as { token: string };
		const [{ id }] = listInvitations(db);
		const result = (await action('resend', id)) as { invited: { link: string } };

		const token = result.invited.link.split('/invite/')[1];
		expect(invitedEmail(db, token)).toBe('new@example.com');
		expect(invitedEmail(db, first.token)).toBeUndefined();
	});

	it('names in the mail of an invitation the admin who sends it, also when sending again', async () => {
		const texts: string[] = [];
		mail = {
			send: async ({ text }) => texts.push(text) > 0,
			link: (path) => `https://grimoire.example${path}`
		};
		await action('invite', 0, { email: 'new@example.com' });
		// Sent first by someone else.
		inviteUser(db, 'again@example.com', 2);
		const again = listInvitations(db).find(({ email }) => email === 'again@example.com')!;
		await action('resend', again.id);

		expect(texts.map((text) => text.split('\n')[0])).toEqual([
			'admin@example.com invited you to Acme Docs as new@example.com.',
			'admin@example.com invited you to Acme Docs as again@example.com.'
		]);
	});

	it('creates a link to set the password of an account, shown once without a mail server', async () => {
		const first = (await action('passwordLink', 2)) as { passwordLink: { link: string } };
		const second = (await action('passwordLink', 2)) as {
			passwordLink: { email: string; link: string };
		};

		expect(second.passwordLink.email).toBe('writer@example.com');
		expect(second.passwordLink.link).toMatch(/^https:\/\/grimoire\.example\/login\/reset\/[\w-]+$/);
		const token = (result: { passwordLink: { link: string } }) =>
			result.passwordLink.link.split('/login/reset/')[1];
		expect(resetLinkValid(db, token(second))).toBe(true);
		expect(resetLinkValid(db, token(first))).toBe(false);
		expect(await action('passwordLink', 99)).toMatchObject(GONE);
	});

	it('refuses a password link for the own account, also when sent without the page', async () => {
		const thrown = await action('passwordLink', ADMIN.id).catch((error) => error);

		expect(isHttpError(thrown) && thrown.status).toBe(403);
		expect(db.prepare('SELECT count(*) AS n FROM password_resets').get()).toEqual({ n: 0 });
	});

	it('withdraws an invitation', async () => {
		const { token } = inviteUser(db, 'new@example.com', 1) as { token: string };
		await action('withdraw', listInvitations(db)[0].id);
		expect(invitedEmail(db, token)).toBeUndefined();
		expect(await action('resend', 1)).toMatchObject(GONE);
		expect(await action('withdraw', 1)).toMatchObject(GONE);
	});

	it('tells whether the address of an invitation that is gone has an account', async () => {
		for (const name of ['withdraw', 'resend'] as const) {
			expect(await action(name, 1, { email: 'Writer@example.com' })).toMatchObject({
				status: 404,
				data: {
					error: m.invitations_error_account({ email: 'writer@example.com' }),
					gone: true,
					account: true,
					email: 'writer@example.com'
				}
			});
			expect(await action(name, 1, { email: 'new@example.com' })).toMatchObject({
				status: 404,
				data: {
					error: m.invitations_error_withdrawn({ email: 'new@example.com' }),
					gone: true,
					account: false
				}
			});
		}
	});

	it('removes a link of a user, and says when it is already gone', async () => {
		db.exec("INSERT INTO user_identities VALUES (2, 'https://gitlab.example.com', '42')");
		const unlink = () => action('unlink', 2, { issuer: 'https://gitlab.example.com' });

		await unlink();
		expect(await unlink()).toMatchObject(GONE);
	});

	it('removes no link of the own account, which only the account page keeps a way into', async () => {
		db.exec("INSERT INTO user_identities VALUES (1, 'https://gitlab.example.com', '42')");
		const thrown = await action('unlink', ADMIN.id, {
			issuer: 'https://gitlab.example.com'
		}).catch((error) => error);

		expect(isHttpError(thrown) && thrown.status).toBe(403);
		expect(listUsers(db)[0].issuers).toEqual(['https://gitlab.example.com']);
	});

	it('makes a user an admin and takes the role away, but not from the last admin', async () => {
		await action('promote', 2, { current: PASSWORD });
		expect(listUsers(db)[1].roles).toEqual(['admin']);
		await action('demote', 2);
		expect(await action('demote', 1)).toMatchObject({
			status: 400,
			data: { error: 'The last admin has to keep the role. Make another user an admin first.' }
		});
		expect(listUsers(db)[0].roles).toEqual(['admin']);
	});

	it('makes nobody an admin without the current password of the admin', async () => {
		expect(await action('promote', 2)).toMatchObject({
			status: 400,
			data: { error: 'Enter your current password.', field: 'current' }
		});
		expect(await action('promote', 2, { current: 'wrong password' })).toMatchObject({
			status: 400,
			data: { error: expect.stringContaining('Wrong current password.'), field: 'current' }
		});
		// An admin without a password has none to confirm it with.
		db.exec('UPDATE users SET password_hash = NULL WHERE id = 1');
		expect(await action('promote', 2, { current: PASSWORD })).toMatchObject({
			status: 400,
			data: { field: 'current' }
		});
		expect(listUsers(db)[1].roles).toEqual([]);
	});

	it('asks for the current password before a password link for another admin only', async () => {
		db.exec("INSERT INTO user_roles VALUES (2, 'admin')");
		expect(await action('passwordLink', 2)).toMatchObject({
			status: 400,
			data: { error: 'Enter your current password.' }
		});
		expect(db.prepare('SELECT count(*) AS n FROM password_resets').get()).toEqual({ n: 0 });
		expect(await action('passwordLink', 2, { current: PASSWORD })).toHaveProperty('passwordLink');

		db.exec('DELETE FROM user_roles WHERE user_id = 2');
		expect(await action('passwordLink', 2)).toHaveProperty('passwordLink');
	});

	it('deletes a user with API keys only with their address, also for a key made meanwhile', async () => {
		createApiKey(db, 'laptop', 'all', null, 2);
		for (const confirmation of ['', 'writer']) {
			expect(await action('delete', 2, { confirmation })).toMatchObject({
				status: 400,
				data: { error: expect.stringContaining('writer@example.com'), field: 'confirmation' }
			});
		}
		expect(listUsers(db)).toMatchObject([{ keys: 0 }, { email: 'writer@example.com', keys: 1 }]);
		expect(await action('delete', 2, { confirmation: 'writer@example.com' })).toBeUndefined();
		expect(listUsers(db)).toHaveLength(1);
	});

	it('deletes another user, but not the own account', async () => {
		expect(await action('delete', 1)).toMatchObject({
			status: 400,
			data: { error: 'You cannot delete your own account.' }
		});
		await action('delete', 2);
		expect(listUsers(db).map((user) => user.email)).toEqual(['admin@example.com']);
		expect(await action('delete', 2)).toMatchObject(GONE);
	});
});
