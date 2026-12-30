import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '#lib/server/db/schema.js';
import { replaceSourceIndex } from '#lib/server/db/sources.js';
import { chunkPage } from '#lib/server/parsing/chunk.js';
import { splitCode } from '#lib/server/parsing/markdown.js';
import { preprocessPage } from '#lib/server/parsing/preprocess.js';
import { listMissedQueries } from '#lib/server/missed-queries.js';
import type { QueryFormState } from '#lib/server/query-form.js';
import { listVisibleSources } from '#lib/server/agent/operations.js';
import { createApiKey, scopeForKey } from '#lib/server/api-keys.js';
import { inScope } from '#lib/server/search/query.js';
import type { StartSource } from '#lib/server/start-page.js';
import { sourceStats } from '#lib/server/stats.js';
import * as page from './+page.server';

let db: DatabaseSync;

vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
vi.mock('$app/env/private', () => ({
	TZ: 'UTC',
	BASE_URL: '',
	INSTANCE_TITLE: 'Acme Docs',
	INSTANCE_NAME: 'Acme Agents'
}));

function addSourceWithPage(slug: string, markdown: string, isPublic: boolean) {
	const sourceId = Number(
		db
			.prepare(
				`INSERT INTO sources (slug, name, git_url, branch, path, visibility)
				VALUES (?, ?, 'https://bot:secret@gitlab.internal.example/x.git', 'main', 'docs/', ?)`
			)
			.run(slug, slug, isPublic ? 'public' : 'internal').lastInsertRowid
	);
	const metadata = preprocessPage(markdown);
	const chunked = chunkPage(metadata, 'index.md');
	const searchTexts = chunked.snippets.map((snippet) => splitCode(snippet.content));
	replaceSourceIndex(db, sourceId, {
		commit: 'abc',
		links: [],
		warnings: [],
		pages: [{ file: 'index.md', metadata, chunked, searchTexts }]
	});
}

function load(search: string, userId?: number) {
	const url = new URL(`https://grimoire.example/${search}`);
	const locals = userId ? { user: { id: userId } } : {};
	return page.load({ url, locals } as never) as {
		query?: QueryFormState;
		mcpName: string;
		sources: { rows: StartSource[] };
		searched: number;
		total: number;
	};
}

beforeEach(() => {
	db = openDatabase(':memory:');
	addSourceWithPage('platform-docs', '# Rollback\n\nHow to roll back the platform.', false);
});

describe('what the start page lists and the agent API reads', () => {
	const CLOCK = { now: new Date('2026-11-06T12:00:00Z'), today: '2026-11-06' };
	const agentSlugs = (scope: Parameters<typeof listVisibleSources>[1]) =>
		listVisibleSources(db, scope)
			.markdown.split('\n')
			.map((line) => line.replace(/^- /, '').split(':')[0]);
	const listed = (userId?: number) =>
		load('', userId)
			.sources.rows.map((row) => row.name)
			.sort();

	beforeEach(() => {
		addSourceWithPage('billing-docs', '# Billing\n\nInvoices.', true);
		addSourceWithPage('search-docs', '# Search\n\nQueries.', false);
		db.exec("INSERT INTO users (id, email) VALUES (1, 'writer@example.com')");
	});

	it('agree for a user and a key limited to one internal source', () => {
		const everything = createApiKey(db, 'ci', 'all', null, 1);
		if ('error' in everything) throw new Error(everything.error);
		expect(listed(1)).toEqual(agentSlugs(scopeForKey(db, everything.key, CLOCK)!.scope));

		// The start page applies the rule in TypeScript, the agent API in SQL.
		const limited = createApiKey(db, 'search', ['search-docs'], null, 1);
		if ('error' in limited) throw new Error(limited.error);
		const scope = scopeForKey(db, limited.key, CLOCK)!.scope;
		const readable = sourceStats(db).filter((source) => inScope(scope, source));
		expect(readable.map((source) => source.slug)).toEqual(agentSlugs(scope));
		expect(agentSlugs(scope)).toEqual(['billing-docs', 'search-docs']);
	});

	it('leads who may read a source to its documentation site, else its repository, and nobody else', () => {
		db.prepare('UPDATE sources SET docs_url = ? WHERE slug = ?').run(
			'https://docs.internal.example/search/',
			'search-docs'
		);
		const hrefs = (userId?: number) =>
			Object.fromEntries(load('', userId).sources.rows.map(({ name, href }) => [name, href]));

		expect(hrefs(1)).toEqual({
			'billing-docs': 'https://gitlab.internal.example/x',
			'platform-docs': 'https://gitlab.internal.example/x',
			'search-docs': 'https://docs.internal.example/search/'
		});
		expect(hrefs()).toEqual({
			'billing-docs': 'https://gitlab.internal.example/x',
			'platform-docs': null,
			'search-docs': null
		});
	});
});

