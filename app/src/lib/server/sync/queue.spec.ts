import { describe, it, expect, vi, afterEach } from 'vitest';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { captureLog } from '../capture-log';
import { createSyncQueue, startPolling, type SyncLanes } from './queue';
import type { SyncResult } from './sync';

/** Lets a test decide when each awaited piece of work finishes. */
function gate() {
	const releases: (() => void)[] = [];
	const wait = () => new Promise<void>((resolve) => releases.push(resolve));
	const releaseAll = async () => {
		while (releases.length > 0) {
			releases.splice(0).forEach((release) => release());
			await flush();
		}
	};
	return { wait, releaseAll, waiting: () => releases.length };
}

/** Lets pending promise callbacks run. */
async function flush() {
	for (let i = 0; i < 10; i++) await Promise.resolve();
}

/**
 * A fake sync with both stages, each waiting on a gate, recording what ran and the highest number
 * of stages of each kind running at once.
 */
function fakeSync() {
	const checks = gate();
	const syncs = gate();
	const started: [number, boolean][] = [];
	const running = { check: 0, sync: 0 };
	const highest = { check: 0, sync: 0 };
	const stage = async (kind: 'check' | 'sync', wait: () => Promise<void>) => {
		running[kind]++;
		highest[kind] = Math.max(highest[kind], running[kind]);
		await wait();
		running[kind]--;
	};
	const run = vi.fn(async (sourceId: number, force: boolean, lanes: SyncLanes) => {
		started.push([sourceId, force]);
		await lanes.check(() => stage('check', checks.wait));
		await lanes.sync(() => stage('sync', syncs.wait));
		return { status: 'synced', commit: `c${sourceId}`, pages: 0, warnings: [] } as SyncResult;
	});
	const finishAll = async () => {
		await flush();
		while (checks.waiting() + syncs.waiting() > 0) {
			await checks.releaseAll();
			await syncs.releaseAll();
			await flush();
		}
	};
	return { run, started, highest, checks, syncs, finishAll };
}

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe('createSyncQueue', () => {
	it('checks up to four sources at once but syncs one at a time', async () => {
		const fake = fakeSync();
		const queue = createSyncQueue(fake.run);
		const results = Array.from({ length: 10 }, (_, i) => queue.request(i + 1));
		await flush();
		expect(fake.checks.waiting()).toBe(4);

		await fake.finishAll();
		await Promise.all(results);
		expect(fake.started).toHaveLength(10);
		expect(fake.highest).toEqual({ check: 4, sync: 1 });
	});

	it('runs once more without forcing after a running sync when asked for a fresh one', async () => {
		const fake = fakeSync();
		const queue = createSyncQueue(fake.run);
		const running = queue.request(1);
		await flush();

		const fresh = queue.request(1, { fresh: true });
		expect(queue.request(1, { fresh: true })).toBe(fresh);
		expect(queue.request(1)).toBe(fresh);
		await fake.finishAll();
		await Promise.all([running, fresh]);

		expect(fake.started).toEqual([
			[1, false],
			[1, false]
		]);
	});

	it('shares the pending sync of a source instead of queueing it twice', async () => {
		const fake = fakeSync();
		const queue = createSyncQueue(fake.run);
		const first = queue.request(1);

		expect(queue.request(1)).toBe(first);
		await fake.finishAll();
		await first;
		expect(fake.run).toHaveBeenCalledTimes(1);
	});

	it('runs a forced sync after a pending unforced one of the same source, never alongside', async () => {
		const fake = fakeSync();
		const queue = createSyncQueue(fake.run);
		const polled = queue.request(1);
		const forced = queue.request(1, { force: true });

		expect(forced).not.toBe(polled);
		expect(queue.request(1, { force: true })).toBe(forced);
		await flush();
		expect(fake.started).toEqual([[1, false]]);

		await fake.finishAll();
		await Promise.all([polled, forced]);
		expect(fake.started).toEqual([
			[1, false],
			[1, true]
		]);
	});

	it('queues one more forced sync behind a running forced one, and no more than one', async () => {
		const fake = fakeSync();
		const queue = createSyncQueue(fake.run);
		const running = queue.request(1, { force: true });
		await flush();
		expect(fake.started).toEqual([[1, true]]);

		// A commit pushed after the running sync checked the branch needs a run of its own.
		const again = queue.request(1, { force: true });
		expect(again).not.toBe(running);
		expect(queue.request(1, { force: true })).toBe(again);
		expect(queue.request(1)).toBe(again);
		await flush();
		expect(fake.started).toEqual([[1, true]]);

		await fake.finishAll();
		await Promise.all([running, again]);
		expect(fake.started).toEqual([
			[1, true],
			[1, true]
		]);
		expect(queue.pendingSources()).toEqual([]);
	});

	it('names the sources with a sync queued or running', async () => {
		const done = gate();
		const queue = createSyncQueue(async () => {
			await done.wait();
			return { status: 'unchanged', commit: 'c' };
		});

		const sync = queue.request(1);
		expect(queue.pendingSources()).toEqual([1]);
		await flush();
		await done.releaseAll();
		await sync;
		expect(queue.pendingSources()).toEqual([]);
	});

	it('cancels the running sync of a source with the one waiting behind it, and no other', async () => {
		const signals: [number, AbortSignal][] = [];
		const queue = createSyncQueue((sourceId, _force, lanes, signal) => {
			signals.push([sourceId, signal]);
			return lanes.sync(
				() =>
					new Promise<SyncResult>((resolve) => {
						if (signal.aborted) resolve({ status: 'cancelled' });
						signal.addEventListener('abort', () => resolve({ status: 'cancelled' }));
						if (sourceId === 2) resolve({ status: 'unchanged', commit: 'c' });
					}),
				signal
			);
		});
		void queue.request(1, { force: true });
		await flush();
		queue.request(1, { force: true }).catch(() => undefined);
		const other = queue.request(2);

		await queue.cancel(1);

		expect(queue.pendingSources()).not.toContain(1);
		expect(await other).toEqual({ status: 'unchanged', commit: 'c' });
		expect(signals.map(([id, signal]) => [id, signal.aborted])).toEqual([
			[1, true],
			[2, false],
			[1, true]
		]);
	});

	it('starts a new run for a sync asked for while a cancelled one ends', async () => {
		const fake = fakeSync();
		const queue = createSyncQueue(fake.run);
		void queue.request(1, { force: true });
		await flush();
		const cancelled = queue.cancel(1);
		const again = queue.request(1, { force: true });

		await fake.finishAll();
		await Promise.all([cancelled, again]);
		expect(fake.run.mock.calls.map((call) => (call as unknown[])[3])).toMatchObject([
			{ aborted: true },
			{ aborted: false }
		]);
	});

	it('keeps going after a sync throws', async () => {
		const run = vi.fn(async (sourceId: number): Promise<SyncResult> => {
			if (sourceId === 1) throw new Error('source 1 does not exist');
			return { status: 'unchanged', commit: 'c' };
		});
		const queue = createSyncQueue(run);

		await expect(queue.request(1)).rejects.toThrow('source 1 does not exist');
		await expect(queue.request(2)).resolves.toMatchObject({ status: 'unchanged' });
		await expect(queue.request(1)).rejects.toThrow();
		expect(run).toHaveBeenCalledTimes(3);
	});
});

