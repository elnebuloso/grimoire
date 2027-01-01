import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '#lib/server/db/schema.js';
import { recordMissedQuery } from '#lib/server/missed-queries.js';
import { createApiKey } from '#lib/server/api-keys.js';
import * as page from './+page.server';
import { GET } from './list/+server';

let db: DatabaseSync;

const ADMIN = { id: 1, email: 'admin@example.com', roles: ['admin'] };

vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
vi.mock('$app/env/private', () => ({ INSTANCE_TITLE: 'Acme Docs', TZ: 'Europe/Berlin' }));

beforeEach(() => {
	db = openDatabase(':memory:');
});

describe('queries without results page', () => {
	it('lists the recorded queries', () => {
		const load = (search = '') =>
			page.load({
				locals: { user: ADMIN },
				url: new URL(`https://grimoire.example/manage/missed-queries${search}`)
			} as never);
		expect(load()).toMatchObject({ queries: { rows: [], total: 0 }, search: '' });

		recordMissedQuery(
			db,
			{ question: 'vpn', sources: ['platform-docs'], readable: 'all' },
			new Date()
		);
		expect(load()).toMatchObject({
			queries: {
				rows: [{ question: 'vpn', count: 1, outcomes: [{ sources: [{ name: 'platform-docs' }] }] }]
			}
		});
		expect(load('?search=kubernetes')).toMatchObject({
			queries: { total: 0 },
			search: 'kubernetes'
		});
	});

	it('searches and sorts every recorded question, not only the latest ones', () => {
		const start = new Date('2026-10-30T12:00:00.000Z');
		const minutesLater = (minutes: number) => new Date(start.getTime() + minutes * 60_000);
		for (let ask = 0; ask < 3; ask++) {
			recordMissedQuery(db, { question: 'vpn on linux', sources: null, readable: 'all' }, start);
		}
		for (let question = 0; question < 250; question++) {
			recordMissedQuery(
				db,
				{ question: `question ${question}`, sources: null, readable: 'all' },
				minutesLater(question + 1)
			);
		}
		const load = (search: string) =>
			page.load({
				locals: { user: ADMIN },
				url: new URL(`https://grimoire.example/manage/missed-queries${search}`)
			} as never);

		expect(load('')).toMatchObject({ queries: { total: 251 } });
		expect(load('?search=vpn')).toMatchObject({
			queries: { rows: [{ question: 'vpn on linux', count: 3 }] }
		});
		const byCount = load('?sort=-count') as { queries: { rows: { question: string }[] } };
		expect(byCount.queries.rows[0].question).toBe('vpn on linux');
	});
	it('names the sources as people know them, a gone one by its slug, and removes an entry', async () => {
		db.exec(`INSERT INTO sources (slug, name, git_url, branch, path)
			VALUES ('platform-docs', 'Platform docs', 'https://git.example/x.git', 'main', '')`);
		recordMissedQuery(
			db,
			{
				question: 'vpn',
				sources: null,
				readable: ['gone'],
				otherSources: ['platform-docs', 'gone'],
				outsideSources: ['platform-docs']
			},
			new Date()
		);
		const load = () =>
			page.load({
				url: new URL('https://grimoire.example/manage/missed-queries')
			} as never) as { queries: { rows: { id: number }[] } };
		const [row] = load().queries.rows;
		expect(row).toMatchObject({
			outcomes: [
				{
					readable: ['gone'],
					otherSources: [
						{ id: 1, name: 'Platform docs' },
						{ id: undefined, name: 'gone' }
					],
					outsideSources: [{ id: 1, name: 'Platform docs' }]
				}
			]
		});

		await post('remove', { id: String(row.id) });
		expect(load().queries.rows).toEqual([]);
		// Removed in another window meanwhile.
		await post('remove', { id: String(row.id) });
		expect(load().queries.rows).toEqual([]);
	});
});

const NOW = new Date('2026-10-30T12:00:00.000Z');
const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

function post(action: 'remove' | 'removeListed', fields: Record<string, string>) {
	return page.actions[action]({
		request: new Request('https://grimoire.example/manage/missed-queries', {
			method: 'POST',
			body: new URLSearchParams(fields)
		})
	} as never);
}

