import { describe, it, expect, beforeEach } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '../db/schema';
import { recordSyncRun } from '../db/sources';
import { readById } from '../agent/operations';
import { parseGrimoireId } from '../grimoire-id';
import { listPage, readListParams } from '#lib/list.js';
import { sourceFilterQuery } from '#lib/source-state.js';
import { SOURCE_LIST } from '../source-list';
import { sourceStats } from '../stats';
import {
	dashboard,
	deadLinks,
	groupProblems,
	countFailedSources,
	overlapsOf,
	previewPage,
	sourceHealth,
	sourceStatus
} from './status';

let db: DatabaseSync;

function insertPage(
	sourceId: number,
	file: string,
	snippets: { anchor: string | null; tokens: number }[]
) {
	const pageId = Number(
		db
			.prepare(`INSERT INTO pages (source_id, file, title, content) VALUES (?, ?, ?, '')`)
			.run(sourceId, file, `Title of ${file}`).lastInsertRowid
	);
	snippets.forEach(({ anchor, tokens }, position) => {
		db.prepare(
			`INSERT INTO snippets (page_id, position, anchor, title_path, content, tokens)
			VALUES (?, ?, ?, '["Title"]', ?, ?)`
		).run(pageId, position, anchor, `Content of ${file} ${position}`, tokens);
	});
	return pageId;
}

function insertLink(pageId: number, anchor: string | null, target: string, dead: boolean) {
	db.prepare('INSERT INTO links (page_id, anchor, target, dead) VALUES (?, ?, ?, ?)').run(
		pageId,
		anchor,
		target,
		dead ? 1 : 0
	);
}

beforeEach(() => {
	db = openDatabase(':memory:');
	db.exec(`
		INSERT INTO sources (id, slug, name, git_url, branch, path)
		VALUES (1, 'auth', 'Auth', 'https://git.example.com/auth.git', 'main', 'docs/'),
			(2, 'billing', 'Billing', 'https://git.example.com/billing.git', 'main', 'docs/');
	`);
});

describe('sourceStatus', () => {
	it('reports a source that was never synced', () => {
		expect(sourceStatus(db, 1)!).toEqual({
			lastCheckedAt: null,
			lastSyncedAt: null,
			lastCommit: null,
			error: null,
			errorKind: null,
			cancelled: false,
			warnings: [],
			pages: [],
			totals: { pages: 0, snippets: 0, tokens: 0 },
			deadLinks: 0,
			history: []
		});
	});

	it('names the kind of a sync error, so the page can show its fix', () => {
		db.exec(`UPDATE sources SET error = 'branch "main" not found in the repository' WHERE id = 1`);
		expect(sourceStatus(db, 1)!).toMatchObject({ errorKind: 'branch' });
	});

	it('counts pages, snippets and tokens of this source only, and its dead links', () => {
		const deploy = insertPage(1, 'deploy.md', [
			{ anchor: null, tokens: 10 },
			{ anchor: 'rollback', tokens: 25 }
		]);
		const index = insertPage(1, 'index.md', [{ anchor: null, tokens: 5 }]);
		insertPage(2, 'other.md', [{ anchor: null, tokens: 1000 }]);
		insertLink(deploy, 'rollback', 'auth/missing', true);
		insertLink(index, null, 'auth/deploy#nope', true);
		insertLink(index, null, 'auth/deploy', false);
		db.prepare(
			`UPDATE sources SET last_commit = 'abc', last_synced_at = '2026-10-01T10:00:00.000Z',
				error = 'git ls-remote failed', warnings = '["broken.md: unclosed include"]'
			WHERE id = 1`
		).run();

		expect(sourceStatus(db, 1)!).toMatchObject({
			lastCommit: 'abc',
			lastSyncedAt: '2026-10-01T10:00:00.000Z',
			error: 'git ls-remote failed',
			warnings: ['broken.md: unclosed include'],
			pages: [
				{ file: 'deploy.md', title: 'Title of deploy.md', snippets: 2, tokens: 35 },
				{ file: 'index.md', title: 'Title of index.md', snippets: 1, tokens: 5 }
			],
			totals: { pages: 2, snippets: 3, tokens: 40 },
			deadLinks: 2
		});
	});
});

