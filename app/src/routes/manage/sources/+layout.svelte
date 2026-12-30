<script lang="ts">
	import { afterNavigate, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import SourceActions from '#lib/components/SourceActions.svelte';
	import SourceTable from '#lib/components/SourceTable.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { SOURCE_TABS } from '#lib/source-tabs.js';
	import { sourceAddress } from '#lib/source-address.js';
	import { pollSyncEnd } from './[id]/[[tab=tab]]/sync-poll';
	import type { LayoutProps } from './$types';

	/** The list of sources, with the open one beside it in a `Panel`. */
	let { data, children }: LayoutProps = $props();

	const newSource = $derived(sourceAddress(page.url, 'new'));
	const open = $derived(page.params.id);
	// Set here for the open source too: the title goes back with it when the panel closes.
	const documentTitle = $derived.by(() => {
		const { source, preview, tab } = page.data;
		if (!source) return open ? m.source_new() : m.sources();
		const shown = preview
			? m.source_preview_title({ file: preview.file })
			: SOURCE_TABS[tab as keyof typeof SOURCE_TABS]();
		return `${shown} · ${source.name}`;
	});

	// Only the list reloads: the open source follows its own sync and says how it ended.
	$effect(() => {
		const stops = data.sources.rows
			.filter((source) => source.syncing)
			.map((source) => pollSyncEnd(source.id, () => void invalidate('app:sources')));
		return () => stops.forEach((stop) => stop());
	});

	// Closed, the panel gives the focus back to what opened it.
	afterNavigate(({ from, to }) => {
		const closed = from?.params?.id;
		if (!closed || to?.route.id !== '/manage/sources') return;
		const opener = closed === 'new' ? '#new-source' : `tr[data-key="${CSS.escape(closed)}"] a`;
		document.querySelector<HTMLElement>(opener)?.focus();
	});
</script>

<PageHead title={m.sources()} {documentTitle} />

<section class="sheet" aria-labelledby="sources">
	<div class="sheet-head">
		<h2 id="sources">{m.all_sources_link()}</h2>
		<!-- An empty instance offers it in the empty list instead. -->
		{#if data.sources.total > 0 || data.filtered}
			<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved in sourceAddress() -->
			<a
				class="button primary"
				id="new-source"
				href={newSource}
				data-sveltekit-reset="false"
				data-sveltekit-replacestate={open ? 'true' : 'false'}>{m.source_new()}</a
			>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{/if}
	</div>
	<SourceTable list={data.sources} timeZone={data.timeZone} beside={open ?? ''}>
		{#snippet name(source)}
			<!-- The list keeps its place, and one step back closes the panel, whatever was open last. -->
			<span data-sveltekit-reset="false" data-sveltekit-replacestate={open ? 'true' : 'false'}>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in sourceAddress() -->
				<a class="name" href={sourceAddress(page.url, source.id, { tab: 'settings' })}
					>{source.name}</a
				>
			</span>
		{/snippet}
		{#snippet actions(source)}<SourceActions {source} />{/snippet}
		{#snippet empty()}
			{#if data.filtered}
				<p class="muted">{m.list_no_match()}</p>
			{:else}
				<EmptyState text={m.no_sources_yet()} action={{ href: newSource, label: m.source_new() }} />
			{/if}
		{/snippet}
	</SourceTable>
</section>

{@render children()}

<style>
	.name {
		color: var(--ink);
		font-weight: 500;
		text-decoration: none;
	}
	.name:hover {
		text-decoration: underline;
	}
</style>