function load(query = '') {
	return page.load({
		url: new URL(`https://grimoire.example/manage/missed-queries${query}`)
	} as never) as {
		queries: { rows: { question: string; startSearchesMore: boolean }[]; total: number };
		words: { word: string; count: number }[] | null;
		withOthers: number;
		upTo: string;
	};
}

const found = (search: string) =>
	load(`?${new URLSearchParams({ search })}`).queries.rows.map((query) => query.question);

async function list(query = '') {
	const response = await GET({
		url: new URL(`https://grimoire.example/manage/missed-queries/list${query}`)
	} as never);
	return response.text();
}

/** A question of a limited key, with everything a row can show. */
function askWithLimitedKey() {
	db.exec(`INSERT INTO sources (slug, name, git_url, branch, path)
		VALUES ('billing-docs', 'Invoices', 'https://git.example/b.git', 'main', ''),
			('platform-docs', 'Handbook', 'https://git.example/p.git', 'main', '');
		INSERT INTO users (id, email) VALUES (7, 'ann@example.com')`);
	const { id } = createApiKey(db, 'laptop', 'all', null, 7) as { id: number };
	recordMissedQuery(
		db,
		{
			question: 'refund  window\nin days',
			sources: null,
			readable: ['billing-docs'],
			unknownWords: ['refund'],
			outsideSources: ['platform-docs'],
			keyId: id
		},
		NOW
	);
}

describe('search in the queries without results', () => {
	it('finds what a row shows: words, sources by name and slug, key and owner', () => {
		askWithLimitedKey();
		recordMissedQuery(db, { question: 'vpn', sources: null, readable: 'all' }, NOW);

		for (const search of [
			'WINDOW',
			'refund',
			'invoices',
			'billing-docs',
			'Handbook',
			'platform-docs',
			'laptop',
			'ann@example.com',
			'answered in part',
			'Handbook laptop window'
		]) {
			expect([search, found(search)]).toEqual([search, ['refund  window\nin days']]);
		}
		// A key that reads all sources shows no source, and no word spans two parts of a row.
		expect(found('all')).toEqual([]);
		expect(found('laptopann')).toEqual([]);
		expect(found('nothing found')).toEqual(['vpn']);

		db.exec('DELETE FROM api_keys');
		expect(found('revoked')).toEqual(['refund  window\nin days']);
	});
});

