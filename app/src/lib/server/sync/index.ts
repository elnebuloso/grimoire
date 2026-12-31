import {
	GIT_ALLOWED_HOSTS,
	INCLUDE_URL_ALLOW,
	INDEXING_DEADLINE_MINUTES,
	SYNC_SCHEDULE,
	ENCRYPTION_KEY,
	DATABASE_PATH,
	TZ
} from '$app/env/private';
import { database } from '../db';
import { listSchedules, recordSyncError } from '../db/sources';
import { createSyncQueue, startPolling } from './queue';
import type { RunningSyncs } from '#lib/source-state.js';
import type { SyncProgress } from './index-worker';
import { isDue } from './schedule';
import { freshWorkDirectory, syncSource } from './sync';
import { log } from '../log';
import { connectionPolicy, refusedSources } from './connection-policy';

// How late a scheduled check may start at most; listing 200 sources this often costs nothing.
const TICK_MS = 15_000;

let workDirectory: string | undefined;

const progress = new Map<number, SyncProgress>();

const queue = createSyncQueue((sourceId, force, lanes, signal) =>
	syncSource(database(), sourceId, {
		workDirectory,
		key: ENCRYPTION_KEY.sourceTokens,
		policy: connectionPolicy(GIT_ALLOWED_HOSTS),
		force,
		lanes,
		signal,
		allowedIncludeOrigins: INCLUDE_URL_ALLOW,
		indexingDeadlineMs: INDEXING_DEADLINE_MINUTES * 60_000,
		onProgress: (pages) => progress.set(sourceId, pages)
	}).finally(() => progress.delete(sourceId))
);

/** Queues a sync of one source without waiting for it, e.g. after saving it or "sync now". */
export const requestSyncInBackground = queue.requestInBackground;

export const cancelSync = queue.cancel;

/** The syncs queued or running by source, each with its progress once it parses pages. */
export function runningSyncs(): RunningSyncs {
	return Object.fromEntries(queue.pendingSources().map((id) => [id, progress.get(id) ?? null]));
}

/** Checks every source whenever its schedule – its own, or `SYNC_SCHEDULE` – says so. */
export function startSyncPolling(): () => void {
	workDirectory = freshWorkDirectory(DATABASE_PATH);
	return startPolling(queue, dueSources, TICK_MS);
}

function dueSources(): number[] {
	const db = database();
	const now = new Date();
	return listSchedules(db)
		.filter(({ id, schedule, lastCheckedAt }) => {
			try {
				return isDue(schedule ?? SYNC_SCHEDULE, lastCheckedAt, now, TZ);
			} catch (error) {
				recordSyncError(db, id, { message: (error as Error).message, kind: 'unknown' });
				return false;
			}
		})
		.map(({ id }) => id);
}

/**
 * Logs every source whose Git host the server may not connect to, such as an internal one not in
 * `GIT_ALLOWED_HOSTS` after an update: its syncs fail from now on. Not awaited by the start.
 */
export async function logRefusedSources(): Promise<void> {
	for (const { slug, reason } of await refusedSources(
		database(),
		connectionPolicy(GIT_ALLOWED_HOSTS)
	)) {
		log.warn(`source ${slug} cannot sync: ${reason}`);
	}
}
