// With its extension: a test runs this file in a child process with plain node.
import { createLimiter, type Limiter } from '../limiter.ts';
import { log } from '../log.ts';
import type { SyncResult } from './sync';

/**
 * Where the stages of a sync run: `check` asks the Git server whether the branch moved and only
 * waits on the network; `sync` clones, indexes and writes, which costs disk, CPU and the single
 * database write lock.
 */
export interface SyncLanes {
	check: Limiter;
	sync: Limiter;
}

export type RunSync = (
	sourceId: number,
	force: boolean,
	lanes: SyncLanes,
	signal: AbortSignal
) => Promise<SyncResult>;

interface Job {
	promise: Promise<SyncResult>;
	force: boolean;
	started: () => boolean;
	/** Shared by the runs of a source that wait for each other, so a cancel ends all of them. */
	controller: AbortController;
}

// Enough to check 200 sources well within a polling interval without flooding a Git server.
const PARALLEL_CHECKS = 4;

/**
 * Runs syncs with checks of several sources in parallel and the expensive stage one at a time.
 * The same source is never synced twice at once.
 */
export function createSyncQueue(run: RunSync, { parallelChecks = PARALLEL_CHECKS } = {}) {
	const lanes: SyncLanes = { check: createLimiter(parallelChecks), sync: createLimiter(1) };
	const pending = new Map<number, Job>();

	/**
	 * Queues a sync of one source. While one is waiting, its result is shared – unless this request
	 * forces a sync and the waiting one does not, so "sync now" is never swallowed. A running sync
	 * is shared only with unforced requests: a forced one queues the next run, since the running
	 * one may have checked the branch before the commit the admin wants. `fresh` does the same
	 * without forcing a full index: the running sync read the settings before a save, such as a new
	 * access token. The new run starts after the one before it, so no source has more than one run
	 * waiting. A forced or fresh request never joins a cancelled run.
	 */
	function request(sourceId: number, { force = false, fresh = false } = {}): Promise<SyncResult> {
		const pendingJob = pending.get(sourceId);
		// A run that has not started reads the settings when it does.
		const cancelled = pendingJob?.controller.signal.aborted;
		if (pendingJob && !cancelled && !pendingJob.started() && (!force || pendingJob.force)) {
			return pendingJob.promise;
		}
		if (pendingJob && !force && !fresh) return pendingJob.promise;

		const previous = pendingJob ? pendingJob.promise.catch(() => undefined) : Promise.resolve();
		const controller = pendingJob && !cancelled ? pendingJob.controller : new AbortController();
		let started = false;
		const promise = previous.then(() => {
			started = true;
			return run(sourceId, force, lanes, controller.signal);
		});
		const job: Job = { promise, force, started: () => started, controller };
		pending.set(sourceId, job);
		promise
			.finally(() => {
				if (pending.get(sourceId) === job) pending.delete(sourceId);
			})
			.catch(() => undefined);
		return promise;
	}

	/** Queues a sync without waiting for it; a failure ends up in the log. */
	function requestInBackground(
		sourceId: number,
		options: { force?: boolean; fresh?: boolean } = {}
	): void {
		request(sourceId, options).catch((error: Error) => {
			log.error({ err: error }, `sync of source ${sourceId} failed`);
		});
	}

	/** Cancels the syncs of a source, queued and running, and waits until they have ended. */
	async function cancel(sourceId: number): Promise<void> {
		const job = pending.get(sourceId);
		if (!job) return;
		job.controller.abort();
		await job.promise.catch(() => undefined);
	}

	/** The sources with a sync queued or running. */
	function pendingSources(): number[] {
		return [...pending.keys()];
	}

	return { request, requestInBackground, cancel, pendingSources };
}

export type SyncQueue = ReturnType<typeof createSyncQueue>;

/** Queues every source now and then every `intervalMs`; returns a function that stops polling. */
export function startPolling(
	queue: Pick<SyncQueue, 'requestInBackground'>,
	listSources: () => number[],
	intervalMs: number
): () => void {
	const poll = () => {
		let sourceIds: number[];
		try {
			sourceIds = listSources();
		} catch (error) {
			// Thrown from a timer it would end the process; the next round tries again.
			log.error({ err: error }, 'listing sources to sync failed');
			return;
		}
		for (const sourceId of sourceIds) queue.requestInBackground(sourceId);
	};
	poll();
	// Unreferenced, so a shutdown can finish: the server exits once its listener is closed and the
	// running sync is done, instead of waiting for a timer that never ends.
	const timer = setInterval(poll, intervalMs).unref();
	return () => clearInterval(timer);
}
