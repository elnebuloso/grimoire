import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '#lib/server/db/schema.js';
import * as page from './+page.server';
import { GET } from './list/+server';

let db: DatabaseSync;

const ADMIN = { id: 1, email: 'admin@example.com', roles: ['admin'] };

vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
vi.mock('$app/env/private', () => ({ TZ: 'Europe/Berlin' }));

function addDeadLink(sourceId: number, file: string, target: string) {
	const pageId = db
		.prepare(`INSERT INTO pages (source_id, file, title, content) VALUES (?, ?, 'T', '')`)
		.run(sourceId, file).lastInsertRowid;
	db.prepare('INSERT INTO links (page_id, anchor, target, dead) VALUES (?, NULL, ?, 1)').run(
		pageId,
		target
	);
}

function load(query = '') {
	const url = new URL(`https://grimoire.example/manage/dead-links${query}`);
	return page.load({ url, locals: { user: ADMIN } } as never);
}

async function list(query = '') {
	const url = new URL(`https://grimoire.example/manage/dead-links/list${query}`);
	return (await GET({ url } as never)).text();
}

beforeEach(() => {
	db = openDatabase(':memory:');
	db.exec(`
		INSERT INTO sources (id, slug, name, git_url, branch, path)
		VALUES (1, 'platform-auth', 'Platform auth', 'https://git.example.com/a.git', 'main', ''),
			(2, 'billing-docs', 'Billing docs', 'https://git.example.com/d.git', 'main', '');
	`);
});

const PAGE_MISSING =
	'Page missing: Moved, deleted, mistyped or excluded from the source. Correct or remove the link, or change the exclusion.';

interface Loaded {
	links: { rows: { source: string; target: string }[]; total: number; pageCount: number };
	counts: Record<string, number>;
	options: { value: string; label: string }[];
}

