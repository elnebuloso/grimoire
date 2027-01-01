<script lang="ts">
	import { afterNavigate, snapshot } from '$app/navigation';
	import PageList from '#lib/components/PageList.svelte';
	import { listAddress, sourceAddress } from '#lib/source-address.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageData } from './$types';

	/** The pages of a saved source, or the preview of one of them as agents read it. */
	let {
		data
	}: {
		data: PageData & {
			source: NonNullable<PageData['source']>;
			status: NonNullable<PageData['status']>;
		};
	} = $props();

	// Kept here, as a preview takes the place of the list, and for the way back from another page.
	let filter = $state('');
	snapshot({ id: 'pages-filter', capture: () => filter, restore: (value) => (filter = value) });

	let heading = $state<HTMLHeadingElement>();

	// The list and a preview take each other's place, and with it the link that had the focus. Reading
	// goes on at the title of the preview, and back in the list at the page left.
	afterNavigate(({ from, to }) => {
		if (!from || from.params?.id !== to?.params?.id) return;
		const left = from.url.searchParams.get('preview');
		const shown = data.preview?.file;
		if (shown === (left ?? undefined)) return;
		const link =
			left && !shown
				? document.querySelector<HTMLElement>(`a[data-file="${CSS.escape(left)}"]`)
				: undefined;
		(link ?? heading)?.focus();
	});
</script>

{#snippet toStatus()}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in sourceAddress() -->
	<a href={sourceAddress(listAddress(), data.source.id)}>{m.source_go_to_status()}</a>
{/snippet}

<section class="sheet" aria-labelledby="pages">
	{#if data.preview}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in sourceAddress() -->
		<a class="back" href={sourceAddress(listAddress(), data.source.id, { tab: 'pages' })}
			>{m.source_all_pages()}</a
		>
		<h3 id="pages" tabindex="-1" bind:this={heading}>
			{m.source_preview_title({ file: data.preview.file })}
		</h3>
		{#if data.preview.snippets?.length === 0}
			<p class="notice warn">{m.source_preview_no_snippets({ name: data.instanceTitle })}</p>
		{:else if data.preview.snippets}
			<p>
				{m.source_preview_intro_before()} <code>read</code>
				{m.source_preview_intro_after()}
			</p>
			<ol class="snippets">
				{#each data.preview.snippets as snippet, index (index)}
					<li>
						<h4>{snippet.titlePath.join(' › ')}</h4>
						<p class="hint">
							<code>{snippet.id}</code> – {m.source_preview_snippet_tokens({
								tokens: snippet.tokens
							})}
						</p>
						<pre>{snippet.markdown}</pre>
					</li>
				{/each}
			</ol>
		{:else}
			<p class="notice warn">{m.source_preview_missing({ file: data.preview.file })}</p>
		{/if}
	{:else}
		<h3 id="pages" tabindex="-1" bind:this={heading}>{m.pages()}</h3>
		{#if data.status.pages.length === 0}
			<p class="muted">
				{#if data.status.error}
					{m.source_pages_none_failing()}
					{@render toStatus()}
				{:else if data.source.paused || data.syncsPaused}
					{m.source_pages_none_paused()}
					{@render toStatus()}
				{:else}
					{m.source_pages_none()}
				{/if}
			</p>
		{:else}
			<PageList pages={data.status.pages} sourceId={data.source.id} bind:filter />
		{/if}
	{/if}
</section>

<style>
	.sheet {
		display: grid;
		gap: var(--s4);
	}
	/* Focused by a script to start reading here. */
	h3:focus {
		outline: none;
	}
	.back {
		justify-self: start;
		font-size: var(--fs-5);
	}
	.hint {
		color: var(--muted);
		font-size: var(--fs-3);
	}
	.snippets {
		display: grid;
		gap: var(--s5);
		list-style: none;
		counter-reset: snippet;
	}
	.snippets li {
		display: grid;
		gap: var(--s2);
		counter-increment: snippet;
	}
	/* The usual ground of code is hardly told from that of the panel. */
	.snippets pre {
		background: var(--page);
	}
	.snippets h4::before {
		content: counter(snippet) '  ';
		color: var(--muted);
		font-family: var(--mono);
		font-weight: 400;
	}
</style>