describe('list of questions to copy', () => {
	// Another day in the time zone of the instance than in UTC.
	beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-10-30T23:30:00.000Z') }));
	afterEach(() => void vi.useRealTimers());

	it('names the questions, what was missing and where it is, never the key or its owner', async () => {
		askWithLimitedKey();
		for (const minutes of [1, 2]) {
			recordMissedQuery(db, { question: 'vpn', sources: null, readable: 'all' }, later(minutes));
		}

		const text = await list();
		expect(text.split('\n')).toEqual([
			'Questions the documentation in Acme Docs did not answer, or only in part, in the 30 days up to Oct 31, 2026 (2)',
			'- vpn (asked 2 times): nothing found for: vpn',
			'- refund window in days (asked once): answered in part, without: refund; searched only: Invoices; found where the agent may not read: Handbook'
		]);
		expect(text).not.toMatch(/laptop|ann@|example\.com|platform-docs/);
		// Found by its key, the text still does not name it.
		const byKey = await list('?search=laptop');
		expect(byKey).toContain('refund window');
		expect(byKey).not.toContain('laptop');
		expect(byKey.split('\n')[0]).toMatch(/\(1 of 2, filtered by a key or its owner\)$/);
		expect((await list('?search=refund+laptop')).split('\n')[0]).toMatch(
			/filtered by a key or its owner\)$/
		);
	});

	it('says in the heading what it was filtered by, and out of how many', async () => {
		askWithLimitedKey();
		recordMissedQuery(db, { question: 'vpn', sources: null, readable: 'all' }, NOW);

		const heading = async (query: string) => (await list(query)).split('\n')[0];
		expect(await heading('?search=refund&outcome=partly')).toMatch(
			/\(1 of 2, filtered by "refund", Outcome: Answered in part\)$/
		);
		expect(await heading('?outcome=nothing')).toMatch(
			/\(1 of 2, filtered by Outcome: Nothing found\)$/
		);
		expect(await heading('?missing=refund')).toMatch(
			/\(1 of 2, filtered by Missing word: refund\)$/
		);
	});

	it('says where only similar words were found', async () => {
		const question = 'terraform helm';
		const unknownWords = ['terraform', 'helm'];
		recordMissedQuery(db, { question, sources: null, readable: 'all', unknownWords }, NOW);
		expect((await list('?outcome=similar')).split('\n')[1]).toBe(
			'- terraform helm (asked once): only similar words found, instead of: terraform, helm'
		);
	});

	it('gives each outcome of a question a line of its own, with what was searched', async () => {
		askWithLimitedKey();
		recordMissedQuery(
			db,
			{ question: 'refund window in days', sources: null, readable: 'all' },
			later(1)
		);
		recordMissedQuery(
			db,
			{
				question: 'refund window in days',
				sources: ['billing-docs'],
				readable: 'all',
				unknownWords: ['refund']
			},
			later(2)
		);

		expect((await list('?search=days')).split('\n').slice(1, 4)).toEqual([
			'- refund window in days (asked 2 times):',
			'  - answered in part, without: refund; searched only: Invoices',
			'  - nothing found for: refund, window, days'
		]);
	});

	it('names the sources nobody searched, a gone one by its slug', async () => {
		askWithLimitedKey();
		recordMissedQuery(
			db,
			{
				question: 'invoice',
				sources: ['platform-docs'],
				readable: 'all',
				otherSources: ['billing-docs', 'gone']
			},
			later(1)
		);
		expect((await list('?search=invoice')).split('\n')[1]).toBe(
			'- invoice (asked once): nothing found for: invoice; searched only: Handbook; found where the agent did not search: Invoices, gone'
		);
	});

	it('holds what is listed for an outcome', async () => {
		askWithLimitedKey();
		recordMissedQuery(db, { question: 'vpn', sources: null, readable: 'all' }, NOW);

		expect((await list('?outcome=nothing')).split('\n').slice(1)).toEqual([
			'- vpn (asked once): nothing found for: vpn'
		]);
		expect(await list('?outcome=partly')).not.toContain('vpn');
	});

	it('holds what is listed, on all pages and in its order', async () => {
		for (let ask = 0; ask < 30; ask++) {
			recordMissedQuery(db, { question: `vpn ${ask}`, sources: null, readable: 'all' }, later(ask));
		}
		recordMissedQuery(db, { question: 'sso', sources: null, readable: 'all' }, later(40));

		const lines = (await list('?search=vpn&sort=question&page=2')).split('\n');
		expect(lines).toHaveLength(31);
		expect(lines[1]).toBe('- vpn 0 (asked once): nothing found for: vpn, 0');
		expect(lines[30]).toBe('- vpn 29 (asked once): nothing found for: vpn, 29');
	});
});

describe('removing the entries listed', () => {
	beforeEach(() => {
		for (let ask = 0; ask < 30; ask++) {
			recordMissedQuery(db, { question: `vpn ${ask}`, sources: null, readable: 'all' }, later(ask));
		}
		recordMissedQuery(db, { question: 'sso', sources: null, readable: 'all' }, later(30));
	});

	it('removes those that match, on all pages, and keeps what was asked since', async () => {
		const { upTo } = load('?search=vpn');
		recordMissedQuery(db, { question: 'vpn new', sources: null, readable: 'all' }, later(31));
		recordMissedQuery(db, { question: 'vpn 3', sources: null, readable: 'all' }, later(32));

		// Another outcome of a question listed, which goes with it.
		recordMissedQuery(
			db,
			{ question: 'VPN 4?', sources: null, readable: [], unknownWords: ['vpn'] },
			later(4)
		);

		expect(await post('removeListed', { search: ' vpn ', upTo })).toEqual({ removed: 29 });
		expect(load().queries.rows).toMatchObject([
			{ question: 'vpn 3', count: 2 },
			{ question: 'vpn new' },
			{ question: 'sso' }
		]);
	});

	it('keeps a new entry that got the ID of one removed since', async () => {
		const { upTo } = load('?search=vpn');
		db.exec('DELETE FROM missed_queries WHERE id = (SELECT max(id) FROM missed_queries)');
		recordMissedQuery(db, { question: 'vpn new', sources: null, readable: 'all' }, later(31));

		await post('removeListed', { search: 'vpn', upTo });
		expect(load().queries.rows).toMatchObject([{ question: 'vpn new' }]);
	});

	it('removes those of an outcome, alone or with a search', async () => {
		for (const question of ['vpn partly', 'sso partly'])
			recordMissedQuery(
				db,
				{ question, sources: null, readable: 'all', unknownWords: ['partly'] },
				later(40)
			);
		const { upTo } = load();
		expect(load('?outcome=partly').queries.total).toBe(2);

		expect(await post('removeListed', { search: 'vpn', outcome: 'partly', upTo })).toEqual({
			removed: 1
		});
		expect(await post('removeListed', { outcome: 'nothing', upTo })).toEqual({ removed: 31 });
		expect(load().queries.rows).toMatchObject([{ question: 'sso partly' }]);
		// One the list does not know fits no entry.
		expect(await post('removeListed', { outcome: 'gone', upTo })).toEqual({ removed: 0 });
	});

	it('removes those that miss a word, not those that only hold it', async () => {
		const unknownWords = ['login'];
		recordMissedQuery(
			db,
			{ question: 'sso login', sources: null, readable: 'all', unknownWords },
			later(40)
		);
		const { upTo, queries } = load('?missing=login');
		expect(queries.total).toBe(1);
		expect(load('?search=sso').queries.total).toBe(2);

		expect(await post('removeListed', { missing: 'login', upTo })).toEqual({ removed: 1 });
		expect(load('?search=sso').queries.rows).toMatchObject([{ question: 'sso' }]);
		// The one that found nothing misses each of its words.
		expect(load('?missing=sso').queries.total).toBe(1);
	});

	it('removes nothing without a search, an outcome or the time of the list', async () => {
		const { upTo } = load();
		await expect(post('removeListed', { search: '  ', outcome: '', upTo })).rejects.toMatchObject({
			status: 400
		});
		expect(await post('removeListed', { search: 'vpn' })).toEqual({ removed: 0 });
		expect(load().queries.total).toBe(31);
	});
});