describe('dead links page', () => {
	it('has nothing to list without dead links', () => {
		expect(load()).toMatchObject({ links: { rows: [], total: 0 }, counts: {}, options: [] });
	});

	it('lists the links source by source', () => {
		addDeadLink(1, 'a.md', 'x');
		addDeadLink(2, 'index.md', 'z');
		addDeadLink(1, 'b.md', 'y');

		const { links } = load() as Loaded;
		expect(links.rows.map((link) => [link.source, link.target])).toEqual([
			['billing-docs', 'z'],
			['platform-auth', 'x'],
			['platform-auth', 'y']
		]);
	});

	it('filters by source, file and target, and by the source the query names', () => {
		addDeadLink(1, 'deploy.md', 'gone');
		addDeadLink(2, 'index.md', 'old-invoices');
		const targets = (query: string) => (load(query) as Loaded).links.rows.map((l) => l.target);

		expect(targets('?search=platform')).toEqual(['gone']);
		expect(targets('?search=index.md')).toEqual(['old-invoices']);
		expect(targets('?search=invoices')).toEqual(['old-invoices']);
		expect(targets('?source=1')).toEqual(['gone']);
		expect(load('?source=1')).toMatchObject({ source: { name: 'Platform auth' } });
	});

	it('filters by problem, whatever the language, and still names every problem there is', async () => {
		addDeadLink(1, 'a.md', 'gone');
		addDeadLink(1, 'b.md', '../shared/caution.md');

		expect(load('?problem=outside')).toMatchObject({
			links: { rows: [{ target: '../shared/caution.md' }], total: 1 },
			problems: ['page', 'outside']
		});
		expect((await list('?source=1&problem=outside')).split('\n')[0]).toBe(
			'Dead links in Platform auth (1 of 2, filtered by Problem: Outside the source)'
		);
	});

	it('offers the sources with a dead link, two of one name with their slugs, and the one chosen', () => {
		db.exec(`INSERT INTO sources (id, slug, name, git_url, branch, path)
			VALUES (3, 'auth-old', 'Platform auth', 'https://git.example.com/o.git', 'main', ''),
				(4, 'wiki', 'A wiki', 'https://git.example.com/w.git', 'main', '')`);
		for (const sourceId of [1, 2, 3]) addDeadLink(sourceId, 'a.md', 'x');
		const offered = [
			{ value: '2', label: 'Billing docs' },
			{ value: '3', label: 'Platform auth (auth-old)' },
			{ value: '1', label: 'Platform auth (platform-auth)' }
		];

		expect((load() as Loaded).options).toEqual(offered);
		expect((load('?source=4') as Loaded).options).toEqual([
			{ value: '4', label: 'A wiki' },
			...offered
		]);
		expect((load('?source=99') as Loaded).options).toEqual([
			...offered,
			{ value: '99', label: 'Unknown source' }
		]);
	});

	it('tells a source without a dead link from one never synced and one that does not exist', () => {
		db.exec("UPDATE sources SET last_synced_at = '2026-10-30T12:00:00.000Z' WHERE id = 1");

		expect(load('?source=1')).toMatchObject({ source: { neverSynced: false } });
		expect(load('?source=2')).toMatchObject({ source: { neverSynced: true } });
		expect(load('?source=99')).toMatchObject({ source: null });
		expect((load() as { source?: unknown }).source).toBeUndefined();
	});

	it('names the sources never synced, and how a source with dead links is synced', () => {
		const lastSync = '2026-10-30T12:00:00.000Z';
		db.exec(`UPDATE sources SET last_synced_at = '${lastSync}' WHERE id = 1`);
		addDeadLink(1, 'a.md', 'x');
		expect(load()).toMatchObject({
			unchecked: [{ id: '2', name: 'Billing docs' }],
			synced: { 1: { lastSync, state: 'synced' } }
		});

		db.exec('UPDATE sources SET paused = 1 WHERE id = 1');
		expect(load()).toMatchObject({ synced: { 1: { state: 'paused' } } });
		db.exec("UPDATE sources SET error = 'x' WHERE id = 1");
		expect(load()).toMatchObject({ synced: { 1: { state: 'error' } } });
	});

	it('copies what is listed, on all pages', async () => {
		for (let link = 0; link < 30; link++) addDeadLink(1, `page-${link}.md`, `gone-${link}`);
		addDeadLink(2, 'index.md', 'z');

		expect(load()).toMatchObject({ links: { pageCount: 2 }, counts: { 1: 30, 2: 1 } });
		const all = (await list('?source=1')).split('\n');
		expect(all[0]).toBe('Dead links in Platform auth (30)');
		expect(all.filter((line) => line.startsWith('- '))).toHaveLength(30);

		expect(load('?search=page-1')).toMatchObject({ links: { total: 11 }, counts: { 1: 11 } });
		const found = (await list('?source=1&search=page-1')).split('\n');
		expect(found[0]).toBe('Dead links in Platform auth (11 of 30, filtered by "page-1")');
		expect(found).toContain('- page-17.md → gone-17 (Page missing)');
		expect(found).not.toContain('- page-7.md → gone-7 (Page missing)');
	});

	it('copies several sources one below the other, and says when nothing is left', async () => {
		expect(await list()).toBe('Nothing matches the filters.');
		addDeadLink(1, 'a.md', 'x');
		addDeadLink(2, 'index.md', 'z');

		expect(await list()).toBe(
			[
				`Dead links in Billing docs (1)\nRepository: https://git.example.com/d (main)\n- index.md → z (Page missing)\n${PAGE_MISSING}`,
				`Dead links in Platform auth (1)\nRepository: https://git.example.com/a (main)\n- a.md → x (Page missing)\n${PAGE_MISSING}`
			].join('\n\n')
		);
	});

	it('says once below the links of a source what to do about each problem, and when they were checked', async () => {
		db.exec("UPDATE sources SET last_synced_at = '2026-10-30T12:00:00.000Z' WHERE id = 1");
		addDeadLink(1, 'a.md', '../shared/caution.md');
		addDeadLink(1, 'b.md', 'x');
		addDeadLink(1, 'c.md', 'y');

		expect((await list()).split('\n')).toEqual([
			'Dead links in Platform auth (3)',
			'Last sync: Oct 30, 2026, 1:00\u00A0PM\u00A0GMT+1',
			'Repository: https://git.example.com/a (main)',
			'- a.md → ../shared/caution.md (Outside the source)',
			'- b.md → x (Page missing)',
			'- c.md → y (Page missing)',
			PAGE_MISSING,
			'Outside the source: agents cannot open these files. Link to their web address instead.'
		]);
	});

	it('names the link as written, its line and the file that includes it', async () => {
		addDeadLink(1, 'a.md', 'gone');
		addDeadLink(1, 'b.md', 'lost');
		db.exec(`UPDATE links SET written = './gone.md', line = 7 WHERE target = 'gone';
			UPDATE links SET written = 'lost.md', line = 2, included_file = 'shared/note.md'
			WHERE target = 'lost'`);

		expect((await list('?source=1')).split('\n').slice(2, 4)).toEqual([
			'- a.md:7 → ./gone.md (Page missing)',
			'- shared/note.md:2, included in b.md → lost.md (Page missing)'
		]);
		expect((load('?search=./gone') as Loaded).links.total).toBe(1);
		expect((load('?search=shared/note') as Loaded).links.total).toBe(1);
	});

	it('names the repository, without credentials, only where the address of a file is not known', async () => {
		db.exec("UPDATE sources SET git_url = 'https://bot:secret@gitlab.com/a/b.git' WHERE id = 1");
		db.exec("UPDATE sources SET git_url = 'https://bot:secret@git.example.com/d.git' WHERE id = 2");
		addDeadLink(1, 'a.md', 'gone');
		addDeadLink(2, 'a.md', 'gone');

		expect((load() as { repositories: unknown }).repositories).toEqual({
			1: undefined,
			2: { address: 'https://git.example.com/d', branch: 'main' }
		});
		expect(await list('?source=1')).not.toContain('Repository');
		expect(JSON.stringify(load()) + (await list())).not.toContain('secret');
	});

	it('copies the address of a file on a known Git host, without credentials', async () => {
		db.exec("UPDATE sources SET git_url = 'https://bot:secret@gitlab.com/a/b.git' WHERE id = 1");
		addDeadLink(1, 'a.md', 'gone');
		const text = await list('?source=1');
		expect(text).toContain('\n  https://gitlab.com/a/b/-/blob/main/a.md');
		expect(text).not.toContain('secret');
		expect(JSON.stringify(load())).not.toContain('secret');
	});
});
