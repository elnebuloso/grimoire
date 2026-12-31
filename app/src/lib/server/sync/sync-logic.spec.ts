import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { fork } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import {
	saveSource,
	savingChanges,
	setSourcePaused,
	storedSource,
	type SourceForm
} from '../admin/sources';
import { openDatabase } from '../db/schema';
import { createLimiter } from '../limiter';
import { saveSettings } from '../settings';
import { listSchedules, replaceSourceIndex } from '../db/sources';
import { encryptSecret } from '../secret-encryption';
import { headCommit, remoteCommit, sparseClone } from './git';
import { SyncFailure } from './failure';
import { indexPages } from './index-pages';
import type { IndexJob, IndexOutcome } from './index-worker';
import { createSyncQueue, type SyncLanes } from './queue';
import { isDue } from './schedule';
import { freshWorkDirectory, syncSource } from './sync';

// The decisions of a sync around Git and the indexing process, with both replaced; sync.spec.ts
// runs them for real.
vi.mock('./git', async (importOriginal) => ({
	...(await importOriginal<typeof import('./git')>()),
	remoteCommit: vi.fn(),
	sparseClone: vi.fn(async () => {}),
	headCommit: vi.fn()
}));

const indexing = vi.hoisted(() => ({
	/** What the stand-in indexing process does with a job; it answers with the result. */
	run: (() => ({ pages: 0, warnings: [] })) as (job: IndexJob) => IndexOutcome
}));

vi.mock('node:child_process', async (importOriginal) => {
	const { EventEmitter } = await import('node:events');
	return {
		...(await importOriginal<typeof import('node:child_process')>()),
		fork: vi.fn(() => {
			const child = Object.assign(new EventEmitter(), {
				send(job: IndexJob) {
					setImmediate(() => {
						child.emit('message', indexing.run(job));
						child.emit('close', 0, null);
					});
				},
				kill() {}
			});
			return child;
		})
	};
});

const key = Buffer.alloc(32, 7);
// Fixture repositories are local; the server itself never allows them.
const LOCAL = { allowedHosts: [], proxy: false, allowLocal: true };

let root: string;
let work: string;
let db: DatabaseSync;
let source: number;

/** The branch is at `commit` on the remote, and a clone checks it out. */
function branchAt(commit: string) {
	vi.mocked(remoteCommit).mockResolvedValue(commit);
	vi.mocked(headCommit).mockResolvedValue(commit);
}

function rows(sql: string, ...values: (string | number)[]) {
	return db
		.prepare(sql)
		.all(...values)
		.map((row) => ({ ...row }));
}

function addSource(token?: string) {
	return Number(
		db
			.prepare(
				`INSERT INTO sources (slug, name, git_url, branch, path, username, encrypted_token)
				VALUES (?, 'Docs', 'https://git.example.com/auth.git', 'main', 'docs/', 'deploy', ?)`
			)
			.run(`auth-${Math.random().toString(36).slice(2)}`, token ? encryptSecret(token, key) : null)
			.lastInsertRowid
	);
}

/** Writes one page for the job, as the indexing process would. */
function indexOnePage(job: IndexJob): IndexOutcome {
	const index = indexPages({
		pages: [{ file: 'index.md', markdown: '# Home\n\nText.\n', includeWarnings: [] }],
		warnings: [],
		sourcePath: 'docs'
	});
	replaceSourceIndex(db, job.sourceId, { commit: job.commit, ...index });
	return { pages: index.pages.length, warnings: [] };
}

const sync = (
	id = source,
	options: { force?: boolean; lanes?: SyncLanes; signal?: AbortSignal } = {}
) => syncSource(db, id, { key, policy: LOCAL, workDirectory: work, ...options });

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'grimoire-sync-logic-'));
	work = mkdtempSync(join(root, 'work-'));
	// A file, not memory: a sync hands the indexing process the path of the database.
	db = openDatabase(join(root, 'grimoire.db'));
	source = addSource();
	vi.clearAllMocks();
	branchAt('c1');
	indexing.run = indexOnePage;
});

afterEach(() => {
	db.close();
	rmSync(root, { recursive: true, force: true });
});

