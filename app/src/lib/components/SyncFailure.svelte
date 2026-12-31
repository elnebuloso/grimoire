<script lang="ts">
	import type { Snippet } from 'svelte';
	import SyncError from './SyncError.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { SYNC_FIX } from '#lib/sync-fix.js';
	import type { SyncErrorKind } from '#lib/server/sync/error-kind.js';

	/** The notice of an open source whose sync fails: what agents get meanwhile, why, and the fix. */
	let {
		error,
		kind,
		lastSyncedAt,
		paused,
		link,
		action
	}: {
		error: string;
		kind: SyncErrorKind | null;
		lastSyncedAt: string | null;
		/** Whether its automatic sync is paused, so nothing tries again by itself. */
		paused: boolean;
		/** Follows the fix, to where it is done. */
		link?: Snippet;
		/** The button that tries again, where none stands beside the notice. */
		action?: Snippet;
	} = $props();
</script>

<div class="notice alert" role="alert">
	<p>
		<strong>{m.source_sync_fails()}</strong>
		{lastSyncedAt ? m.source_failing_served() : m.source_failing_nothing()}
		{#if paused}{m.source_polling_paused()}{/if}
	</p>
	<p><SyncError {error} {kind} /></p>
	{#if kind}<p>{SYNC_FIX[kind]()} {@render link?.()}</p>{/if}
	{@render action?.()}
</div>

<style>
	.notice {
		display: grid;
		gap: var(--s2);
	}
</style>
