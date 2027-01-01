import { describe, it, expect, beforeEach } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '../db/schema';
import {
	acceptInvitation,
	acceptInvitationWithIdentity,
	invitedEmail,
	inviteUser,
	listInvitations,
	resendInvitation,
	revokeInvitation,
	vouchedInvitations,
	type InvitationLink
} from './invitations';

let db: DatabaseSync;

const NOW = new Date('2026-11-03T09:00:00.000Z');
const PASSWORD = 'correct horse battery';
const ADMIN = 1;

function invite(email = 'Writer@Example.com', now = NOW, role: 'admin' | null = null) {
	const result: InvitationLink | { error: string } = inviteUser(db, email, ADMIN, now, role);
	if ('error' in result) throw new Error(result.error);
	return result;
}

function users() {
	return db
		.prepare(
			`SELECT email, (SELECT count(*) FROM user_roles WHERE user_id = users.id) AS roles
			FROM users ORDER BY id`
		)
		.all()
		.map((row) => ({ ...row }));
}

beforeEach(() => {
	db = openDatabase(':memory:');
	db.exec(`INSERT INTO users (id, email, password_hash) VALUES (1, 'admin@example.com', 'hash');
		INSERT INTO user_roles VALUES (1, 'admin');`);
});

describe('inviteUser', () => {
	it('invites the address in lower case and lists it with the time it was sent', () => {
		const { to, token } = invite();
		expect(to).toBe('writer@example.com');
		expect(token).toMatch(/^[\w-]{43}$/);
		expect(listInvitations(db)).toEqual([
			{
				id: 1,
				email: 'writer@example.com',
				role: null,
				roleLapsed: false,
				invitedBy: 'admin@example.com',
				sentAt: '2026-11-03T09:00:00.000Z',
				expiresAt: '2026-11-10T09:00:00.000Z'
			}
		]);
	});

	it('stores only a hash of the token', () => {
		const { token } = invite();
		expect(JSON.stringify(db.prepare('SELECT * FROM invitations').all())).not.toContain(token);
	});

	it('refuses an address that is none, has an account or has an invitation waiting', () => {
		invite('writer@example.com');
		expect(inviteUser(db, 'writer', ADMIN, NOW)).toEqual({ error: 'email-invalid' });
		expect(inviteUser(db, 'Admin@example.com', ADMIN, NOW)).toEqual({ error: 'account-exists' });
		expect(inviteUser(db, 'writer@example.com ', ADMIN, NOW)).toEqual({
			error: 'invitation-exists'
		});
		expect(listInvitations(db)).toHaveLength(1);
	});

	it('replaces an expired invitation, without its role, its link or who sent it', async () => {
		db.exec(`INSERT INTO users (id, email) VALUES (2, 'ops@example.com');
			INSERT INTO user_roles VALUES (2, 'admin')`);
		const old = invite('writer@example.com', NOW, 'admin');
		const lastMoment = new Date(NOW.getTime() + 7 * 86_400_000 - 1);
		expect(inviteUser(db, 'writer@example.com', 2, lastMoment)).toEqual({
			error: 'invitation-exists'
		});

		const expired = new Date(NOW.getTime() + 7 * 86_400_000);
		const fresh = inviteUser(db, 'Writer@example.com', 2, expired) as InvitationLink;
		expect(listInvitations(db)).toMatchObject([{ email: 'writer@example.com', role: null }]);
		expect(db.prepare('SELECT invited_by FROM invitations').get()).toEqual({ invited_by: 2 });
		expect(invitedEmail(db, old.token, NOW)).toBeUndefined();
		await acceptInvitation(db, fresh.token, PASSWORD, expired);
		expect(users().at(-1)).toEqual({ email: 'writer@example.com', roles: 0 });
	});
});