describe('start page', () => {
	it('names the MCP server in the connect example after INSTANCE_NAME, not the title, as one word', () => {
		expect(load('').mcpName).toBe('acme-agents');
	});

	it('lists every source to a visitor and to a user, internal ones included', () => {
		addSourceWithPage('billing-docs', '# Invoices', true);
		const slugs = (userId?: number) => load('', userId).sources.rows.map((source) => source.name);

		expect(slugs()).toEqual(['billing-docs', 'platform-docs']);
		expect(slugs(1)).toEqual(['billing-docs', 'platform-docs']);
	});

	it('tells nothing of how a source is doing, and searches its description', () => {
		db.exec(`UPDATE sources SET error = 'git ls-remote failed', paused = 1,
			description = 'Login and tokens' WHERE slug = 'platform-docs'`);
		addSourceWithPage('billing-docs', '# Invoices', true);
		expect(load('?search=tokens').sources.rows).toEqual([
			{
				id: 1,
				name: 'platform-docs',
				description: 'Login and tokens',
				visibility: 'internal',
				pages: 1,
				href: null
			}
		]);
		// A filter of the list in Management says nothing here either.
		expect(load('?status=error').sources.rows).toHaveLength(2);
	});

	it('counts the sources a question searches, and all there are', () => {
		db.exec("INSERT INTO users (id, email) VALUES (1, 'writer@example.com')");
		addSourceWithPage('billing-docs', '# Invoices', true);
		expect(load('')).toMatchObject({ searched: 1, total: 2 });
		expect(load('', 1)).toMatchObject({ searched: 2, total: 2 });
	});

	it('offers no query to a visitor while no source is public', () => {
		expect(load('?q=rollback').query).toBeUndefined();
	});

	describe('with a public source', () => {
		beforeEach(() => {
			addSourceWithPage('billing-docs', '# Invoices\n\nA rollback of an invoice.', true);
		});

		it('offers the question', () => {
			expect(load('').query).toEqual({ question: '' });
		});

		it('answers a visitor from the public sources only, ignoring a source in the URL', () => {
			expect(load('?q=rollback').query?.answer?.raw).toContain('Source: billing-docs/index');
			expect(load('?q=rollback').query?.answer?.hits).toEqual([
				{
					titlePath: ['Invoices', 'Overview'],
					source: 'billing-docs',
					content: expect.arrayContaining([
						{ type: 'paragraph', children: [{ type: 'text', value: 'A rollback of an invoice.' }] }
					]),
					href: 'https://gitlab.internal.example/x/-/blob/main/docs/index.md',
					onSite: false
				}
			]);
			expect(load('?q=rollback&source=platform-docs').query?.answer?.raw).not.toContain(
				'platform-docs'
			);
		});

		it('answers a user from the public and internal sources', () => {
			const answer = load('?q=rollback', 1).query?.answer?.raw;
			expect(answer).toContain('Source: platform-docs/index');
			expect(answer).toContain('Source: billing-docs/index');
		});

		it('leads a hit to its section on the documentation site', () => {
			db.exec(
				"UPDATE sources SET docs_url = 'https://docs.example.com/billing' WHERE slug = 'billing-docs'"
			);
			const [hit] = load('?q=rollback').query!.answer!.hits;
			expect(hit).toMatchObject({ onSite: true });
			expect(hit.href).toMatch(/^https:\/\/docs\.example\.com\/billing\//);
		});

		it('names the words no searched source contains', () => {
			expect(load('?q=rollback+kubernetes').query?.answer?.unknown).toEqual(['kubernetes']);
		});

		it('refuses an empty question at its field', () => {
			expect(load('?q=+').query).toEqual({
				question: ' ',
				refusal: { error: 'Enter search terms.', field: 'q' }
			});
		});

		it('searches only the first 500 characters of an over-long question', () => {
			// The first 500 characters hold no word of the page; "rollback" only follows them.
			const question = `${'kubernetes '.repeat(50)}rollback`;

			expect(load(`?q=${encodeURIComponent(question)}`).query?.answer).toMatchObject({
				hits: [],
				raw: expect.stringMatching(/^No results for/)
			});
			expect(load('?q=rollback').query?.answer?.raw).toContain('Source: billing-docs/index');
		});

		it('does not record a query that found nothing', () => {
			load('?q=kubernetes');

			expect(listMissedQueries(db)).toEqual([]);
		});
	});
});
