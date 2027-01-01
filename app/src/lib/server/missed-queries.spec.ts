import { describe, it, expect, beforeEach } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { createApiKey, revokeApiKey } from './api-keys';
import { openDatabase } from './db/schema';
import {
	countMissedQueries,
	frequentWords,
	listMissedQueries,
	recordMissedQuery,
	removeMissedQueries
} from './missed-queries';

let db: DatabaseSync;

const NOW = new Date('2026-10-30T12:00:00.000Z');

function daysLater(days: number) {
	return new Date(NOW.getTime() + days * 86_400_000);
}

function count() {
	return (db.prepare('SELECT count(*) AS n FROM missed_queries').get() as { n: number }).n;
}

beforeEach(() => {
	db = openDatabase(':memory:');
});

describe('missed queries', () => {
	it('lists each question once with how often, when it was last asked and what came of it', () => {
		const ask = (question: string, sources: string[] | null, days: number) =>
			recordMissedQuery(db, { question, sources, readable: 'all' }, daysLater(days));
		ask('release process', null, 0);
		ask('release process', null, 1);
		ask('release process', ['platform-docs'], 0);
		ask('vpn', ['platform-docs'], 2);

		const nothing = {
			result: 'nothing',
			otherSources: null,
			outsideSources: null,
			keys: []
		};
		expect(listMissedQueries(db)).toEqual([
			{
				id: 4,
				question: 'vpn',
				count: 1,
				lastAskedAt: '2026-11-01T12:00:00.000Z',
				outcomes: [
					{ ...nothing, unknownWords: ['vpn'], sources: ['platform-docs'], readable: 'all' }
				]
			},
			{
				id: 2,
				question: 'release process',
				count: 3,
				lastAskedAt: '2026-10-31T12:00:00.000Z',
				// Nothing in all sources: that one of them was asked alone too tells nothing more.
				outcomes: [
					{ ...nothing, unknownWords: ['release', 'process'], sources: null, readable: 'all' }
				]
			}
		]);
	});

	it('lists the words not found of the latest ask of a question, all searched where it found nothing', () => {
		recordMissedQuery(
			db,
			{ question: 'vpn setup', sources: null, readable: 'all', unknownWords: ['vpn'] },
			NOW
		);
		recordMissedQuery(
			db,
			{ question: 'vpn setup', sources: null, readable: 'all', unknownWords: null },
			daysLater(1)
		);
		recordMissedQuery(
			db,
			{ question: 'sso jwt', sources: null, readable: 'all', unknownWords: ['jwt'] },
			NOW
		);

		expect(listMissedQueries(db)).toMatchObject([
			{ question: 'vpn setup', count: 2, outcomes: [{ unknownWords: ['setup', 'vpn'] }] },
			{ question: 'sso jwt', count: 1, outcomes: [{ unknownWords: ['jwt'] }] }
		]);
	});

	it('tells hits for similar words alone from an answer in part, by the words a search looks for', () => {
		const ask = (question: string, unknownWords: string[]) =>
			recordMissedQuery(db, { question, sources: null, readable: 'all', unknownWords }, NOW);
		ask('How do I use Helm and terraform?', ['terraform', 'helm']);
		ask('install helm', ['helm']);
		// No more than 16 words are searched, the shortest left out.
		const words = Array.from({ length: 16 }, (_, index) => `missing${index}`);
		ask(`vpn ${words.join(' ')}`, words);

		expect(
			Object.fromEntries(
				listMissedQueries(db).map(({ question, outcomes }) => [question, outcomes[0].result])
			)
		).toEqual({
			'How do I use Helm and terraform?': 'similar',
			'install helm': 'partly',
			[`vpn ${words.join(' ')}`]: 'similar'
		});
	});

	it('tells apart what keys with different sources got, each with its own sources and keys', () => {
		const keys = ['laptop', 'ci'].map(
			(name) => (createApiKey(db, name, 'all', null, null) as { id: number }).id
		);
		const ask = (query: Partial<Parameters<typeof recordMissedQuery>[1]>, days: number) =>
			recordMissedQuery(
				db,
				{ question: 'vpn linux', sources: null, readable: 'all', ...query },
				daysLater(days)
			);
		ask({ unknownWords: ['linux'], keyId: keys[0] }, 0);
		ask({ readable: ['wiki'], outsideSources: ['infra'], keyId: keys[1] }, 1);
		ask({ sources: ['wiki'], unknownWords: ['linux', 'vpn'], otherSources: ['infra'] }, 2);

		expect(listMissedQueries(db)).toMatchObject([
			{
				count: 3,
				outcomes: [
					{ sources: ['wiki'], unknownWords: ['linux', 'vpn'], otherSources: ['infra'], keys: [] },
					{
						sources: null,
						readable: ['wiki'],
						unknownWords: ['linux', 'vpn'],
						outsideSources: ['infra'],
						keys: [{ name: 'ci' }]
					},
					{ readable: 'all', unknownWords: ['linux'], keys: [{ name: 'laptop' }] }
				]
			}
		]);
	});

	it('keeps a key that lacks a source apart from one that could not have found it either', () => {
		const ask = (readable: string[], outsideSources: string[] | null) =>
			recordMissedQuery(db, { question: 'vpn', sources: null, readable, outsideSources }, NOW);
		ask(['wiki'], ['infra']);
		ask(['infra'], null);

		const [{ count, outcomes }] = listMissedQueries(db);
		expect(count).toBe(2);
		expect(outcomes.map(({ readable, outsideSources }) => ({ readable, outsideSources }))).toEqual(
			expect.arrayContaining([
				{ readable: ['wiki'], outsideSources: ['infra'] },
				{ readable: ['infra'], outsideSources: null }
			])
		);
	});

	it('gathers what keys that got the same searched between them', () => {
		const ask = (question: string, sources: string[] | null, readable: 'all' | string[]) =>
			recordMissedQuery(db, { question, sources, readable }, NOW);
		ask('read', null, ['wiki', 'billing-docs']);
		ask('read', null, ['infra', 'wiki']);
		ask('asked', ['wiki', 'infra'], 'all');
		ask('asked', ['billing-docs'], ['billing-docs', 'wiki']);
		ask('both', ['infra'], ['infra', 'wiki']);
		ask('both', null, ['wiki']);

		const searched = Object.fromEntries(
			listMissedQueries(db).map(({ question, outcomes }) => [
				question,
				outcomes.map(({ sources, readable }) => ({ sources, readable }))
			])
		);
		expect(searched).toEqual({
			read: [{ sources: null, readable: ['billing-docs', 'infra', 'wiki'] }],
			asked: [{ sources: ['billing-docs', 'infra', 'wiki'], readable: 'all' }],
			both: [{ sources: ['infra', 'wiki'], readable: ['infra', 'wiki'] }]
		});
	});

	it('removes a question with every ask, spelling and outcome, and only it', () => {
		const ask = (question: string, readable: 'all' | string[], days: number) =>
			recordMissedQuery(db, { question, sources: null, readable }, daysLater(days));
		ask('VPN?', 'all', 0);
		ask('vpn', ['wiki'], 1);
		ask('sso', 'all', 2);
		ask('jwt', 'all', 3);
		const [jwt, sso, vpn] = listMissedQueries(db);
		expect(countMissedQueries(db)).toBe(3);
		expect(vpn).toMatchObject({ question: 'vpn', count: 2 });

		removeMissedQueries(db, [vpn.id, jwt.id]);
		expect(listMissedQueries(db)).toEqual([sso]);
		expect(count()).toBe(1);
		// Gone already, and none at all.
		removeMissedQueries(db, [vpn.id]);
		removeMissedQueries(db, []);
		expect(count()).toBe(1);
	});

	it('names the words missing in several questions with how many, the most frequent first', () => {
		const ask = (question: string, unknownWords: string[], readable: 'all' | string[] = 'all') =>
			recordMissedQuery(db, { question, sources: null, readable, unknownWords }, NOW);
		ask('a', ['helm', 'terraform']);
		ask('b', ['helm', 'terraform']);
		ask('c', ['terraform']);
		// Often asked, but one question.
		ask('d', ['vault']);
		ask('d', ['vault', 'x'], ['wiki']);

		// Nothing found at all: every word searched is missing, those that name nothing are not.
		recordMissedQuery(
			db,
			{ question: 'How do I use terraform?', sources: null, readable: 'all' },
			NOW
		);

		expect(frequentWords(listMissedQueries(db))).toEqual([
			{ word: 'terraform', count: 4 },
			{ word: 'helm', count: 2 }
		]);
	});

	it('names every key that asked and its owner, of a revoked one only the name', () => {
		db.exec(`INSERT INTO users (id, email) VALUES (7, 'ann@example.com'), (8, 'bob@example.com')`);
		const keyOf = (name: string, owner: number) =>
			(createApiKey(db, name, 'all', null, owner) as { id: number }).id;
		const laptop = keyOf('laptop', 7);
		const ci = keyOf('ci', 8);
		const old = keyOf('old', 7);
		for (const keyId of [laptop, ci, old, laptop]) {
			recordMissedQuery(db, { question: 'vpn', sources: null, readable: 'all', keyId }, NOW);
		}
		revokeApiKey(db, old);
		// SQLite hands out the id of a deleted key again: the entry must not pass to the new one.
		expect(keyOf('new', 8)).toBe(old);
		db.exec('DELETE FROM users WHERE id = 8');

		expect(listMissedQueries(db)).toMatchObject([
			{
				count: 4,
				outcomes: [
					{
						keys: [
							{ name: 'ci', owner: null, revoked: true },
							{ name: 'laptop', owner: 'ann@example.com', revoked: false },
							{ name: 'old', owner: null, revoked: true }
						]
					}
				]
			}
		]);
	});

	it('lists and removes an entry from before the readable sources were recorded', () => {
		db.exec(
			`INSERT INTO missed_queries (question, asked_at) VALUES ('old', '${NOW.toISOString()}')`
		);
		const [entry] = listMissedQueries(db);
		expect(entry.outcomes).toMatchObject([{ sources: null, readable: null, keys: [] }]);
		removeMissedQueries(db, [entry.id]);
		expect(count()).toBe(0);
	});

	it('lists every recorded question, also beyond a few hundred', () => {
		for (let question = 0; question < 250; question++) {
			recordMissedQuery(
				db,
				{ question: `question ${question}`, sources: null, readable: 'all' },
				NOW
			);
		}

		expect(listMissedQueries(db)).toHaveLength(250);
	});

	it('forgets questions older than 30 days', () => {
		recordMissedQuery(db, { question: 'old', sources: null, readable: 'all' }, NOW);
		recordMissedQuery(db, { question: 'recent', sources: null, readable: 'all' }, daysLater(30));
		expect(count()).toBe(2);

		recordMissedQuery(db, { question: 'new', sources: null, readable: 'all' }, daysLater(30.001));
		expect(listMissedQueries(db).map((query) => query.question)).toEqual(['new', 'recent']);
	});

	it('keeps at most 10,000 entries, dropping the oldest', () => {
		db.exec(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 10000)
			INSERT INTO missed_queries (question, sources, asked_at)
			SELECT 'q' || i, NULL, '${NOW.toISOString()}' FROM n`);

		recordMissedQuery(db, { question: 'one more', sources: null, readable: 'all' }, NOW);

		expect(count()).toBe(10_000);
		expect(
			db.prepare("SELECT count(*) AS n FROM missed_queries WHERE question = 'q1'").get()
		).toEqual({
			n: 0
		});
	});
});
