import { createContext, tick } from 'svelte';
import { refreshAll } from '$app/navigation';
import { page } from '$app/state';
import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import { clearMessage, message, say } from './message.svelte.js';
import { pollSyncs } from './poll-syncs.js';
import { REFRESH_COOKIE } from './refresh-cookie.js';
import type { RunningSyncs } from './source-state.js';
import { formatDateTime } from './time-zone.js';

/** The running syncs as the list of sources follows them, for the source open beside it. */
export const [getRunningSyncs, setRunningSyncs] = createContext<() => RunningSyncs>();

/**
 * The running syncs, from what the page `loaded` on, kept up to date. The page data reloads when a
 * sync ends, which brings its outcome, and every minute, all while the tab is in view and the
 * server answers; once it does not, a message below the page's title says so. Called while a
 * component initialises.
 */
export function followSyncs(loaded: () => RunningSyncs): () => RunningSyncs {
	let current = $derived(loaded());
	$effect(() => {
		let reported: string | undefined;
		const withdraw = () => {
			if (reported && message.current?.text === reported) clearMessage();
			reported = undefined;
		};
		const stop = pollSyncs(loaded(), {
			async answered(syncs, stale) {
				// Before the refresh: the outcome of a sync is said where the last message stands.
				withdraw();
				// The end shows together with the outcome, never before it.
				if (stale) await refresh();
				else current = syncs;
			},
			unanswered(since) {
				const time = formatDateTime(since.toISOString(), getLocale(), page.data.timeZone);
				reported = m.syncs_unanswered({ time });
				say(reported, { failed: true });
			}
		});
		return () => {
			stop();
			withdraw();
		};
	});
	return () => current;
}

/** Reloads the page data without counting as activity of the user, and without losing the focus. */
async function refresh() {
	const focused = document.activeElement;
	const cookie = `${REFRESH_COOKIE}=1; path=/; samesite=strict`;
	document.cookie = `${cookie}; max-age=10`;
	try {
		await refreshAll();
	} finally {
		document.cookie = `${cookie}; max-age=0`;
	}
	await tick();
	if (focused?.isConnected || document.activeElement !== document.body) return;
	// What had it is gone, such as the row of a repaired source: reading goes on at the title.
	const title =
		document.querySelector<HTMLElement>('[data-panel] h2') ??
		document.querySelector<HTMLElement>('h1');
	title?.focus({ preventScroll: true });
}
