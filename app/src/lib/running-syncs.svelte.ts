import { createContext } from 'svelte';
import { refreshAll } from '$app/navigation';
import { pollSyncs } from './poll-syncs.js';
import type { RunningSyncs } from './source-state.js';

/** The running syncs as the list of sources follows them, for the source open beside it. */
export const [getRunningSyncs, setRunningSyncs] = createContext<() => RunningSyncs>();

/**
 * The running syncs, from what the page `loaded` on, kept up to date while there are any. When one
 * ends, the page data reloads, which brings its outcome. Called while a component initialises.
 */
export function followSyncs(loaded: () => RunningSyncs): () => RunningSyncs {
	let current = $derived(loaded());
	$effect(() => {
		if (Object.keys(loaded()).length === 0) return;
		return pollSyncs(async (syncs) => {
			const ended = Object.keys(current).some((id) => !(id in syncs));
			// The end shows together with the outcome, never before it.
			if (ended) await refreshAll();
			else current = syncs;
		});
	});
	return () => current;
}