describe('startPolling', () => {
	it('queues every source at start and after each interval, until stopped', async () => {
		vi.useFakeTimers();
		const request = vi.fn();
		const stop = startPolling({ requestInBackground: request }, () => [1, 2], 60_000);
		expect(request.mock.calls).toEqual([[1], [2]]);

		vi.advanceTimersByTime(60_000);
		expect(request).toHaveBeenCalledTimes(4);

		stop();
		vi.advanceTimersByTime(60_000);
		expect(request).toHaveBeenCalledTimes(4);
	});

	it('logs a failed sync and a failed listing without stopping', async () => {
		vi.useFakeTimers();
		const output = captureLog();
		const request = vi.fn((sourceId: number) =>
			sourceId === 1
				? Promise.reject(new Error('boom'))
				: Promise.resolve<SyncResult>({ status: 'unchanged', commit: 'c' })
		);
		let listing = 0;
		const listSources = () => {
			if (++listing === 2) throw new Error('database is locked');
			return [1, 2];
		};

		const stop = startPolling(createSyncQueue(request), listSources, 1000);
		await vi.advanceTimersByTimeAsync(2000);
		stop();

		expect(request.mock.calls.map(([id]) => id)).toEqual([1, 2, 1, 2]);
		expect(
			output.lines().map((line) => [line.message, (line.error as { message: string }).message])
		).toEqual([
			['sync of source 1 failed', 'boom'],
			['listing sources to sync failed', 'database is locked'],
			['sync of source 1 failed', 'boom']
		]);
	});
});

describe('startPolling in a process', () => {
	// The server shuts down on SIGTERM by closing its listener and letting the event loop drain;
	// a timer that keeps the loop alive would leave it hanging until it is killed.
	it('does not keep the process alive', () => {
		const queueUrl = pathToFileURL(join(import.meta.dirname, 'queue.ts')).href;
		const script = `
			import { startPolling } from ${JSON.stringify(queueUrl)};
			startPolling({ requestInBackground: () => {} }, () => [1], 60000);
		`;
		const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
			timeout: 10_000
		});
		expect(result.signal).toBeNull();
		expect(result.status).toBe(0);
	}, 15_000);
});