describe('a question with several outcomes', () => {
	it('stands under each of them, and its missing words under the filter in use', () => {
		const ask = (question: string, readable: 'all' | string[], unknownWords: string[] | null) =>
			recordMissedQuery(db, { question, sources: null, readable, unknownWords }, NOW);
		ask('vpn linux', 'all', ['linux']);
		ask('vpn linux', ['wiki'], null);
		ask('vpn mac', 'all', ['mac']);

		ask('mac on linux', 'all', ['linux', 'mac']);
		ask('mac', 'all', ['mac']);
		expect(load('?outcome=partly').queries.total).toBe(2);
		expect(load('?outcome=similar').queries.total).toBe(2);
		expect(load('?outcome=nothing').queries.rows).toMatchObject([
			{ question: 'vpn linux', count: 2 }
		]);
		const words = [
			{ word: 'mac', count: 3 },
			{ word: 'linux', count: 2 }
		];
		expect(load().words).toEqual(words);
		expect(load('?search=vpn').words).toEqual([]);
		// The one chosen leaves the others to go on with.
		expect(load('?missing=linux').words).toEqual(words);
		// As many as choosing the word lists.
		expect(load('?missing=mac').queries.total).toBe(3);
		expect(load('?missing=linux').queries.total).toBe(2);

		// How many go with an outcome nobody asked for when those listed are removed.
		expect(load('?outcome=partly').withOthers).toBe(1);
		expect(load('?outcome=similar').withOthers).toBe(0);
		expect(load('?missing=vpn').withOthers).toBe(1);
		expect(load('?search=linux').withOthers).toBe(0);
	});

	it('says that Start searches more only where a source with pages was left out', () => {
		askWithLimitedKey();
		db.exec(`INSERT INTO pages (source_id, file, title, content) VALUES (1, 'a.md', 'T', '')`);
		const searchesMore = () => load('?search=refund').queries.rows[0].startSearchesMore;
		expect(searchesMore()).toBe(false);
		db.exec(`INSERT INTO pages (source_id, file, title, content) VALUES (2, 'a.md', 'T', '')`);
		expect(searchesMore()).toBe(true);

		recordMissedQuery(db, { question: 'vpn', sources: null, readable: 'all' }, NOW);
		expect(load('?search=vpn').queries.rows[0].startSearchesMore).toBe(false);
	});

	it('has no line of missing words without a question, and an empty one where none is missing twice', () => {
		expect(load().words).toBeNull();
		recordMissedQuery(db, { question: 'vpn', sources: null, readable: 'all' }, NOW);
		expect(load().words).toEqual([]);
	});
});
