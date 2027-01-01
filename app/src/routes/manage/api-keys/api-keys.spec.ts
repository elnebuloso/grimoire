import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '#lib/server/db/schema.js';
import { createApiKey, listApiKeys } from '#lib/server/api-keys.js';
import * as page from './+page.server';

let db: DatabaseSync;

vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
vi.mock('$app/env/private', () => ({ TZ: 'UTC' }));

beforeEach(() => {
	db = openDatabase(':memory:');
	db.exec(`INSERT INTO users (id, email, password_hash) VALUES
		(1, 'admin@example.com', 'hash'), (2, 'writer@example.com', 'hash')`);
	createApiKey(db, 'laptop', 'all', null, 2);
	createApiKey(db, 'ci', 'all', null, 1);
});

describe('all API keys', () => {
	it('lists every key with its owner, never the key', () => {
		expect(
			page.load({ url: new URL('https://grimoire.example/manage/api-keys') } as never)
		).toMatchObject({
			keys: {
				rows: [
					{ name: 'ci', owner: 'admin@example.com', lastUsedAt: null },
					{ name: 'laptop', owner: 'writer@example.com', lastUsedAt: null }
				],
				total: 2
			}
		});
		// Found by the owner as well as by the name.
		expect(
			page.load({
				url: new URL('https://grimoire.example/manage/api-keys?search=writer')
			} as never)
		).toMatchObject({ keys: { rows: [{ name: 'laptop' }], total: 1 }, filtered: true });
	});

	it('lists the keys of one owner, whose address may be part of another, with any status', () => {
		db.exec("INSERT INTO users (id, email) VALUES (3, 'ghostwriter@example.com')");
		createApiKey(db, 'ghost', 'all', null, 3);
		const names = (query: string) =>
			(
				page.load({
					url: new URL(`https://grimoire.example/manage/api-keys?${query}`)
				} as never) as { keys: { rows: { name: string }[] } }
			).keys.rows.map((key) => key.name);
		expect(names('search=writer@example.com')).toEqual(['ghost', 'laptop']);
		expect(names('owner=writer@example.com')).toEqual(['laptop']);
		expect(names('owner=writer')).toEqual([]);
		expect(names('owner=writer@example.com&search=ci')).toEqual([]);

		createApiKey(db, 'old', 'all', '2020-01-31', 2);
		createApiKey(db, 'old-ci', 'all', '2020-01-31', 1);
		expect(names('status=expired')).toEqual(['old', 'old-ci']);
		expect(names('owner=writer@example.com&status=expired')).toEqual(['old']);
	});

	it('tells an expired key', () => {
		createApiKey(db, 'old', 'all', '2020-01-31', 2);
		expect(
			page.load({
				url: new URL('https://grimoire.example/manage/api-keys?search=writer@example.com')
			} as never)
		).toMatchObject({
			keys: {
				rows: [
					{ name: 'laptop', validUntil: null, expired: false },
					{ name: 'old', validUntil: '2020-01-31', expired: true }
				],
				total: 2
			}
		});
	});

	it("revokes another user's key, and leaves the others alone when it is already gone", async () => {
		const laptop = listApiKeys(db).find((key) => key.name === 'laptop')!;
		const revoke = () =>
			page.actions.revoke({
				request: new Request('https://grimoire.example/manage/api-keys', {
					method: 'POST',
					body: new URLSearchParams({ id: String(laptop.id) })
				})
			} as never);
		await revoke();
		expect(listApiKeys(db).map((key) => key.name)).toEqual(['ci']);
		await revoke();
		expect(listApiKeys(db).map((key) => key.name)).toEqual(['ci']);
	});
});