describe('sourceStatus once the indexed commit is forgotten', () => {
	/** A source of a changed setting: `last_commit` is dropped, the index is still served. */
	function forgotten(...runs: [outcome: string, commit: string, minute: number][]) {
		db.exec(`UPDATE sources SET last_synced_at = '2026-10-30T10:01:30.000Z' WHERE id = 1`);
		for (const [outcome, commit, minute] of runs) {
			db.prepare(
				`INSERT INTO sync_runs (source_id, started_at, finished_at, outcome, commit_hash)
				VALUES (1, ?, ?, ?, ?)`
			).run(
				`2026-10-30T10:0${minute}:00.000Z`,
				`2026-10-30T10:0${minute}:59.000Z`,
				outcome,
				commit
			);
		}
		return sourceStatus(db, 1, { pages: false, history: false, deadLinks: false })!.lastCommit;
	}

	it('names the commit of the run that built the index, not of a failed or cancelled one', () => {
		expect(forgotten(['synced', 'c1', 1], ['failed', 'c2', 2], ['cancelled', 'c3', 3])).toBe('c1');
	});

	it('does not take a check that skipped a cancelled commit for the index', () => {
		expect(forgotten(['synced', 'c1', 1], ['cancelled', 'c2', 2], ['unchanged', 'c2', 3])).toBe(
			'c1'
		);
	});

	it('names no commit when the run that built the index is not in the history', () => {
		expect(forgotten(['synced', 'c1', 0], ['failed', 'c2', 2])).toBeNull();
	});
});

describe('sourceStatus without pages', () => {
	it('counts the totals without listing the pages', () => {
		insertPage(1, 'deploy.md', [
			{ anchor: null, tokens: 10 },
			{ anchor: 'rollback', tokens: 25 }
		]);
		insertPage(1, 'empty.md', []);

		expect(sourceStatus(db, 1, { pages: false, history: false, deadLinks: false })).toMatchObject({
			pages: [],
			totals: { pages: 2, snippets: 2, tokens: 35 }
		});
	});
});

describe('deadLinks', () => {
	it('lists the dead links of all sources with their source, or of one source', () => {
		const auth = insertPage(1, 'deploy.md', [{ anchor: null, tokens: 1 }]);
		const billing = insertPage(2, 'index.md', [{ anchor: null, tokens: 1 }]);
		insertLink(auth, 'rollback', 'auth/gone', true);
		insertLink(auth, null, 'auth/index', false);
		insertLink(billing, null, 'billing/old', true);

		expect(deadLinks(db)).toEqual([
			{
				id: 1,
				sourceId: 1,
				source: 'auth',
				name: 'Auth',
				file: 'docs/deploy.md',
				anchor: 'rollback',
				href: undefined,
				repository: { address: 'https://git.example.com/auth', branch: 'main' },
				includedFile: null,
				line: null,
				written: null,
				target: 'auth/gone',
				missing: 'page'
			},
			{
				id: 3,
				sourceId: 2,
				source: 'billing',
				name: 'Billing',
				file: 'docs/index.md',
				anchor: null,
				href: undefined,
				repository: { address: 'https://git.example.com/billing', branch: 'main' },
				includedFile: null,
				line: null,
				written: null,
				target: 'billing/old',
				missing: 'page'
			}
		]);
		expect(deadLinks(db, 2).map((link) => link.target)).toEqual(['billing/old']);
		expect(sourceStatus(db, 1)!.deadLinks).toBe(1);
	});

	it('says what is missing and leads to the file, without credentials', () => {
		db.exec(
			"UPDATE sources SET git_url = 'https://bot:secret@github.com/acme/auth.git' WHERE id = 1"
		);
		const page = insertPage(1, 'guides/deploy.md', [{ anchor: null, tokens: 1 }]);
		// The same page in another source does not count.
		insertPage(2, 'guides/rollback.md', [{ anchor: null, tokens: 1 }]);
		insertLink(page, null, '../../shared/caution.md', true);
		insertLink(page, null, 'guides/deploy#gone', true);
		insertLink(page, null, 'guides/rollback#steps', true);

		const found = deadLinks(db);
		expect(found.map(({ target, missing }) => [target, missing])).toEqual([
			['../../shared/caution.md', 'outside'],
			['guides/deploy#gone', 'section'],
			['guides/rollback#steps', 'page']
		]);
		expect(found[0].href).toBe('https://github.com/acme/auth/blob/main/docs/guides/deploy.md');
		expect(JSON.stringify(found)).not.toContain('secret');
	});
});

