import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '#lib/server/db/schema.js';
import { createApiKey, listApiKeys, revokeApiKey, scopeForKey } from '#lib/server/api-keys.js';
import * as page from './+page.server';

let db: DatabaseSync;

vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
vi.mock('$app/env/private', () => ({ TZ: 'UTC', BASE_URL: '', INSTANCE_NAME: 'Acme Docs' }));

const WRITER = { id: 1, email: 'writer@example.com', roles: [] };
const OTHER = { id: 2, email: 'ops@example.com', roles: [] };
const PAGE_URL = new URL('https://grimoire.example/account/api-keys');
const CLOCK = { now: new Date('2026-10-30T12:00:00.000Z'), today: '2026-10-30' };

function formRequest(fields: [string, string][]) {
	return new Request('https://grimoire.example/account/api-keys', {
		method: 'POST',
		body: new URLSearchParams(fields)
	});
}

async function create(fields: [string, string][], user = WRITER) {
	return page.actions.create({ request: formRequest(fields), locals: { user } } as never);
}

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(CLOCK.now);
	db = openDatabase(':memory:');
	db.exec(`INSERT INTO users (id, email, password_hash) VALUES
		(1, 'writer@example.com', 'hash'), (2, 'ops@example.com', 'hash')`);
	db.exec(`INSERT INTO sources (slug, name, git_url, branch, path, visibility) VALUES
		('billing-docs', 'Billing docs', 'https://git.example/x.git', 'main', 'docs/', 'internal'),
		('platform-docs', 'Platform docs', 'https://git.example/x.git', 'main', 'docs/', 'internal')`);
});

afterEach(() => {
	vi.useRealTimers();
});

describe('create', () => {
	it('returns the key once, scoped to the selected sources, and lists it without the key', async () => {
		const result = (await create([
			['name', ' ci '],
			['scope', 'selected'],
			['sources', 'platform-docs']
		])) as { created: { name: string; key: string } };

		expect(result.created.name).toBe('ci');
		expect(scopeForKey(db, result.created.key, CLOCK)).toMatchObject({ scope: ['platform-docs'] });
		const data = page.load({
			locals: { user: WRITER },
			url: PAGE_URL
		} as never);
		expect(data).toMatchObject({
			keys: { rows: [{ name: 'ci', sources: ['platform-docs'] }] },
			sources: [
				{ slug: 'billing-docs', name: 'Billing docs', visibility: 'internal' },
				{ slug: 'platform-docs', name: 'Platform docs', visibility: 'internal' }
			],
			origin: 'https://grimoire.example',
			mcpName: 'acme-docs'
		});
		expect(JSON.stringify(data)).not.toContain(result.created.key);
	});

	it('creates a key for all sources', async () => {
		const result = (await create([
			['name', 'agent'],
			['scope', 'all'],
			['sources', 'platform-docs']
		])) as { created: { key: string } };

		expect(scopeForKey(db, result.created.key, CLOCK)).toMatchObject({ scope: 'all' });
	});

	it('creates a key valid until a date, shown as expired once the date has passed', async () => {
		await create([
			['name', 'trial'],
			['scope', 'all'],
			['validUntil', '2026-10-30']
		]);
		expect(page.load({ locals: { user: WRITER }, url: PAGE_URL } as never)).toMatchObject({
			keys: {
				rows: [{ name: 'trial', validUntil: '2026-10-30', expired: false, lastUsedAt: null }]
			},
			today: '2026-10-30'
		});

		vi.setSystemTime(new Date('2026-10-31T00:00:00.000Z'));
		expect(page.load({ locals: { user: WRITER }, url: PAGE_URL } as never)).toMatchObject({
			keys: { rows: [{ expired: true }] }
		});
	});

	it('accepts 29 February of a leap year', async () => {
		await create([
			['name', 'leap'],
			['scope', 'all'],
			['validUntil', '2028-02-29']
		]);

		expect(listApiKeys(db)).toMatchObject([{ name: 'leap', validUntil: '2028-02-29' }]);
	});

	it('accepts a name of 80 characters', async () => {
		await create([
			['name', 'n'.repeat(80)],
			['scope', 'all']
		]);

		expect(listApiKeys(db)).toMatchObject([{ name: 'n'.repeat(80) }]);
	});

	it.each([
		[
			[
				['name', ' '],
				['scope', 'all']
			],
			'Enter a name.'
		],
		[
			[
				['name', 'ci'],
				['scope', 'selected']
			],
			'Choose all sources or at least one.'
		],
		[
			[
				['name', 'ci'],
				['scope', 'selected'],
				['sources', 'gone']
			],
			'A selected source no longer exists or you may no longer read it.'
		],
		[
			[
				['name', 'ci'],
				['scope', 'all'],
				['validUntil', '30.11.2026']
			],
			'Enter the date as YYYY-MM-DD.'
		],
		[
			[
				['name', 'ci'],
				['scope', 'all'],
				['validUntil', '2027-02-31']
			],
			'Enter the date as YYYY-MM-DD.'
		],
		[
			[
				['name', 'ci'],
				['scope', 'all'],
				['validUntil', '2027-02-29']
			],
			'Enter the date as YYYY-MM-DD.'
		],
		[
			[
				['name', 'ci'],
				['scope', 'all'],
				['validUntil', '2026-13-01']
			],
			'Enter the date as YYYY-MM-DD.'
		],
		[
			[
				['name', 'ci'],
				['scope', 'all'],
				['validUntil', '2026-10-29']
			],
			'The date must be today or later.'
		],
		[
			[
				['name', 'n'.repeat(81)],
				['scope', 'all']
			],
			'The name may have at most 80 characters.'
		]
	] as [[string, string][], string][])(
		'rejects %j with "%s" and stores nothing',
		async (fields, error) => {
			expect(await create(fields)).toMatchObject({ status: 400, data: { error } });
			expect(db.prepare('SELECT count(*) AS n FROM api_keys').get()).toEqual({ n: 0 });
		}
	);
});

