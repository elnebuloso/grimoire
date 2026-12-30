<script lang="ts">
	import { page } from '$app/state';
	import { sourceAddress } from '#lib/source-address.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageSummary } from '#lib/server/admin/status.js';
	import TextField from './TextField.svelte';

	/** The pages of a source, each linked to its preview on the source page, with a filter. */
	let { pages, sourceId }: { pages: PageSummary[]; sourceId: number } = $props();

	let filter = $state('');

	const shown = $derived.by(() => {
		const words = filter.trim().toLowerCase();
		if (!words) return pages;
		return pages.filter((entry) => `${entry.file}\n${entry.title}`.toLowerCase().includes(words));
	});
</script>

<div>
	<TextField
		label={m.pages_filter()}
		type="search"
		value={filter}
		oninput={(event) => (filter = event.currentTarget.value)}
	/>
	{#if shown.length === 0}
		<p>{m.pages_filter_none()}</p>
	{:else}
		<ul>
			{#each shown as entry (entry.file)}
				<li>
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in sourceAddress() -->
					<a href={sourceAddress(page.url, sourceId, { tab: 'pages', preview: entry.file })}
						>{entry.file}</a
					>
					–
					<span class="muted"
						>{m.source_page_line({
							title: entry.title,
							snippets: entry.snippets,
							tokens: entry.tokens
						})}</span
					>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	div {
		display: grid;
		gap: var(--s3);
		min-width: 0;
	}
	ul {
		list-style: none;
	}
	li {
		padding: var(--s2) 0;
		border-top: 1px solid var(--line);
		overflow-wrap: anywhere;
	}
	li:first-child {
		border-top: 0;
	}
	a {
		font-family: var(--mono);
		font-size: var(--fs-4);
	}
</style>
