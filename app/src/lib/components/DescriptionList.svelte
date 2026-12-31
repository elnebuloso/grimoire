<script lang="ts">
	import type { Snippet } from 'svelte';
	import { getLocale } from '#lib/paraglide/runtime.js';

	let {
		items,
		numbers = false
	}: {
		/** With `href` a text or number leads to the page of what it counts. */
		items: [term: string, description: string | number | Snippet, href?: string][];
		/** Right-aligns the values as figures, for a ledger of counts. */
		numbers?: boolean;
	} = $props();

	const text = (value: string | number) =>
		typeof value === 'number' ? value.toLocaleString(getLocale()) : value;
</script>

<dl class:numbers>
	{#each items as [term, description, href] (term)}
		<dt>{term}</dt>
		<dd>
			{#if typeof description === 'function'}{@render description()}{:else if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
				<a {href} aria-label="{term}: {text(description)}">{text(description)}</a>{:else}{text(
					description
				)}{/if}
		</dd>
	{/each}
</dl>

<style>
	dl {
		display: grid;
		grid-template-columns: max-content minmax(0, 1fr);
	}
	dt,
	dd {
		padding: var(--s2) 0;
		border-top: 1px solid var(--line);
	}
	dt:first-of-type,
	dt:first-of-type + dd {
		border-top: 0;
	}
	dt {
		padding-inline-end: var(--s5);
		color: var(--muted);
		font-size: var(--fs-5);
	}
	dd {
		overflow-wrap: anywhere;
	}
	.numbers dd {
		text-align: end;
		font-variant-numeric: tabular-nums;
		font-weight: 500;
	}
	/* The whole cell is the target: a figure alone is hard to hit. */
	.numbers a {
		display: block;
		margin-block: calc(-1 * var(--s2));
		padding-block: var(--s2);
	}
</style>