describe('revoke', () => {
	it('deletes the key, so it is rejected from then on', async () => {
		const { created } = (await create([
			['name', 'ci'],
			['scope', 'all']
		])) as { created: { key: string } };
		const [{ id }] = listApiKeys(db);

		await page.actions.revoke({
			request: formRequest([['id', String(id)]]),
			locals: { user: WRITER }
		} as never);

		expect(scopeForKey(db, created.key, CLOCK)).toBeUndefined();
		expect(listApiKeys(db)).toEqual([]);
	});

	it('leaves the other keys alone when the key is already gone', async () => {
		await create([
			['name', 'ci'],
			['scope', 'all']
		]);

		for (const id of ['99', 'x', '']) {
			await page.actions.revoke({
				request: formRequest([['id', id]]),
				locals: { user: WRITER }
			} as never);
		}

		expect(listApiKeys(db)).toMatchObject([{ name: 'ci' }]);
	});
});

describe('update', () => {
	const GONE = { error: 'This key was revoked in the meantime.', gone: true };

	async function update(fields: [string, string][], user = WRITER) {
		return page.actions.update({ request: formRequest(fields), locals: { user } } as never);
	}

	it('changes name, scope and expiry of a key that keeps working', async () => {
		const { created } = (await create([
			['name', 'ci'],
			['scope', 'all']
		])) as { created: { key: string } };
		const [{ id }] = listApiKeys(db);

		expect(
			await update([
				['id', String(id)],
				['name', ' ci-runner '],
				['scope', 'selected'],
				['sources', 'billing-docs'],
				['validUntil', '2026-12-31']
			])
		).toEqual({ updated: { id, name: 'ci-runner' } });

		expect(scopeForKey(db, created.key, CLOCK)).toMatchObject({ scope: ['billing-docs'] });
		expect(listApiKeys(db)[0]).toMatchObject({ name: 'ci-runner', validUntil: '2026-12-31' });

		await update([
			['id', String(id)],
			['name', 'ci'],
			['scope', 'all'],
			['validUntil', '']
		]);
		expect(listApiKeys(db)[0]).toMatchObject({ sources: 'all', validUntil: null });
	});

	it.each([
		[' ', 'Enter a name.'],
		['n'.repeat(81), 'The name may have at most 80 characters.']
	])('rejects the name %j with "%s" and changes nothing', async (name, error) => {
		await create([
			['name', 'ci'],
			['scope', 'selected'],
			['sources', 'billing-docs']
		]);
		const [{ id }] = listApiKeys(db);

		expect(
			await update([
				['id', String(id)],
				['name', name],
				['scope', 'all']
			])
		).toMatchObject({ status: 400, data: { error, field: 'name', values: { name: name.trim() } } });
		expect(listApiKeys(db)).toMatchObject([{ name: 'ci', sources: ['billing-docs'] }]);
	});

	it('rejects an invalid change for that key and keeps what the form sent', async () => {
		await create([
			['name', 'ci'],
			['scope', 'all']
		]);
		const [{ id }] = listApiKeys(db);

		expect(
			await update([
				['id', String(id)],
				['name', 'renamed'],
				['scope', 'selected']
			])
		).toMatchObject({
			status: 400,
			data: {
				error: 'Choose all sources or at least one.',
				field: 'scope',
				values: { name: 'renamed', allSources: false, sources: [], validUntil: '' }
			}
		});
		expect(
			await update([
				['id', String(id)],
				['name', 'renamed'],
				['scope', 'selected'],
				['sources', 'gone']
			])
		).toMatchObject({
			status: 400,
			data: {
				error: 'A selected source no longer exists or you may no longer read it.',
				field: 'scope',
				gone: true
			}
		});
		expect(listApiKeys(db)[0]).toMatchObject({ name: 'ci', sources: 'all' });
	});

	it('takes no sources only for a key that has none left', async () => {
		const { created } = (await create([
			['name', 'orphan'],
			['scope', 'selected'],
			['sources', 'billing-docs']
		])) as { created: { key: string } };
		createApiKey(db, 'of-another', [], null, OTHER.id);
		const [{ id: foreign }, { id }] = listApiKeys(db);
		const extend = (id: number) =>
			update([
				['id', String(id)],
				['name', 'orphan'],
				['scope', 'selected'],
				['validUntil', '2026-12-31']
			]);
		const refused = { status: 400, data: { error: 'Choose all sources or at least one.' } };

		expect(await extend(id)).toMatchObject(refused);

		db.exec(`DELETE FROM sources WHERE slug = 'billing-docs'`);
		expect(await extend(id)).toEqual({ updated: { id, name: 'orphan' } });
		expect(listApiKeys(db)[1]).toMatchObject({ sources: [], validUntil: '2026-12-31' });
		expect(scopeForKey(db, created.key, CLOCK)).toMatchObject({ scope: [] });

		// Neither a key of someone else nor a new one.
		expect(await extend(foreign)).toMatchObject(refused);
		expect(
			await create([
				['name', 'new'],
				['scope', 'selected']
			])
		).toMatchObject(refused);
		expect(listApiKeys(db)).toMatchObject([{ validUntil: null }, { id }]);
	});

	it('says that a key no longer exists, and changes nothing', async () => {
		await create([
			['name', 'ci'],
			['scope', 'all']
		]);
		const [{ id }] = listApiKeys(db);
		revokeApiKey(db, id);

		// The revoked id, one that is not a number, and none at all.
		for (const idFields of [[['id', String(id)]], [['id', 'x']], []] as [string, string][][]) {
			const answer = await update([
				...idFields,
				['name', 'ci'],
				['scope', 'selected'],
				['sources', 'billing-docs']
			]);
			expect(answer).toMatchObject({ status: 404, data: GONE });
		}
		expect(db.prepare('SELECT count(*) AS n FROM api_key_sources').get()).toEqual({ n: 0 });
	});
});

