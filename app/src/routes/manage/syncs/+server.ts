import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { runningSyncs } from '#lib/server/sync/index.js';

/** The syncs queued or running; the pages that show the state of sources poll it. */
export const GET: RequestHandler = () => json(runningSyncs());
