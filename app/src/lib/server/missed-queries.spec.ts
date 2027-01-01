import { describe, it, expect, beforeEach } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { createApiKey, revokeApiKey } from './api-keys';
import { openDatabase } from './db/schema';
import {
	listMissedQueries,
	recordMissedQuery,
	removeMissedQueries,
	removeMissedQuery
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
	it('lists each question once per set of sources with how often and when it was last asked', () => {
		recordMissedQuery(db, { question: 'release process', sources: null, readable: 'all' }, NOW);
		recordMissedQuery(
			db,
			{ question: 'release process', sources: null, readable: 'all' },
			daysLater(1)
		);
		recordMissedQuery(
			db,
			{ question: 'release process', sources: ['platform-docs'], readable: 'all' },
			NOW
		);
		recordMissedQuery(
			db,
			{ question: 'vpn', sources: ['platform-docs'], readable: 'all' },
			daysLater(2)
		);

		expect(listMissedQueries(db)).toEqual([
			{
				id: 4,
				question: 'vpn',
				sources: ['platform-docs'],
				count: 1,
				lastAskedAt: '2026-11-01T12:00:00.000Z',
				unknownWords: null,
				otherSources: null,
				outsideSources: null,
				readable: 'all',
				keys: []
			},
			{
				id: 2,
				question: 'release process',
				sources: null,
				count: 2,
				lastAskedAt: '2026-10-31T12:00:00.000Z',
				unknownWords: null,
				otherSources: null,
				outsideSources: null,
				readable: 'all',
				keys: []
			},
			{
				id: 3,
				question: 'release process',
				sources: ['platform-docs'],
				count: 1,
				lastAskedAt: '2026-10-30T12:00:00.000Z',
				unknownWords: null,
				otherSources: null,
				outsideSources: null,
				readable: 'all',
				keys: []
			}
		]);
	});

	it('lists the words not found of the latest ask of a question', () => {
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
			{ question: 'vpn setup', count: 2, unknownWords: null },
			{ question: 'sso jwt', count: 1, unknownWords: ['jwt'] }
		]);
	});

	it('records several sources sorted, so the same set in another order counts as one', () => {
		recordMissedQuery(
			db,
			{ question: 'vpn', sources: ['platform-docs', 'billing-docs'], readable: 'all' },
			NOW
		);
		recordMissedQuery(
			db,
			{ question: 'vpn', sources: ['billing-docs', 'platform-docs'], readable: 'all' },
			NOW
		);

		expect(listMissedQueries(db)).toMatchObject([
			{ question: 'vpn', sources: ['billing-docs', 'platform-docs'], count: 2 }
		]);
	});

	it('keeps apart what keys with different sources asked, and removes one with all its asks', () => {
		const question = 'vpn';
		recordMissedQuery(db, { question, sources: null, readable: 'all' }, NOW);
		recordMissedQuery(db, { question, sources: null, readable: ['wiki', 'billing-docs'] }, NOW);
		recordMissedQuery(
			db,
			{ question, sources: null, readable: ['billing-docs', 'wiki'], outsideSources: ['infra'] },
			daysLater(1)
		);
		const [limited, all] = listMissedQueries(db);
		expect(limited).toMatchObject({
			count: 2,
			readable: ['billing-docs', 'wiki'],
			outsideSources: ['infra']
		});
		expect(all).toMatchObject({ count: 1, readable: 'all', outsideSources: null });

		removeMissedQuery(db, limited.id);
		expect(listMissedQueries(db)).toEqual([all]);
		// Gone already.
		removeMissedQuery(db, limited.id);
		expect(listMissedQueries(db)).toEqual([all]);
	});

	it('counts spellings of a question as one entry, shown as last asked and removed together', () => {
		const ask = (question: string, sources: string[] | null, days: number) =>
			recordMissedQuery(db, { question, sources, readable: 'all' }, daysLater(days));
		ask('Kubernetes ingress annotations?', null, 0);
		ask('kubernetes ingress annotations', null, 1);
		ask('kubernetes ingress annotations', ['platform-docs'], 2);

		const [other, entry] = listMissedQueries(db);
		expect(entry).toMatchObject({ question: 'kubernetes ingress annotations', count: 2 });
		expect(other).toMatchObject({ sources: ['platform-docs'], count: 1 });

		removeMissedQuery(db, entry.id);
		expect(count()).toBe(1);
		expect(listMissedQueries(db)).toEqual([other]);
	});

	it('removes several entries with every ask and spelling, and only them', () => {
		const ask = (question: string, readable: 'all' | string[], days: number) =>
			recordMissedQuery(db, { question, sources: null, readable }, daysLater(days));
		ask('VPN?', 'all', 0);
		ask('vpn', 'all', 1);
		ask('vpn', ['wiki'], 2);
		ask('sso', 'all', 3);
		db.exec(
			`INSERT INTO missed_queries (question, asked_at) VALUES ('old', '${daysLater(4).toISOString()}')`
		);
		const [old, sso, limited, vpn] = listMissedQueries(db);

		removeMissedQueries(db, [vpn.id, old.id]);
		expect(listMissedQueries(db)).toEqual([sso, limited]);
		expect(count()).toBe(2);
		removeMissedQueries(db, []);
		expect(count()).toBe(2);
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
				keys: [
					{ name: 'ci', owner: null, revoked: true },
					{ name: 'laptop', owner: 'ann@example.com', revoked: false },
					{ name: 'old', owner: null, revoked: true }
				]
			}
		]);
	});

	it('lists and removes an entry from before the readable sources were recorded', () => {
		db.exec(
			`INSERT INTO missed_queries (question, asked_at) VALUES ('old', '${NOW.toISOString()}')`
		);
		const [entry] = listMissedQueries(db);
		expect(entry.readable).toBeNull();
		expect(entry.keys).toEqual([]);
		removeMissedQuery(db, entry.id);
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
