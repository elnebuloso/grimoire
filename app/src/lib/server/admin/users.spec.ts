import { describe, it, expect, beforeEach } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '../db/schema';
import { deleteUser, listUsers, setAdmin } from './users';

let db: DatabaseSync;

const ADMIN = 1;
const WRITER = 2;

function count(sql: string): number {
	return (db.prepare(sql).get() as { n: number }).n;
}

beforeEach(() => {
	db = openDatabase(':memory:');
	db.exec(`
		INSERT INTO users (id, email, password_hash) VALUES
			(1, 'admin@example.com', 'hash'), (2, 'writer@example.com', 'hash');
		INSERT INTO user_roles VALUES (1, 'admin');
		INSERT INTO sources (slug, name, git_url, branch, path)
			VALUES ('release-drafts', 'Drafts', 'https://git.example.com/r.git', 'main', 'docs');
		INSERT INTO api_keys (name, key_hash, all_sources, owner_id) VALUES ('laptop', 'hash', 1, 2);
		INSERT INTO api_key_requests VALUES (1, '2026-11-03', 5);
		INSERT INTO sessions VALUES ('session-hash', 2, '2026-11-04T00:00:00.000Z', '2026-11-04T00:00:00.000Z');
	`);
});

describe('listUsers', () => {
	it('lists every user with their roles, how they log in and how many keys they own', () => {
		db.exec(`UPDATE users SET password_hash = NULL WHERE id = 2;
			INSERT INTO user_identities VALUES (2, 'https://gitlab.example.com', '42');`);

		expect(listUsers(db)).toEqual([
			{
				id: 1,
				email: 'admin@example.com',
				roles: ['admin'],
				hasPassword: true,
				issuers: [],
				keys: 0,
				passwordLinkUntil: null
			},
			{
				id: 2,
				email: 'writer@example.com',
				roles: [],
				hasPassword: false,
				issuers: ['https://gitlab.example.com'],
				keys: 1,
				passwordLinkUntil: null
			}
		]);
	});

	it('tells until when a password link works, never the link', () => {
		const until = (now: string) =>
			listUsers(db, new Date(now)).map((user) => user.passwordLinkUntil);
		db.exec(`INSERT INTO password_resets VALUES ('reset-hash', 2, '2026-11-04T09:00:00.000Z')`);

		expect(until('2026-11-04T08:59:59.999Z')).toEqual([null, '2026-11-04T09:00:00.000Z']);
		expect(until('2026-11-04T09:00:00.000Z')).toEqual([null, null]);
		expect(JSON.stringify(listUsers(db, new Date(0)))).not.toContain('reset-hash');
	});
});

describe('setAdmin', () => {
	it('makes a user an admin and takes the role away again', () => {
		expect(setAdmin(db, WRITER, true)).toBeUndefined();
		expect(listUsers(db)[1].roles).toEqual(['admin']);
		expect(setAdmin(db, WRITER, true)).toBeUndefined();

		expect(setAdmin(db, ADMIN, false)).toBeUndefined();
		expect(listUsers(db).map((user) => user.roles)).toEqual([[], ['admin']]);
	});

	it('never takes the role from the last admin', () => {
		expect(setAdmin(db, ADMIN, false)).toEqual({ error: 'last-admin' });
		expect(listUsers(db)[0].roles).toEqual(['admin']);
		expect(setAdmin(db, 99, true)).toEqual({ error: 'unknown-user' });
	});
});

describe('deleteUser', () => {
	it('removes keys, their counts and sessions, and leaves the sources', () => {
		expect(deleteUser(db, WRITER, ADMIN, 'writer@example.com')).toBeUndefined();

		expect(listUsers(db).map((user) => user.email)).toEqual(['admin@example.com']);
		expect(count('SELECT count(*) AS n FROM sources')).toBe(1);
		expect(count('SELECT count(*) AS n FROM api_keys')).toBe(0);
		expect(count('SELECT count(*) AS n FROM api_key_requests')).toBe(0);
		expect(count('SELECT count(*) AS n FROM sessions')).toBe(0);
	});

	it('asks for the address of a user with keys, and of nobody else', () => {
		const unconfirmed = { error: 'unconfirmed', email: 'writer@example.com' };
		expect(deleteUser(db, WRITER, ADMIN)).toEqual(unconfirmed);
		expect(deleteUser(db, WRITER, ADMIN, 'admin@example.com')).toEqual(unconfirmed);
		expect(listUsers(db)).toHaveLength(2);
		expect(count('SELECT count(*) AS n FROM api_keys')).toBe(1);

		db.exec('DELETE FROM api_keys');
		expect(deleteUser(db, WRITER, ADMIN)).toBeUndefined();
		expect(listUsers(db)).toHaveLength(1);
	});

	it('takes the address in any case and with spaces around it', () => {
		expect(deleteUser(db, WRITER, ADMIN, ' Writer@Example.com ')).toBeUndefined();
		expect(listUsers(db)).toHaveLength(1);
	});

	it('refuses to delete the own account, and the last admin', () => {
		expect(deleteUser(db, ADMIN, ADMIN)).toEqual({ error: 'self' });
		// Only reachable when the deleting account lost the role meanwhile.
		expect(deleteUser(db, ADMIN, WRITER)).toEqual({ error: 'last-admin' });
		expect(deleteUser(db, 99, ADMIN)).toEqual({ error: 'unknown-user' });
		expect(listUsers(db)).toHaveLength(2);
	});
});