describe('acceptInvitation', () => {
	it('creates the invited account without roles and uses up the link', async () => {
		const { token } = invite();
		expect(invitedEmail(db, token, NOW)).toBe('writer@example.com');

		expect(await acceptInvitation(db, token, PASSWORD, NOW)).toEqual({ userId: 2 });
		expect(users()).toEqual([
			{ email: 'admin@example.com', roles: 1 },
			{ email: 'writer@example.com', roles: 0 }
		]);
		expect(listInvitations(db)).toEqual([]);
		expect(await acceptInvitation(db, token, PASSWORD, NOW)).toEqual({
			error: 'invite-link-invalid'
		});
	});

	it('refuses a password that is too short and keeps the link', async () => {
		const { token } = invite();
		expect(await acceptInvitation(db, token, 'short', NOW)).toEqual({
			error: 'password-too-short'
		});
		expect(invitedEmail(db, token, NOW)).toBe('writer@example.com');
	});

	it('refuses a link after 7 days, a replaced link and a withdrawn one', async () => {
		const expired = invite('old@example.com');
		const later = new Date(NOW.getTime() + 7 * 86_400_000);
		expect(await acceptInvitation(db, expired.token, PASSWORD, later)).toEqual({
			error: 'invite-link-invalid'
		});

		const first = invite();
		const second = resendInvitation(db, listInvitations(db)[0].id, ADMIN, NOW)!;
		expect(await acceptInvitation(db, first.token, PASSWORD, NOW)).toEqual({
			error: 'invite-link-invalid'
		});

		revokeInvitation(db, listInvitations(db)[0].id);
		expect(await acceptInvitation(db, second.token, PASSWORD, NOW)).toEqual({
			error: 'invite-link-invalid'
		});
		expect(users()).toHaveLength(1);
	});

	it('creates one account when the same link is submitted twice at once', async () => {
		const { token } = invite();
		const results = await Promise.all([
			acceptInvitation(db, token, PASSWORD, NOW),
			acceptInvitation(db, token, PASSWORD, NOW)
		]);
		expect(results).toContainEqual({ userId: 2 });
		expect(results).toContainEqual({ error: 'invite-link-invalid' });
		expect(users()).toHaveLength(2);
	});
});

describe('acceptInvitationWithIdentity', () => {
	const gitlab = { issuer: 'https://gitlab.example.com', subject: 'gitlab-4711' };
	const identities = () =>
		db
			.prepare(
				`SELECT users.email, user_identities.subject FROM user_identities
				JOIN users ON users.id = user_identities.user_id`
			)
			.all()
			.map((row) => ({ ...row }));

	it('creates the invited address, linked to the identity, without roles or password', () => {
		const { token } = invite('Writer@Example.com');

		expect(acceptInvitationWithIdentity(db, token, gitlab, NOW)).toHaveProperty('userId');
		expect(identities()).toEqual([{ email: 'writer@example.com', subject: 'gitlab-4711' }]);
		expect(
			db.prepare("SELECT password_hash FROM users WHERE email = 'writer@example.com'").get()
		).toEqual({ password_hash: null });
		expect(users()).toEqual([
			{ email: 'admin@example.com', roles: 1 },
			{ email: 'writer@example.com', roles: 0 }
		]);
	});

	it('takes a link once', () => {
		const { token } = invite();
		acceptInvitationWithIdentity(db, token, gitlab, NOW);

		expect(
			acceptInvitationWithIdentity(db, token, { ...gitlab, subject: 'gitlab-other' }, NOW)
		).toEqual({ error: 'invite-link-invalid' });
	});

	it('refuses an identity linked to another account and keeps the link usable', () => {
		const first = invite('first@example.com');
		acceptInvitationWithIdentity(db, first.token, gitlab, NOW);
		const second = invite('second@example.com');

		expect(acceptInvitationWithIdentity(db, second.token, gitlab, NOW)).toEqual({
			error: 'oidc-identity-taken'
		});
		expect(invitedEmail(db, second.token, NOW)).toBe('second@example.com');
	});

	it('refuses a link that expired while the provider was asked', () => {
		const { token } = invite('writer@example.com', NOW);
		const afterSevenDays = new Date(NOW.getTime() + 7 * 86_400_000 + 1);

		expect(acceptInvitationWithIdentity(db, token, gitlab, afterSevenDays)).toEqual({
			error: 'invite-link-invalid'
		});
		expect(identities()).toEqual([]);
	});
});

