<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';

	/** The sources a key reads: all of them, or the first few by slug and the rest on request. */
	let {
		sources,
		names = false,
		label
	}: {
		sources: 'all' | string[];
		/** `sources` are names for people, not slugs. */
		names?: boolean;
		/** Stands before the sources, in the line that unfolds them too. */
		label?: string;
	} = $props();

	const SHOWN = 3;
	const slugs = $derived(sources === 'all' ? [] : sources);
	const rest = $derived(slugs.length - SHOWN);
</script>

{#snippet source(name: string)}{#if names}{name}{:else}<code>{name}</code>{/if}{/snippet}

{#snippet before()}{#if label}{`${label} `}{/if}{/snippet}

{#if sources === 'all'}
	<span>{@render before()}{m.apikeys_all_sources()}</span>
{:else if slugs.length === 0}
	<!-- A list of names holds the public sources too: empty, there was nothing to read. -->
	<span>{@render before()}{names ? m.apikeys_no_sources() : m.apikeys_only_public()}</span>
{:else if rest <= 0}
	<!-- Spaces as expressions here and below: Svelte trims whitespace at the edges of a block. -->
	<span
		>{@render before()}{#each slugs as slug, index (slug)}{index > 0 ? ', ' : ''}{@render source(
				slug
			)}{/each}</span
	>
{:else}
	<details>
		<summary
			>{@render before()}{#each slugs.slice(0, SHOWN) as slug, index (slug)}{index > 0
					? ', '
					: ''}{@render source(slug)}{/each}{`, ${m.key_scope_more({ count: rest })}`}</summary
		>
		<ul>
			{#each slugs as slug (slug)}<li>{@render source(slug)}</li>{/each}
		</ul>
	</details>
{/if}

<style>
	code {
		font-size: var(--fs-2);
		overflow-wrap: anywhere;
	}
	ul {
		display: grid;
		gap: 2px;
		margin-top: var(--s2);
		list-style: none;
	}
</style>