describe('the list', () => {
	it('has pages of 25, and tells how many keys there are beside those the search finds', () => {
		for (let number = 1; number <= 26; number++) {
			createApiKey(db, `key-${number}`, 'all', null, WRITER.id);
		}
		createApiKey(db, 'key-of-another', 'all', null, OTHER.id);
		const load = (query: string) =>
			page.load({ locals: { user: WRITER }, url: new URL(`${PAGE_URL}?${query}`) } as never);

		expect(load('page=2')).toMatchObject({
			keys: { rows: [{ name: 'key-26' }], total: 26, pageCount: 2 },
			total: 26,
			filtered: false
		});
		expect(load('search=KEY-7')).toMatchObject({
			keys: { rows: [{ name: 'key-7' }], total: 1 },
			total: 26,
			filtered: true
		});
	});

	it('filters by what a key wants looking after for', () => {
		createApiKey(db, 'expired', 'all', '2026-10-29', WRITER.id);
		createApiKey(db, 'last-day', 'all', '2026-10-30', WRITER.id);
		createApiKey(db, 'later', 'all', '2026-11-14', WRITER.id);
		createApiKey(db, 'of-another', 'all', '2026-10-30', OTHER.id);
		const load = (query: string) =>
			page.load({ locals: { user: WRITER }, url: new URL(`${PAGE_URL}?${query}`) } as never);

		expect(load('status=soon')).toMatchObject({
			keys: { rows: [{ name: 'last-day' }], total: 1 },
			total: 3,
			filtered: true
		});
	});
});

describe('a broken database', () => {
	it('is not reported as a deleted source', async () => {
		db.close();

		await expect(
			create([
				['name', 'ci'],
				['scope', 'all']
			])
		).rejects.toThrow();
		await expect(
			page.actions.update({
				request: formRequest([
					['id', '1'],
					['name', 'ci'],
					['scope', 'all']
				]),
				locals: { user: WRITER }
			} as never)
		).rejects.toThrow();
	});
});

describe('keys of other users', () => {
	it('are neither listed, changed nor revoked', async () => {
		await create([
			['name', 'ci'],
			['scope', 'all']
		]);
		const [{ id }] = listApiKeys(db);
		const asOther = { locals: { user: OTHER }, url: PAGE_URL };

		expect(page.load(asOther as never)).toMatchObject({
			keys: { rows: [] },
			total: 0,
			sources: [
				{ slug: 'billing-docs', name: 'Billing docs', visibility: 'internal' },
				{ slug: 'platform-docs', name: 'Platform docs', visibility: 'internal' }
			],
			origin: 'https://grimoire.example',
			mcpName: 'acme-docs'
		});
		const change = (id: number) =>
			page.actions.update({
				request: formRequest([
					['id', String(id)],
					['name', 'taken'],
					['scope', 'selected'],
					['sources', 'billing-docs']
				]),
				...asOther
			} as never);
		const revoke = (id: number) =>
			page.actions.revoke({ request: formRequest([['id', String(id)]]), ...asOther } as never);

		// The same answer as for an ID nobody has: neither tells that the key exists.
		const changed = await change(id);
		expect(changed).toMatchObject({ status: 404 });
		expect(changed).toEqual(await change(id + 1));
		expect(await revoke(id)).toEqual(await revoke(id + 1));
		expect(listApiKeys(db)).toMatchObject([{ id, name: 'ci', sources: 'all' }]);
	});
});