describe('resendInvitation', () => {
	it('replaces the link and the time it was sent', () => {
		invite();
		const [{ id }] = listInvitations(db);
		const later = new Date(NOW.getTime() + 86_400_000);
		const resent = resendInvitation(db, id, ADMIN, later)!;

		expect(resent.to).toBe('writer@example.com');
		expect(invitedEmail(db, resent.token, later)).toBe('writer@example.com');
		expect(listInvitations(db)[0]).toMatchObject({
			sentAt: '2026-11-04T09:00:00.000Z',
			expiresAt: '2026-11-11T09:00:00.000Z'
		});
		expect(resendInvitation(db, 99, ADMIN, later)).toBeUndefined();
	});
});

describe('an invitation with the role admin', () => {
	const gitlab = { issuer: 'https://gitlab.example.com', subject: 'gitlab-4711' };
	const ways: [string, (token: string) => unknown][] = [
		['a password', (token) => acceptInvitation(db, token, PASSWORD, NOW)],
		['an identity provider', (token) => acceptInvitationWithIdentity(db, token, gitlab, NOW)]
	];
	const newcomer = () => users().find((user) => user.email === 'new@example.com');

	it.each(ways)('grants the role on acceptance by %s', async (_, accept) => {
		await accept(invite('new@example.com', NOW, 'admin').token);
		expect(newcomer()).toMatchObject({ roles: 1 });
	});

	it.each(ways)('grants none by %s once whoever invited lost the role', async (_, accept) => {
		const { token } = invite('new@example.com', NOW, 'admin');
		db.exec('DELETE FROM user_roles');
		expect(listInvitations(db)).toMatchObject([
			{ role: 'admin', roleLapsed: true, invitedBy: 'admin@example.com' }
		]);
		await accept(token);
		expect(newcomer()).toMatchObject({ roles: 0 });
	});

	it('grants none once the account of whoever invited is deleted', async () => {
		const { token } = invite('new@example.com', NOW, 'admin');
		db.exec('DELETE FROM users WHERE id = 1');
		expect(listInvitations(db)).toMatchObject([{ roleLapsed: true, invitedBy: null }]);
		await acceptInvitation(db, token, PASSWORD, NOW);
		expect(newcomer()).toMatchObject({ roles: 0 });
	});

	it('counts for who sent it while it is open and they are an admin', () => {
		invite('new@example.com', NOW, 'admin');
		invite('boss@example.com', NOW, 'admin');
		invite('writer@example.com');
		invite('late@example.com', new Date(NOW.getTime() - 7 * 86_400_000), 'admin');
		expect([...vouchedInvitations(db, NOW)]).toEqual([[ADMIN, 2]]);
		db.exec('DELETE FROM user_roles');
		expect([...vouchedInvitations(db, NOW)]).toEqual([]);
	});

	it('is vouched for by the admin who sends it again', async () => {
		invite('new@example.com', NOW, 'admin');
		db.exec(`INSERT INTO users (id, email, password_hash) VALUES (2, 'ops@example.com', 'hash');
			INSERT INTO user_roles VALUES (2, 'admin');
			DELETE FROM user_roles WHERE user_id = 1`);
		const { token } = resendInvitation(db, listInvitations(db)[0].id, 2, NOW)!;
		expect(listInvitations(db)).toMatchObject([
			{ roleLapsed: false, invitedBy: 'ops@example.com' }
		]);
		await acceptInvitation(db, token, PASSWORD, NOW);
		expect(newcomer()).toMatchObject({ roles: 1 });
	});
});