describe('syncSource', () => {
	it('keeps the last good index and stores the error when the check fails', async () => {
		await sync();
		vi.mocked(remoteCommit).mockRejectedValue(new Error('git ls-remote failed: not found'));

		expect(await sync()).toEqual({
			status: 'failed',
			error: 'git ls-remote failed: not found',
			kind: 'access'
		});
		expect(rows('SELECT count(*) AS n FROM live_pages')).toEqual([{ n: 1 }]);
		expect(rows('SELECT error FROM sources WHERE id = ?', source)).toEqual([
			{ error: 'git ls-remote failed: not found' }
		]);
		expect(readdirSync(work)).toEqual([]);
	});

	it('records when every check started, whether it synced, found nothing new or failed', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		let checkStartedAt = new Date('2026-10-30T08:00:00.000Z');
		// The clock is set where a check starts; the sync stage runs an hour later.
		const lanes: SyncLanes = {
			check: (run) => {
				vi.setSystemTime(checkStartedAt);
				return run();
			},
			sync: (run) => {
				vi.setSystemTime(checkStartedAt.getTime() + 3_600_000);
				return run();
			}
		};
		const checkedAt = () =>
			rows('SELECT last_checked_at FROM sources WHERE id = ?', source)[0].last_checked_at;

		try {
			expect(await sync(source, { lanes })).toMatchObject({ status: 'synced' });
			expect(checkedAt()).toBe('2026-10-30T08:00:00.000Z');

			checkStartedAt = new Date('2026-10-30T09:00:00.000Z');
			expect(await sync(source, { lanes })).toMatchObject({ status: 'unchanged' });
			expect(checkedAt()).toBe('2026-10-30T09:00:00.000Z');

			vi.mocked(remoteCommit).mockRejectedValue(new Error('git ls-remote failed'));
			checkStartedAt = new Date('2026-10-30T10:00:00.000Z');
			expect(await sync(source, { lanes })).toMatchObject({ status: 'failed' });
			expect(checkedAt()).toBe('2026-10-30T10:00:00.000Z');
		} finally {
			vi.useRealTimers();
		}
	});

	it('records the check before the sync stage, so a process dying in it is not due again on restart', async () => {
		let syncStageReached!: () => void;
		const reached = new Promise<void>((resolve) => (syncStageReached = resolve));
		// The sync stage never finishes, as when the process dies in it.
		const lanes: SyncLanes = {
			check: (run) => run(),
			sync: () => {
				syncStageReached();
				return new Promise(() => {});
			}
		};

		void sync(source, { lanes });
		await reached;

		const [schedule] = listSchedules(db);
		expect(schedule.lastCheckedAt).not.toBeNull();
		expect(isDue('0 * * * *', schedule.lastCheckedAt, schedule.lastCheckedAt!, 'UTC')).toBe(false);
	});

	it('records every run in the history of the source', async () => {
		await sync();
		await sync();
		await sync();
		vi.mocked(remoteCommit).mockRejectedValue(new Error('git ls-remote failed'));
		await sync();

		expect(
			rows(
				'SELECT outcome, commit_hash, error, runs FROM sync_runs WHERE source_id = ? ORDER BY id',
				source
			)
		).toEqual([
			{ outcome: 'synced', commit_hash: 'c1', error: null, runs: 1 },
			{ outcome: 'unchanged', commit_hash: 'c1', error: null, runs: 2 },
			{ outcome: 'failed', commit_hash: null, error: 'git ls-remote failed', runs: 1 }
		]);
	});

	describe('cancelled', () => {
		/** Runs a sync that is cancelled while it clones. */
		function cancelWhileCloning(options: { force?: boolean } = {}) {
			const controller = new AbortController();
			vi.mocked(sparseClone).mockImplementationOnce(async () => {
				controller.abort();
				throw new SyncFailure('unreachable', 'git clone failed: no answer within 300 s');
			});
			return sync(source, { ...options, signal: controller.signal });
		}
		const outcomes = () =>
			rows('SELECT outcome, commit_hash, error FROM sync_runs WHERE source_id = ?', source);

		it('keeps the index and stores no error', async () => {
			await sync();
			branchAt('c2');

			expect(await cancelWhileCloning()).toEqual({ status: 'cancelled', commit: 'c2' });

			expect(rows('SELECT last_commit, error FROM sources WHERE id = ?', source)).toEqual([
				{ last_commit: 'c1', error: null }
			]);
			expect(rows('SELECT count(*) AS n FROM live_pages')).toEqual([{ n: 1 }]);
			expect(outcomes().at(-1)).toEqual({ outcome: 'cancelled', commit_hash: 'c2', error: null });
			expect(readdirSync(work)).toEqual([]);
		});

		it('is not started again by the schedule, but by a forced run or a new commit', async () => {
			await cancelWhileCloning();
			// A failed check in between does not bring it back either.
			vi.mocked(remoteCommit).mockRejectedValueOnce(new Error('git ls-remote failed: timeout'));
			await sync();
			expect(await sync()).toEqual({ status: 'unchanged', commit: 'c1' });
			expect(rows('SELECT error FROM sources WHERE id = ?', source)).toEqual([{ error: null }]);
			expect(fork).not.toHaveBeenCalled();

			expect(await sync(source, { force: true })).toMatchObject({ status: 'synced' });
			branchAt('c2');
			await cancelWhileCloning();
			branchAt('c3');
			expect(await sync()).toMatchObject({ status: 'synced', commit: 'c3' });
		});

		it('ends while it waits for the sync slot, without cloning', async () => {
			const controller = new AbortController();
			const limit = createLimiter(1);
			let release!: () => void;
			void limit(() => new Promise<void>((resolve) => (release = resolve)));
			const waiting = sync(source, {
				lanes: { check: (work) => work(), sync: limit },
				signal: controller.signal
			});
			await vi.waitFor(() => expect(remoteCommit).toHaveBeenCalled());
			controller.abort();

			expect(await waiting).toMatchObject({ status: 'cancelled' });
			expect(sparseClone).not.toHaveBeenCalled();
			release();
		});

		it('counts as synced when the new index was live already', async () => {
			const controller = new AbortController();
			indexing.run = (job) => {
				indexOnePage(job);
				controller.abort();
				return { error: 'indexing ended with SIGKILL before it finished', kind: 'aborted' };
			};

			expect(await sync(source, { signal: controller.signal })).toMatchObject({
				status: 'synced',
				commit: 'c1',
				pages: 1
			});
		});
	});

	it('never stores the access token, not even in an error', async () => {
		const token = 'glpat-very-secret-token';
		const withToken = addSource(token);
		const basic = Buffer.from(`deploy:${token}`).toString('base64');
		vi.mocked(remoteCommit).mockRejectedValue(
			new Error(`git ls-remote failed: https://deploy:${token}@git.example.com (Basic ${basic})`)
		);

		expect(await sync(withToken)).toMatchObject({ status: 'failed' });
		const [state] = rows('SELECT error, encrypted_token FROM sources WHERE id = ?', withToken);
		expect(state.error).toMatch(/^git ls-remote failed/);
		expect(state.error).not.toContain(token);
		expect(state.error).not.toContain(basic);
		expect(state.encrypted_token).not.toContain(token);
	});

	it('reports a wrong encryption key as an error of the source', async () => {
		const withToken = addSource('secret');

		expect(
			await syncSource(db, withToken, {
				key: Buffer.alloc(32, 9),
				policy: LOCAL,
				workDirectory: work
			})
		).toMatchObject({
			status: 'failed',
			error: expect.stringMatching(
				/^the stored access token cannot be decrypted with the current key/
			)
		});
		expect(remoteCommit).not.toHaveBeenCalled();
	});

	it('does not index a commit again whose indexing failed, unless forced', async () => {
		indexing.run = () => ({ error: 'no page could be indexed, index.md: skipped', kind: 'noPage' });
		const failed = {
			status: 'failed',
			error: 'no page could be indexed, index.md: skipped',
			kind: 'noPage',
			commit: 'c1'
		};
		expect(await sync()).toEqual(failed);

		indexing.run = indexOnePage;
		expect(await sync()).toEqual(failed);
		expect(rows('SELECT error_kind FROM sync_runs WHERE source_id = ?', source)).toEqual([
			{ error_kind: 'noPage' }
		]);
		expect(fork).toHaveBeenCalledTimes(1);
		expect(
			rows('SELECT outcome, commit_hash, runs FROM sync_runs WHERE source_id = ?', source)
		).toEqual([{ outcome: 'failed', commit_hash: 'c1', runs: 2 }]);

		expect(await sync(source, { force: true })).toMatchObject({ status: 'synced', pages: 1 });
		expect(fork).toHaveBeenCalledTimes(2);
	});

	it('indexes a commit again whose indexing failed for a passing reason', async () => {
		indexing.run = () => ({
			error: 'git sparse-checkout failed: Could not resolve host: git.example.com',
			kind: 'noAddress'
		});
		expect(await sync()).toMatchObject({ status: 'failed', kind: 'noAddress', commit: 'c1' });

		indexing.run = indexOnePage;
		expect(await sync()).toMatchObject({ status: 'synced', commit: 'c1', pages: 1 });
		expect(fork).toHaveBeenCalledTimes(2);
	});

	it('retries a commit at the next check when a forced run failed for a passing reason', async () => {
		indexing.run = () => ({ error: 'indexing took longer than 10 minutes', kind: 'deadline' });
		await sync();
		indexing.run = () => ({
			error: 'git sparse-checkout failed: Could not resolve host: git.example.com',
			kind: 'noAddress'
		});
		expect(await sync(source, { force: true })).toMatchObject({ kind: 'noAddress' });

		indexing.run = indexOnePage;
		expect(await sync()).toMatchObject({ status: 'synced', commit: 'c1' });
	});

	it('keeps a failed commit when the check fails before indexing', async () => {
		indexing.run = () => ({ error: 'indexing took longer than 10 minutes', kind: 'deadline' });
		await sync();
		vi.mocked(remoteCommit).mockRejectedValueOnce(new Error('git ls-remote failed: timeout'));
		await sync();

		expect(rows('SELECT failed_commit FROM sources WHERE id = ?', source)).toEqual([
			{ failed_commit: 'c1' }
		]);
	});

	it('retries a failed commit when a clone failed on the network since', async () => {
		indexing.run = () => ({ error: 'indexing took longer than 10 minutes', kind: 'deadline' });
		await sync();
		vi.mocked(sparseClone).mockRejectedValueOnce(
			new SyncFailure('unreachable', 'git clone failed: Connection timed out')
		);
		expect(await sync(source, { force: true })).toMatchObject({ kind: 'unreachable' });

		indexing.run = indexOnePage;
		expect(await sync()).toMatchObject({ status: 'synced', commit: 'c1' });
	});

	it('does not clone a commit again whose clone timed out, until forced or the branch moves', async () => {
		const timeout = new SyncFailure('unreachable', 'git clone failed: no answer within 300 s');
		vi.mocked(sparseClone).mockRejectedValueOnce(timeout);
		expect(await sync()).toMatchObject({ status: 'failed', kind: 'unreachable' });

		expect(await sync()).toMatchObject({
			status: 'failed',
			kind: 'unreachable',
			error: 'git clone failed: no answer within 300 s',
			commit: 'c1'
		});
		expect(sparseClone).toHaveBeenCalledTimes(1);

		expect(await sync(source, { force: true })).toMatchObject({ status: 'synced' });
		vi.mocked(sparseClone).mockRejectedValueOnce(timeout);
		branchAt('c2');
		await sync();
		branchAt('c3');
		expect(await sync()).toMatchObject({ status: 'synced', commit: 'c3' });
		expect(sparseClone).toHaveBeenCalledTimes(4);
	});

	it('remembers the commit it cloned as failed, not the one the check saw', async () => {
		vi.mocked(remoteCommit).mockResolvedValue('c1');
		vi.mocked(headCommit).mockResolvedValue('c2');
		indexing.run = () => ({ error: 'no page could be indexed, index.md: skipped', kind: 'noPage' });

		expect(await sync()).toMatchObject({ status: 'failed', commit: 'c2' });
		expect(rows('SELECT failed_commit FROM sources WHERE id = ?', source)).toEqual([
			{ failed_commit: 'c2' }
		]);
	});

	it('indexes the next commit after one whose indexing failed', async () => {
		indexing.run = () => ({ error: 'indexing took longer than 10 minutes' });
		await sync();
		indexing.run = indexOnePage;
		branchAt('c2');

		expect(await sync()).toMatchObject({ status: 'synced', commit: 'c2', pages: 1 });
		expect(rows('SELECT error, failed_commit FROM sources WHERE id = ?', source)).toEqual([
			{ error: null, failed_commit: null }
		]);
	});

	describe('settings saved while the source does not sync on its own', () => {
		// The form as the source page sends it for the source `addSource` created.
		const save = (changes: Partial<SourceForm>) => {
			const form: SourceForm = {
				name: 'Docs',
				description: '',
				gitUrl: 'https://git.example.com/auth.git',
				docsUrl: '',
				branch: 'main',
				path: 'docs/',
				exclusions: '',
				schedule: '',
				visibility: 'internal',
				username: 'deploy',
				token: '',
				removeToken: false,
				...changes
			};
			const result = saveSource(
				db,
				key,
				source,
				form,
				savingChanges(storedSource(db, source), form)
			);
			if (result === 'not-found') throw new Error('source not saved');
		};

		// Stored as the form stores it, path normalised, before the first sync.
		beforeEach(() => save({}));

		it('are indexed by the next sync, without a new commit', async () => {
			await sync();
			setSourcePaused(db, source, true);
			save({ path: 'guides/' });
			setSourcePaused(db, source, false);

			expect(await sync()).toMatchObject({ status: 'synced', commit: 'c1' });
			expect(fork).toHaveBeenCalledTimes(2);
		});

		it('are indexed by the next sync once all syncs are resumed', async () => {
			await sync();
			saveSettings(db, { syncsPaused: true });
			save({ branch: 'release' });
			saveSettings(db, { syncsPaused: false });

			expect(await sync()).toMatchObject({ status: 'synced', commit: 'c1' });
		});

		it('retry a commit whose indexing failed with the old settings', async () => {
			indexing.run = () => ({ error: 'indexing took longer than 10 minutes' });
			await sync();
			indexing.run = indexOnePage;
			setSourcePaused(db, source, true);
			save({ exclusions: 'docs/huge/**' });
			setSourcePaused(db, source, false);

			expect(await sync()).toMatchObject({ status: 'synced', commit: 'c1' });
		});

		it('saved while a sync runs are indexed by the next one, not dropped by its result', async () => {
			indexing.run = (job) => {
				setSourcePaused(db, source, true);
				save({ exclusions: 'docs/internal/**' });
				return indexOnePage(job);
			};
			expect(await sync()).toMatchObject({ status: 'synced', commit: 'c1' });
			indexing.run = indexOnePage;

			expect(await sync()).toMatchObject({ status: 'synced', commit: 'c1' });
			expect(fork).toHaveBeenCalledTimes(2);
		});

		it('saved while a failing sync runs retry the commit', async () => {
			indexing.run = () => {
				setSourcePaused(db, source, true);
				save({ exclusions: 'docs/huge/**' });
				return { error: 'indexing took longer than 10 minutes' };
			};
			expect(await sync()).toMatchObject({ status: 'failed', kind: 'deadline' });
			indexing.run = indexOnePage;

			expect(await sync()).toMatchObject({ status: 'synced', commit: 'c1' });
		});

		it('leave the index alone when nothing the index depends on changed', async () => {
			await sync();
			save({ name: 'Auth docs', description: 'How auth works' });

			expect(await sync()).toMatchObject({ status: 'unchanged', commit: 'c1' });
		});
	});
});

describe('freshWorkDirectory', () => {
	it('empties the directory of its database at start and leaves that of another alone', () => {
		const own = freshWorkDirectory(join(root, 'grimoire.db'), root);
		const other = freshWorkDirectory(join(root, 'other.db'), root);
		mkdirSync(join(own, 'grimoire-sync-left'));
		mkdirSync(join(other, 'grimoire-sync-running'));

		expect(freshWorkDirectory(join(root, 'grimoire.db'), root)).toBe(own);
		expect(readdirSync(own)).toEqual([]);
		expect(readdirSync(other)).toEqual(['grimoire-sync-running']);
	});
});

describe('deleting a source while it is queued', () => {
	it('fails its sync and keeps the queue working for the others', async () => {
		const other = addSource();
		const queue = createSyncQueue((id, force, lanes) => sync(id, { force, lanes }));
		db.prepare('DELETE FROM sources WHERE id = ?').run(source);

		const deleted = queue.request(source);
		const kept = queue.request(other);

		await expect(deleted).rejects.toThrow(`source ${source} does not exist`);
		expect(await kept).toMatchObject({ status: 'synced' });
		expect(queue.pendingSources()).toEqual([]);
	});
});
