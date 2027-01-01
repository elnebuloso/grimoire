<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PageHead from '#lib/components/PageHead.svelte';
	import DescriptionList from '#lib/components/DescriptionList.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import AttentionList from '#lib/components/AttentionList.svelte';
	import { followSyncs } from '#lib/running-syncs.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { formatDateTime } from '#lib/time-zone.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const broken = $derived(data.attention.filter(({ kind }) => kind === 'error'));
	const housekeeping = $derived(data.attention.filter(({ kind }) => kind !== 'error'));

	// A source that was never synced may fail its first sync: no all-clear for it.
	const nothingBroken = $derived.by(() => {
		if (data.neverSynced === 0) return m.admin_nothing_broken();
		const waiting = m.overview_not_synced_yet({ count: data.neverSynced });
		return data.neverSynced === data.totals.sources
			? waiting
			: `${m.overview_synced_fine()} ${waiting}`;
	});

	const syncs = followSyncs(() => data.syncs);
	const checks = $derived.by(() => {
		const running = Object.keys(syncs()).length;
		if (running > 0) return m.overview_syncs_running({ count: running });
		if (!data.lastCheck) return m.overview_never_checked();
		return m.overview_last_check({
			time: formatDateTime(data.lastCheck, getLocale(), data.timeZone)
		});
	});
</script>

<PageHead title={m.admin_overview()}>
	<!-- One link whose text changes: its line and the focus on it stay through every sync. -->
	{#if data.totals.sources > 0}
		<a href={resolve('/manage/sources')}>{checks}</a>
	{:else if page.url.searchParams.has('welcome')}
		<!-- Set by the setup, which created the account. -->
		<p>{m.overview_welcome()}</p>
	{/if}
</PageHead>

{#if data.syncsPaused}
	<p class="notice warn" role="status">
		{m.syncs_paused_notice()}
		<a href={resolve('/manage/settings')}>{m.syncs_resume_in_settings()}</a>
	</p>
{/if}

<!-- In the page all the time: it speaks when the number of failing sources changes. -->
<p class="sr-only" role="status">
	{#if data.totals.sources > 0}
		{broken.length > 0 ? m.attention_group_error({ count: broken[0].total }) : nothingBroken}
	{/if}
</p>

{#if data.totals.sources === 0}
	<EmptyState
		text={m.overview_no_sources()}
		action={{
			href: resolve('/manage/sources/[id]/[[tab=tab]]', { id: 'new' }),
			label: m.source_new()
		}}
	/>
{:else}
	<div class="split">
		<div class="problems">
			<section class="sheet" aria-labelledby="attention">
				<h2 id="attention">
					{broken.length > 0 ? m.admin_attention() : m.overview_sync_errors()}
				</h2>
				{#if data.attention.length === 0}
					<p class="muted">{m.admin_all_fine()}</p>
				{:else if broken.length === 0}
					<p class="muted">{nothingBroken}</p>
				{:else}
					<AttentionList groups={broken} timeZone={data.timeZone} />
				{/if}
			</section>
			{#if housekeeping.length > 0}
				<section class="sheet" aria-labelledby="housekeeping">
					<h2 id="housekeeping">{m.admin_housekeeping()}</h2>
					<AttentionList groups={housekeeping} timeZone={data.timeZone} />
				</section>
			{/if}
		</div>
		<section class="sheet" aria-labelledby="overview">
			<h2 id="overview">{m.admin_totals()}</h2>
			<DescriptionList
				numbers
				items={[
					[m.sources(), data.totals.sources, resolve('/manage/sources')],
					[m.pages(), data.totals.pages],
					[m.snippets(), data.totals.snippets],
					[m.tokens(), data.totals.tokens],
					[m.dead_links(), data.totals.deadLinks, resolve('/manage/dead-links')],
					[m.missed_title(), data.missedQueries, resolve('/manage/missed-queries')],
					[m.api_keys(), data.totals.apiKeys, resolve('/manage/api-keys')]
				]}
			/>
		</section>
	</div>
{/if}

<style>
	.problems {
		display: grid;
		align-content: start;
		gap: var(--s6);
	}
	/* The problems lead; the totals sit beside them. */
	.split {
		display: grid;
		gap: var(--s5);
	}
	@media (min-width: 64rem) {
		.split {
			grid-template-columns: minmax(0, 1fr) 19rem;
		}
	}
</style>
