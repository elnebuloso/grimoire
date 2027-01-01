<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import DateTime from '#lib/components/DateTime.svelte';
	import DescriptionList from '#lib/components/DescriptionList.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import SyncFailure from '#lib/components/SyncFailure.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { Overlap } from '#lib/server/admin/duplicates.js';
	import type { SyncProgress } from '#lib/server/sync/index-worker.js';
	import type { SourceState } from '#lib/source-state.js';
	import { listAddress, sourceAddress } from '#lib/source-address.js';
	import { SYNC_FIX_FIELD } from '#lib/sync-fix.js';
	import type { PageData } from './$types';

	/** How a saved source is doing: what can be done, what is wrong, then the facts. */
	let {
		data,
		state,
		overlap,
		progress,
		actions
	}: {
		data: PageData & {
			source: NonNullable<PageData['source']>;
			status: NonNullable<PageData['status']>;
		};
		state: SourceState;
		overlap?: Overlap;
		progress?: SyncProgress;
		/** The buttons for its syncs. */
		actions: Snippet;
	} = $props();
</script>

{#snippet lastCheck()}
	{#if data.status.lastCheckedAt}
		<DateTime value={data.status.lastCheckedAt} timeZone={data.timeZone} />
	{:else}
		{m.never()}
	{/if}
{/snippet}
{#snippet lastSync()}
	{#if data.status.lastSyncedAt}
		<DateTime value={data.status.lastSyncedAt} timeZone={data.timeZone} />
	{:else}
		{m.never()}
	{/if}
{/snippet}
{#snippet commit()}
	{#if data.status.lastCommit}<code title={data.status.lastCommit}
			>{data.status.lastCommit.slice(0, 12)}</code
		>{:else}{m.none()}{/if}
{/snippet}

{#snippet stateOf()}
	<div class="state">
		<StatusBadge {state} {progress} {overlap} warnings={data.status.warnings.length} />
	</div>
	{#if data.source.paused}
		<!-- The notice of a failed sync says it already. -->
		{#if !data.status.error}<p class="muted">{m.source_polling_paused()}</p>{/if}
	{:else if data.syncsPaused}
		<p class="muted">{m.source_polling_all_paused()}</p>
	{/if}
{/snippet}
{#snippet deadLinks()}
	{#if data.status.deadLinks > 0}
		<a href="{resolve('/manage/dead-links')}?source={data.source.id}"
			>{data.status.deadLinks.toLocaleString(getLocale())}</a
		>
	{:else}
		{data.status.deadLinks}
	{/if}
{/snippet}

<section class="sheet" aria-label={m.source_status()}>
	{@render actions()}
	{#if data.status.error}
		<SyncFailure
			error={data.status.error}
			kind={data.status.errorKind}
			lastSyncedAt={data.status.lastSyncedAt}
			paused={data.source.paused}
		>
			{#snippet link()}
				<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved in sourceAddress() -->
				<a
					href={sourceAddress(listAddress(), data.source.id, {
						tab: 'settings',
						field: data.status.errorKind ? SYNC_FIX_FIELD[data.status.errorKind] : undefined
					})}>{m.source_fix_in_settings()}</a
				>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{/snippet}
		</SyncFailure>
	{/if}
	{#each data.overlaps as { overlap, other } (other.sourceId)}
		<p class="notice warn">
			{overlap === 'duplicate' ? m.source_duplicate_of() : m.source_overlaps_with()}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in sourceAddress() -->
			<a href={sourceAddress(listAddress(), other.sourceId)}>{other.name}</a>.
			{m.source_found_twice()}
			{overlap === 'duplicate' ? m.source_duplicate_fix() : m.source_overlap_fix()}
		</p>
	{/each}
	<DescriptionList
		items={[
			[m.source_status(), stateOf],
			[m.source_last_check(), lastCheck],
			[m.source_last_sync(), lastSync],
			[m.pages(), data.status.totals.pages],
			[m.snippets(), data.status.totals.snippets],
			[m.tokens(), data.status.totals.tokens],
			[m.source_indexed_commit(), commit],
			[m.dead_links(), deadLinks]
		]}
	/>
	{#if data.status.warnings.length > 0}
		<div class="part">
			<h3>{m.source_warnings()}</h3>
			<ul class="flagged">
				{#each data.status.warnings as warning, index (index)}
					<li><code>{warning}</code></li>
				{/each}
			</ul>
		</div>
	{/if}
</section>

<style>
	.sheet {
		display: grid;
		gap: var(--s4);
	}
	.state {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s1) var(--s3);
	}
	.part {
		display: grid;
		gap: var(--s3);
		min-width: 0;
		padding-top: var(--s4);
		border-top: 1px solid var(--line);
	}
	.flagged {
		display: grid;
		gap: var(--s2);
		list-style: none;
	}
	.flagged li {
		padding-inline-start: var(--s4);
		border-inline-start: 3px solid var(--attention);
		overflow-wrap: anywhere;
	}
	.flagged code {
		font-size: var(--fs-3);
	}
</style>
