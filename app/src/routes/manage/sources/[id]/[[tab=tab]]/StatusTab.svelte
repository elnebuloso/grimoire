<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import DateTime from '#lib/components/DateTime.svelte';
	import DescriptionList from '#lib/components/DescriptionList.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import SyncError from '#lib/components/SyncError.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { SyncProgress } from '#lib/server/sync/index-worker.js';
	import type { SourceState } from '#lib/source-state.js';
	import { sourceAddress } from '#lib/source-address.js';
	import { SYNC_FIX } from '#lib/sync-fix.js';
	import type { PageData } from './$types';

	/** How a saved source is doing: what is wrong first, then the facts. */
	let {
		data,
		state,
		progress
	}: {
		data: PageData & {
			source: NonNullable<PageData['source']>;
			status: NonNullable<PageData['status']>;
		};
		state: SourceState;
		progress?: SyncProgress;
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
	<StatusBadge {state} {progress} />
	{#if data.source.paused}
		<p class="muted">{m.source_polling_paused()}</p>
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
	{#if data.status.error}
		<div class="notice alert" role="alert">
			<p><strong>{m.source_sync_fails()}</strong></p>
			<p><SyncError error={data.status.error} kind={data.status.errorKind} /></p>
			{#if data.status.errorKind}
				<p>
					{SYNC_FIX[data.status.errorKind]()}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in sourceAddress() -->
					<a href={sourceAddress(page.url, data.source.id, { tab: 'settings' })}
						>{m.source_fix_in_settings()}</a
					>
				</p>
			{/if}
		</div>
	{/if}
	{#each data.overlaps as { overlap, other } (other.sourceId)}
		<p class="notice warn">
			{overlap === 'duplicate' ? m.source_duplicate_of() : m.source_overlaps_with()}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in sourceAddress() -->
			<a href={sourceAddress(page.url, other.sourceId)}>{other.name}</a>.
			{m.source_found_twice()}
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
	.part {
		display: grid;
		gap: var(--s3);
		min-width: 0;
		padding-top: var(--s4);
		border-top: 1px solid var(--line);
	}
	.notice.alert {
		display: grid;
		gap: var(--s2);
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
