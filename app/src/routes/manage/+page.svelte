<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHead from '#lib/components/PageHead.svelte';
	import DescriptionList from '#lib/components/DescriptionList.svelte';
	import AttentionList from '#lib/components/AttentionList.svelte';
	import { followSyncs } from '#lib/running-syncs.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { formatDateTime } from '#lib/time-zone.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const broken = $derived(data.attention.filter(({ kind }) => kind === 'error'));
	const housekeeping = $derived(data.attention.filter(({ kind }) => kind !== 'error'));

	const syncs = followSyncs(() => data.syncs);
	const checks = $derived.by(() => {
		const running = Object.keys(syncs()).length;
		if (running > 0) return m.overview_syncs_running({ count: running });
		if (!data.lastCheck) return m.overview_never_checked();
		return m.overview_last_check({
			time: formatDateTime(data.lastCheck, getLocale(), data.timeZone)
		});
	});

	const count = (value: number) => value.toLocaleString(getLocale());
</script>

<PageHead title={m.admin_overview()}>
	<!-- One link whose text changes: its line and the focus on it stay through every sync. -->
	{#if data.totals.sources > 0}<a href={resolve('/manage/sources')}>{checks}</a>{/if}
</PageHead>

{#if data.syncsPaused}
	<p class="notice warn" role="status">
		{m.syncs_paused_notice()}
		<a href={resolve('/manage/settings')}>{m.settings_title()}</a>
	</p>
{/if}

<!-- In the page all the time: it speaks when the number of failing sources changes. -->
<p class="sr-only" role="status">
	{broken.length > 0
		? m.attention_group_error({ count: broken[0].total })
		: m.admin_nothing_broken()}
</p>

{#snippet deadLinks()}
	<a
		href={resolve('/manage/dead-links')}
		aria-label={data.totals.deadLinks === 1
			? m.admin_dead_link()
			: m.admin_dead_links({ count: count(data.totals.deadLinks) })}
		>{count(data.totals.deadLinks)}</a
	>
{/snippet}

<div class="split">
	<div class="problems">
		<section class="sheet" aria-labelledby="attention">
			<h2 id="attention">{m.admin_attention()}</h2>
			{#if data.totals.sources === 0}
				<p class="muted">
					{m.no_sources_yet()}
					<a href={resolve('/manage/sources/[id]/[[tab=tab]]', { id: 'new' })}>{m.source_new()}</a>
				</p>
			{:else if data.attention.length === 0}
				<p class="muted">{m.admin_all_fine()}</p>
			{:else if broken.length === 0}
				<p class="muted">{m.admin_nothing_broken()}</p>
			{:else}
				<AttentionList groups={broken} />
			{/if}
		</section>
		{#if housekeeping.length > 0}
			<section class="sheet" aria-labelledby="housekeeping">
				<h2 id="housekeeping">{m.admin_housekeeping()}</h2>
				<AttentionList groups={housekeeping} />
			</section>
		{/if}
	</div>
	<section class="sheet" aria-labelledby="overview">
		<h2 id="overview">{m.admin_totals()}</h2>
		<DescriptionList
			numbers
			items={[
				[m.sources(), data.totals.sources],
				[m.pages(), data.totals.pages],
				[m.snippets(), data.totals.snippets],
				[m.tokens(), data.totals.tokens],
				[m.dead_links(), deadLinks],
				[m.api_keys(), data.totals.apiKeys]
			]}
		/>
	</section>
</div>

<style>
	.problems {
		display: grid;
		align-content: start;
		gap: var(--s6);
	}
	/* The problems lead; the totals sit beside them, and both sheets end on one line. */
	.split {
		display: grid;
		gap: var(--s5);
		align-items: start;
	}
	@media (min-width: 64rem) {
		.split {
			grid-template-columns: minmax(0, 1fr) 19rem;
			align-items: stretch;
		}
	}
</style>
