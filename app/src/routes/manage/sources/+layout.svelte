<script lang="ts">
	import { afterNavigate, preloadData } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import SourceActions from '#lib/components/SourceActions.svelte';
	import SourceTable from '#lib/components/SourceTable.svelte';
	import { message, say } from '#lib/message.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { followSyncs, setRunningSyncs } from '#lib/running-syncs.svelte.js';
	import { SOURCE_TABS } from '#lib/source-tabs.js';
	import { listAddress, sourceAddress } from '#lib/source-address.js';
	import { syncOutcome } from '#lib/sync-outcome.js';
	import type { LayoutProps } from './$types';

	/** The list of sources, with the open one beside it in a `Panel`. */
	let { data, children }: LayoutProps = $props();

	const newSource = $derived(sourceAddress(listAddress(), 'new'));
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

	// Followed here once for the list and the open source, so both show the same.
	const syncs = followSyncs(() => page.data.syncs ?? {});
	setRunningSyncs(syncs);

	// The sync last started or cancelled from the menu of a row, until its end is said. An open source
	// says that itself.
	let followed = $state.raw<{ id: number; name: string }>();
	$effect(() => {
		if (open) followed = undefined;
		if (!followed || followed.id in syncs()) return;
		void reportSync(followed);
		followed = undefined;
	});
	async function reportSync({ id, name }: { id: number; name: string }) {
		// Asked of the source, as a filter may have dropped its row with the end of the sync. Its
		// history, which the list never links to: what is loaded here is kept for the next visit.
		const answer = await preloadData(
			resolve('/manage/sources/[id]/[[tab=tab]]', { id: String(id), tab: 'history' })
		);
		if (open || answer.type !== 'loaded' || !answer.data.status) return;
		// Only in place of the message that announced the sync.
		const said = message.current?.text;
		if (said && said !== m.source_sync_started({ name })) return;
		const { text, failed } = syncOutcome(name, answer.data.status, answer.data.unmatchedExclusions);
		say(text, { failed });
	}

	// Closed, the panel gives the focus back to what opened it.
	afterNavigate(({ from, to }) => {
		const closed = from?.params?.id;
		if (!closed || to?.route.id !== '/manage/sources') return;
		const opener = closed === 'new' ? '#new-source' : `tr[data-key="${CSS.escape(closed)}"] a`;
		document.querySelector<HTMLElement>(opener)?.focus();
	});
</script>

<PageHead title={m.sources()} {documentTitle}>
	{#snippet action()}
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
	{/snippet}
</PageHead>

{#if data.syncsPaused}
	<p class="notice warn" role="status">
		{m.syncs_paused_notice()}
		<a href={resolve('/manage/settings')}>{m.syncs_resume_in_settings()}</a>
	</p>
{/if}

<section class="sheet only" aria-label={m.sources()}>
	<SourceTable list={data.sources} syncs={syncs()} timeZone={data.timeZone} beside={open ?? ''}>
		{#snippet name(source)}
			<!-- The list keeps its place, and one step back closes the panel, whatever was open last. -->
			<span data-sveltekit-reset="false" data-sveltekit-replacestate={open ? 'true' : 'false'}>
				<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved in sourceAddress() -->
				<a
					class="name"
					aria-current={open === String(source.id) ? 'true' : undefined}
					title={source.name}
					href={sourceAddress(listAddress(), source.id, {
						tab: source.error ? 'settings' : undefined
					})}>{source.name}</a
				>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</span>
		{/snippet}
		{#snippet actions(source)}
			<SourceActions
				{source}
				sync={{ paused: source.paused, running: source.id in syncs() }}
				onsync={() => (followed = source)}
			/>
		{/snippet}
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
	/* Cut off here, not by its cell, which would cut the focus ring too. */
	.name {
		display: block;
		width: fit-content;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--ink);
		font-weight: 500;
		text-decoration: none;
	}
	/* The whole row opens the source. */
	.name::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.name:hover {
		text-decoration: underline;
	}
</style>
