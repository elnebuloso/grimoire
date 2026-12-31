<script lang="ts" module>
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { Overlap } from '#lib/server/admin/duplicates.js';
	import type { SyncProgress } from '#lib/server/sync/index-worker.js';
	import type { RunOutcome, SourceState } from '#lib/source-state.js';

	/** The word for the state of a source, the only place that names them. */
	export const WORDS: Record<SourceState, () => string> = {
		syncing: m.source_syncing,
		error: m.source_state_error,
		paused: m.state_paused,
		never: m.not_synced,
		synced: m.source_state_ok
	};

	const OUTCOME_WORDS: Record<RunOutcome, () => string> = {
		synced: m.source_history_synced,
		unchanged: m.source_history_unchanged,
		failed: m.source_history_failed,
		cancelled: m.source_history_cancelled
	};
</script>

<script lang="ts">
	/**
	 * The state of a source, with the pages done while it syncs, or the outcome of one of its syncs.
	 * `short` says the progress in percent, for a list. What else is wrong with the source stands beside
	 * its state, and in place of "ok".
	 */
	let props:
		| {
				state: SourceState;
				progress?: SyncProgress | null;
				short?: boolean;
				/** Whether another source holds the same documentation, or some of it. */
				overlap?: Overlap;
				/** How many warnings the last sync left. */
				warnings?: number;
		  }
		| { outcome: RunOutcome } = $props();

	const OVERLAP_MARKS: Record<Overlap, () => string> = {
		duplicate: m.source_mark_duplicate,
		overlap: m.source_mark_overlap
	};

	const count = (value: number) => value.toLocaleString(getLocale());
	const syncing = ({ done, total }: SyncProgress, short = false) =>
		short
			? m.source_syncing_share({
					percent: (done / total).toLocaleString(getLocale(), { style: 'percent' })
				})
			: m.source_syncing_pages({ done: count(done), total: count(total) });
</script>

{#if 'state' in props}
	{#if props.state !== 'synced' || !(props.overlap || props.warnings)}
		<span class="badge {props.state}"
			>{props.state === 'syncing' && props.progress
				? syncing(props.progress, props.short)
				: WORDS[props.state]()}</span
		>
	{/if}
	{#if props.overlap}<span class="badge mark">{OVERLAP_MARKS[props.overlap]()}</span>{/if}
	{#if props.warnings}
		<span class="badge mark">{m.source_mark_warnings({ count: props.warnings })}</span>
	{/if}
{:else}
	<span class="badge {props.outcome}">{OUTCOME_WORDS[props.outcome]()}</span>
{/if}

<style>
	.badge {
		display: inline-block;
		color: var(--muted);
		border-radius: var(--r-mark);
		font-size: var(--fs-3);
		font-weight: 500;
		white-space: nowrap;
	}
	.error,
	.failed,
	.paused {
		padding: 0 var(--s2);
		font-weight: 600;
	}
	.error,
	.failed {
		color: var(--error);
		background: var(--error-well);
	}
	/* So that an error is not told by its colour alone; its word is what a screen reader says. */
	.error::before,
	.failed::before {
		content: '! ' / '';
	}
	.paused {
		color: var(--attention);
		background: var(--attention-well);
	}
	.mark {
		color: var(--attention);
	}
	.syncing {
		color: var(--link);
	}
</style>
