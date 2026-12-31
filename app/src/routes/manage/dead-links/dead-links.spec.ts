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

describe('dead links page', () => {
	it('has nothing to list without dead links', () => {
		expect(load()).toEqual({ groups: [], filtered: false });
	});

	it('groups the dead links by source', () => {
		addDeadLink(1, 'a.md', 'platform-auth/x');
		addDeadLink(1, 'b.md', 'platform-auth/y');
		addDeadLink(2, 'index.md', 'billing-docs/z');

		const { groups } = load() as {
			groups: { source: string; sourceId: number; links: { target: string }[] }[];
		};
		expect(groups.map((group) => [group.source, group.links.map((link) => link.target)])).toEqual([
			['billing-docs', ['billing-docs/z']],
			['platform-auth', ['platform-auth/x', 'platform-auth/y']]
		]);
		expect(Object.keys(groups[0]).sort()).toEqual([
			'links',
			'name',
			'path',
			'source',
			'sourceId',
			'total'
		]);
	});

	it('lists at most 20 dead links of a source and counts the rest', () => {
		for (let link = 0; link < 25; link++)
			addDeadLink(1, `page-${link}.md`, `platform-auth/gone-${link}`);

		const { groups } = load() as {
			groups: { links: unknown[]; total: number }[];
		};
		expect(groups[0].links).toHaveLength(20);
		expect(groups[0].total).toBe(25);
	});
	it('lists all dead links of the source the query names, and only those', () => {
		for (let link = 0; link < 25; link++)
			addDeadLink(1, `page-${link}.md`, `platform-auth/gone-${link}`);
		addDeadLink(2, 'index.md', 'billing-docs/z');

		const { groups } = load('?source=1') as {
			groups: { source: string; links: unknown[] }[];
		};
		expect(groups.map(({ source, links }) => [source, links.length])).toEqual([
			['platform-auth', 25]
		]);
		expect(load('?source=nonsense')).toMatchObject({ filtered: false });
	});
});