describe('deadLinks with their place', () => {
	it('leads to the line of the page, of the file it includes, or to the included address', () => {
		db.exec("UPDATE sources SET git_url = 'https://github.com/acme/auth.git' WHERE id = 1");
		const page = insertPage(1, 'deploy.md', [{ anchor: null, tokens: 1 }]);
		const insert = db.prepare(
			`INSERT INTO links (page_id, target, dead, written, included_file, line)
			VALUES (?, ?, 1, ?, ?, ?)`
		);
		insert.run(page, 'a', 'a.md', null, 2);
		insert.run(page, 'b', 'b.md', 'shared/note.md', 3);
		insert.run(page, 'c', 'c.md', 'https://docs.example.com/note.md', 4);

		expect(deadLinks(db)).toMatchObject([
			{
				written: 'a.md',
				href: 'https://github.com/acme/auth/blob/main/docs/deploy.md?plain=1#L2'
			},
			{ written: 'b.md', href: 'https://github.com/acme/auth/blob/main/shared/note.md?plain=1#L3' },
			{ written: 'c.md', href: 'https://docs.example.com/note.md' }
		]);
	});
});

describe('sync history', () => {
	it('lists the runs of the source, newest first, each error with its kind', () => {
		db.exec(`INSERT INTO sync_runs (source_id, started_at, finished_at, outcome, commit_hash, error, runs)
			VALUES (1, '2026-10-30T10:00:00.000Z', '2026-10-30T10:01:00.000Z', 'synced', 'abc', NULL, 1),
				(1, '2026-10-30T10:05:00.000Z', '2026-10-30T11:00:00.000Z', 'failed', NULL,
					'branch "main" not found in https://git.example.com/auth.git', 12),
				(2, '2026-10-30T10:00:00.000Z', '2026-10-30T10:01:00.000Z', 'synced', 'def', NULL, 1)`);

		expect(sourceStatus(db, 1)!.history).toEqual([
			{
				startedAt: '2026-10-30T10:05:00.000Z',
				finishedAt: '2026-10-30T11:00:00.000Z',
				outcome: 'failed',
				commit: null,
				error: 'branch "main" not found in https://git.example.com/auth.git',
				errorKind: 'branch',
				runs: 12
			},
			{
				startedAt: '2026-10-30T10:00:00.000Z',
				finishedAt: '2026-10-30T10:01:00.000Z',
				outcome: 'synced',
				commit: 'abc',
				error: null,
				errorKind: null,
				runs: 1
			}
		]);
	});
});

describe('previewPage', () => {
	it('lists the snippets in page order, each as the agent operation read returns it', () => {
		insertPage(1, 'guides/deploy.md', [
			{ anchor: null, tokens: 10 },
			{ anchor: 'rollback', tokens: 25 }
		]);

		const preview = previewPage(db, 'auth', 'guides/deploy.md');

		expect(preview?.map(({ id, titlePath, tokens }) => ({ id, titlePath, tokens }))).toEqual([
			{ id: 'auth/guides/deploy', titlePath: ['auth', 'Title'], tokens: 10 },
			{ id: 'auth/guides/deploy#rollback', titlePath: ['auth', 'Title'], tokens: 25 }
		]);
		expect(preview?.map((snippet) => snippet.markdown).join('\n\n')).toBe(
			readById(db, parseGrimoireId('auth/guides/deploy')!, 'all').markdown
		);
		expect(preview?.[1].markdown).toContain('Content of guides/deploy.md 1');
	});

	it('returns no snippets for a page without any, telling it apart from a missing page', () => {
		insertPage(1, 'empty.md', []);

		expect(previewPage(db, 'auth', 'empty.md')).toEqual([]);
	});

	it('returns undefined for a page the source does not have', () => {
		insertPage(2, 'other.md', [{ anchor: null, tokens: 1 }]);

		expect(previewPage(db, 'auth', 'other.md')).toBeUndefined();
		expect(previewPage(db, 'auth', 'other')).toBeUndefined();
	});
});

