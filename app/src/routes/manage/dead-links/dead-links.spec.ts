import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '#lib/server/db/schema.js';
import * as page from './+page.server';

let db: DatabaseSync;

const ADMIN = { id: 1, email: 'admin@example.com', roles: ['admin'] };

vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));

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

beforeEach(() => {
	db = openDatabase(':memory:');
	db.exec(`
		INSERT INTO sources (id, slug, name, git_url, branch, path)
		VALUES (1, 'platform-auth', 'Platform auth', 'https://git.example.com/a.git', 'main', ''),
			(2, 'billing-docs', 'Billing docs', 'https://git.example.com/d.git', 'main', '');
	`);
});

interface Loaded {
	links: { rows: { source: string; target: string }[]; total: number; pageCount: number };
	sources: Record<string, { total: number; text: string }>;
	ofOneSource: boolean;
}

describe('dead links page', () => {
	it('has nothing to list without dead links', () => {
		expect(load()).toMatchObject({ links: { rows: [], total: 0 }, sources: {} });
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
		expect(load('?source=1')).toMatchObject({ ofOneSource: true });
	});

	it('cuts a long list into pages, but copies all links of a source', () => {
		for (let link = 0; link < 30; link++) addDeadLink(1, `page-${link}.md`, `gone-${link}`);

		const { links, sources } = load('?search=page-1') as Loaded;
		expect(links.total).toBe(11);
		expect((load() as Loaded).links).toMatchObject({ pageCount: 2 });
		expect(sources[1].total).toBe(30);
		const lines = sources[1].text.split('\n');
		expect(lines[0]).toBe('Dead links in Platform auth (30)');
		expect(lines).toContain('- page-7.md → gone-7 (file missing)');
	});

	it('names the link as written, its line and the file that includes it', () => {
		addDeadLink(1, 'a.md', 'gone');
		addDeadLink(1, 'b.md', 'lost');
		db.exec(`UPDATE links SET written = './gone.md', line = 7 WHERE target = 'gone';
			UPDATE links SET written = 'lost.md', line = 2, included_file = 'shared/note.md'
			WHERE target = 'lost'`);

		const { sources } = load() as Loaded;
		expect(sources[1].text.split('\n').slice(1)).toEqual([
			'- a.md:7 → ./gone.md (file missing)',
			'- shared/note.md:2, included in b.md → lost.md (file missing)'
		]);
		expect((load('?search=./gone') as Loaded).links.total).toBe(1);
		expect((load('?search=shared/note') as Loaded).links.total).toBe(1);
	});

	it('copies the address of a file on a known Git host, without credentials', () => {
		db.exec("UPDATE sources SET git_url = 'https://bot:secret@gitlab.com/a/b.git' WHERE id = 1");
		addDeadLink(1, 'a.md', 'gone');
		const { sources } = load() as Loaded;
		expect(sources[1].text).toContain('\n  https://gitlab.com/a/b/-/blob/main/a.md');
		expect(JSON.stringify(load())).not.toContain('secret');
	});
});
