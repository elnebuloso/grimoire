<script lang="ts" module>
	import { m } from '#lib/paraglide/messages.js';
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
		failed: m.source_history_failed
	};
</script>

<script lang="ts">
	/** The state of a source, or the outcome of one of its syncs. */
	let props: { state: SourceState } | { outcome: RunOutcome } = $props();
</script>

{#if 'state' in props}
	<span class="badge {props.state}">{WORDS[props.state]()}</span>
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
	.syncing {
		color: var(--link);
	}
</style>