describe('dashboard', () => {
	beforeEach(() => {
		db.exec(`
			INSERT INTO sources (id, slug, name, git_url, branch, path, last_synced_at, error, warnings)
			VALUES
				(3, 'broken', 'Broken', 'https://git.example.com/b.git', 'main', '', '2026-10-28T10:00:00Z',
					'git ls-remote failed', '[]'),
				(4, 'noisy', 'Noisy', 'https://git.example.com/n.git', 'main', '', '2026-10-28T10:00:00Z',
					NULL, '["docs/a.md: skipped, bad front matter"]'),
				(5, 'fine', 'Fine', 'https://git.example.com/f.git', 'main', '', '2026-10-28T10:00:00Z',
					NULL, '[]'),
				(6, 'failing', 'Failing', 'https://git.example.com/x.git', 'main', '', NULL,
					'source path "docs" does not exist in the repository', '[]');
			INSERT INTO sources (id, slug, name, git_url, branch, path, last_synced_at, paused)
			VALUES (7, 'held', 'Held', 'https://git.example.com/h.git', 'main', '', '2026-10-28T10:00:00Z', 1);
			UPDATE sources SET paused = 1 WHERE slug = 'billing';
			INSERT INTO api_keys (name, key_hash, all_sources) VALUES ('ci', 'hash-1', 1), ('bot', 'hash-2', 0);
		`);
		const deploy = insertPage(5, 'deploy.md', [
			{ anchor: null, tokens: 30 },
			{ anchor: 'rollback', tokens: 70 }
		]);
		insertPage(1, 'index.md', [{ anchor: null, tokens: 5 }]);
		insertLink(deploy, null, 'fine/gone', true);
		insertLink(deploy, null, 'fine/index', false);
	});

	it('counts the sources with a sync error', () => {
		expect(countFailedSources(db)).toBe(2);
		db.exec('UPDATE sources SET error = NULL');
		expect(countFailedSources(db)).toBe(0);
	});

	it('names the latest check of any source', () => {
		db.exec('UPDATE sources SET last_checked_at = NULL');
		expect(dashboard(db).lastCheck).toBeNull();
		db.exec(`
			UPDATE sources SET last_checked_at = '2026-10-28T10:00:00.000Z' WHERE slug = 'broken';
			UPDATE sources SET last_checked_at = '2026-10-29T09:00:00.000Z' WHERE slug = 'fine';
			UPDATE sources SET last_checked_at = '2026-10-27T11:00:00.000Z' WHERE slug = 'held';
		`);
		expect(dashboard(db).lastCheck).toBe('2026-10-29T09:00:00.000Z');
	});

	it('counts the sources that were never synced, paused and failing ones included', () => {
		expect(dashboard(db).neverSynced).toBe(3);
	});

	it('says of a failing source whether it is paused', () => {
		db.exec("UPDATE sources SET paused = 1 WHERE slug = 'broken'");
		const errors = dashboard(db).attention.find(({ kind }) => kind === 'error')!;
		expect(errors.shown).toEqual([
			expect.objectContaining({ source: 'failing', paused: false }),
			expect.objectContaining({ source: 'broken', paused: true })
		]);
	});

	it('counts the dead links of the new index after a sync', () => {
		expect(dashboard(db).totals.deadLinks).toBe(1);

		const deploy = Number(
			db
				.prepare(
					`INSERT INTO pages (source_id, generation, file, title, content)
					VALUES (5, 1, 'deploy.md', 'Deploy', '')`
				)
				.run().lastInsertRowid
		);
		insertLink(deploy, null, 'fine/gone', true);
		insertLink(deploy, null, 'fine/moved', true);
		db.exec('UPDATE sources SET index_generation = 1 WHERE id = 5');

		expect(dashboard(db).totals.deadLinks).toBe(2);
	});

	it('adds up the figures of all sources and counts the API keys', () => {
		expect(dashboard(db).totals).toEqual({
			sources: 7,
			pages: 2,
			snippets: 3,
			tokens: 105,
			deadLinks: 1,
			apiKeys: 2
		});
	});

	it('groups one item per problem by kind, the most pressing first, each by name, sources that serve nothing before the other errors', () => {
		db.exec(`
			INSERT INTO sources (id, slug, name, git_url, branch, path, last_synced_at)
			VALUES (8, 'auth-copy', 'Auth copy', 'https://git.example.com/auth.git', 'main', 'docs',
				'2026-10-28T10:00:00Z');
		`);
		expect(dashboard(db).attention).toEqual([
			{
				kind: 'error',
				total: 2,
				shown: [
					{
						sourceId: 6,
						source: 'failing',
						name: 'Failing',
						kind: 'error',
						error: 'source path "docs" does not exist in the repository',
						errorKind: 'path',
						neverSynced: true,
						paused: false,
						failingSince: null
					},
					{
						sourceId: 3,
						source: 'broken',
						name: 'Broken',
						kind: 'error',
						error: 'git ls-remote failed',
						errorKind: 'unknown',
						neverSynced: false,
						paused: false,
						failingSince: null
					}
				]
			},
			{
				kind: 'duplicate',
				total: 1,
				shown: [
					{
						sourceId: 1,
						source: 'auth',
						name: 'Auth',
						kind: 'duplicate',
						overlap: 'duplicate',
						other: { sourceId: 8, source: 'auth-copy', name: 'Auth copy' }
					}
				]
			},
			{
				kind: 'warnings',
				total: 1,
				shown: [
					{
						sourceId: 4,
						source: 'noisy',
						name: 'Noisy',
						kind: 'warnings',
						count: 1,
						warnings: ['docs/a.md: skipped, bad front matter']
					}
				]
			},
			{
				kind: 'deadLinks',
				total: 1,
				shown: [{ sourceId: 5, source: 'fine', name: 'Fine', kind: 'deadLinks', count: 1 }]
			},
			{
				kind: 'paused',
				total: 2,
				shown: [
					{ sourceId: 2, source: 'billing', name: 'Billing', kind: 'paused', neverSynced: true },
					{ sourceId: 7, source: 'held', name: 'Held', kind: 'paused', neverSynced: false }
				]
			},
			{
				kind: 'neverSynced',
				total: 1,
				shown: [{ sourceId: 1, source: 'auth', name: 'Auth', kind: 'neverSynced' }]
			}
		]);
	});

	it('groups a paused source with a sync error under errors only, as the source list does', () => {
		db.exec("UPDATE sources SET paused = 1 WHERE slug = 'broken'");
		const sources = sourceStats(db);
		const groups = dashboard(db).attention;

		for (const group of groups.filter(
			(group) => group.kind === 'paused' || group.kind === 'error'
		)) {
			const status = group.kind === 'paused' ? 'paused' : 'error';
			const listed = listPage(
				sources,
				readListParams(
					new URL(`https://grimoire.example/${sourceFilterQuery('status', status)}`),
					SOURCE_LIST
				),
				SOURCE_LIST
			);
			expect(group.total, group.kind).toBe(listed.total);
		}
		const broken = groups
			.flatMap((group) => group.shown)
			.filter((problem) => problem.source === 'broken');
		expect(broken.map((problem) => problem.kind)).toEqual(['error']);
	});

	it('shows the first five of a kind by name and counts the rest', () => {
		const names = ['Gamma', 'alpha', 'Zeta', 'Beta', 'Epsilon', 'delta', 'Eta'];
		const group = groupProblems(
			names.map((name, index) => ({
				sourceId: index,
				source: name.toLowerCase(),
				name,
				kind: 'neverSynced'
			}))
		);
		expect(group).toHaveLength(1);
		expect(group[0].total).toBe(7);
		expect(group[0].shown.map((problem) => problem.name)).toEqual([
			'alpha',
			'Beta',
			'delta',
			'Epsilon',
			'Eta'
		]);
	});

	it('says since when a source fails: from the first failed run after the last good one', () => {
		const since = () => sourceHealth(db).find(({ source }) => source === 'broken')!.failingSince;
		const run = (hour: number, outcome: 'synced' | 'unchanged' | 'failed', error?: string) => {
			const at = new Date(Date.UTC(2026, 9, 30, hour));
			recordSyncRun(db, 3, {
				startedAt: at,
				finishedAt: at,
				outcome,
				commit: null,
				error: error ?? null,
				errorKind: error ? 'unknown' : null
			});
		};
		expect(since()).toBeNull();
		run(1, 'failed', 'no answer');
		run(2, 'synced');
		expect(since()).toBeNull();
		run(3, 'failed', 'no answer');
		run(4, 'failed', 'no answer');
		expect(since()).toBe('2026-10-30T03:00:00.000Z');
		run(5, 'failed', 'access denied');
		expect(since()).toBe('2026-10-30T03:00:00.000Z');
		run(6, 'unchanged');
		run(7, 'failed', 'access denied');
		expect(since()).toBe('2026-10-30T07:00:00.000Z');
	});

	it('shows the first three warnings of a source and counts them all', () => {
		db.exec(`UPDATE sources SET warnings = '["a", "b", "c", "d"]' WHERE slug = 'noisy'`);
		const group = dashboard(db).attention.find(({ kind }) => kind === 'warnings')!;
		expect(group.shown).toEqual([expect.objectContaining({ count: 4, warnings: ['a', 'b', 'c'] })]);
	});

	it('names the other source of each pair a source belongs to', () => {
		db.exec(`
			INSERT INTO sources (id, slug, name, git_url, branch, path)
			VALUES (8, 'auth-copy', 'Auth copy', 'https://git.example.com/auth.git', 'release', 'docs'),
				(9, 'auth-api', 'Auth API', 'https://git.example.com/auth.git', 'main', 'docs/api');
		`);
		expect(overlapsOf(db, 1)).toEqual([
			{ overlap: 'overlap', other: { sourceId: 9, source: 'auth-api', name: 'Auth API' } },
			{ overlap: 'duplicate', other: { sourceId: 8, source: 'auth-copy', name: 'Auth copy' } }
		]);
		expect(overlapsOf(db, 9)).toEqual([
			{ overlap: 'overlap', other: { sourceId: 1, source: 'auth', name: 'Auth' } },
			{ overlap: 'overlap', other: { sourceId: 8, source: 'auth-copy', name: 'Auth copy' } }
		]);
		expect(overlapsOf(db, 5)).toEqual([]);
	});

	it('gives the sync state of every source, healthy ones included', () => {
		expect(
			sourceHealth(db).map(({ source, neverSynced, paused, error, warnings }) => ({
				source,
				neverSynced,
				paused,
				error: error !== null,
				warnings: warnings.length
			}))
		).toEqual([
			{ source: 'auth', neverSynced: true, paused: false, error: false, warnings: 0 },
			{ source: 'billing', neverSynced: true, paused: true, error: false, warnings: 0 },
			{ source: 'broken', neverSynced: false, paused: false, error: true, warnings: 0 },
			{ source: 'failing', neverSynced: true, paused: false, error: true, warnings: 0 },
			{ source: 'fine', neverSynced: false, paused: false, error: false, warnings: 0 },
			{ source: 'held', neverSynced: false, paused: true, error: false, warnings: 0 },
			{ source: 'noisy', neverSynced: false, paused: false, error: false, warnings: 1 }
		]);
	});
});
