<script lang="ts">
	import DateTime from '#lib/components/DateTime.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import SyncError from '#lib/components/SyncError.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageData } from './$types';

	/** The sync runs of a saved source, the latest first. */
	let { data }: { data: PageData & { status: NonNullable<PageData['status']> } } = $props();
</script>

<section class="sheet" aria-labelledby="history">
	<h3 id="history">{m.source_history()}</h3>
	{#if data.status.history.length === 0}
		<p class="muted">{m.source_history_none()}</p>
	{:else}
		<ul>
			{#each data.status.history as run (run.finishedAt)}
				<li>
					<div class="run">
						<span>
							{#if run.runs > 1}
								<DateTime value={run.startedAt} timeZone={data.timeZone} /> –
								<DateTime value={run.finishedAt} timeZone={data.timeZone} />
								<span class="muted">({m.source_history_runs({ runs: run.runs })})</span>
							{:else}
								<DateTime value={run.finishedAt} timeZone={data.timeZone} />
							{/if}
						</span>
						<StatusBadge outcome={run.outcome} />
						{#if run.commit}<code title={run.commit}>{run.commit.slice(0, 12)}</code>{/if}
					</div>
					{#if run.error}<p><SyncError error={run.error} kind={run.errorKind} /></p>{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	ul {
		list-style: none;
	}
	li {
		display: grid;
		gap: var(--s1);
		padding: var(--s2) 0;
		border-top: 1px solid var(--line);
	}
	li:first-child {
		border-top: 0;
	}
	.run {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--s1) var(--s3);
	}
	/* A range of runs breaks between its parts. */
	.run :global(time),
	.muted {
		white-space: nowrap;
	}
</style>
