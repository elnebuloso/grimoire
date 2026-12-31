import { resolve } from '$app/paths';
import type { RunningSyncs } from './source-state.js';

// Often enough to report the end of a sync soon, rarely enough to cost nothing.
const POLL_MS = 2000;

/**
 * Asks every two seconds which syncs are running, and hands each answer to `answered`. Returns the
 * function that stops asking. The question does not keep an idle session alive; a page reload would.
 */
export function pollSyncs(answered: (syncs: RunningSyncs) => void | Promise<void>): () => void {
	const url = resolve('/manage/syncs');
	let stopped = false;
	let timer: ReturnType<typeof setTimeout>;
	// The next question only after the answer: a slow answer would otherwise overlap the next one.
	const ask = async () => {
		const response = await fetch(url).catch(() => undefined);
		// An ended session answers with the login page, not JSON: read as no sync running, it makes
		// the page reload, which leads to the login.
		const syncs: RunningSyncs | undefined = await response?.json().catch(() => ({}));
		if (stopped) return;
		// Without an answer, such as while the server restarts, the next question may get one.
		if (syncs) await answered(syncs);
		if (!stopped) timer = setTimeout(ask, POLL_MS);
	};
	timer = setTimeout(ask, POLL_MS);
	return () => {
		stopped = true;
		clearTimeout(timer);
	};
}
