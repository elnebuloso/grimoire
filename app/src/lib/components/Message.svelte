<script lang="ts">
	import type { Snippet } from 'svelte';
	import { message } from '#lib/message.svelte.js';

	/**
	 * Where the outcome of an action is said: beside the button given as `children`, or without one
	 * below the title of the page, staying in view for an action far down a list.
	 */
	let { at = 'page', children }: { at?: string; children?: Snippet } = $props();

	const shown = $derived(message.current?.at === at ? message.current : undefined);
</script>

<!-- Present while empty: a live region announces only what is added to one already in the page. -->
{#snippet text()}
	<p
		role="status"
		class:sr-only={!shown}
		class:failed={shown?.failed}
		class:below-title={!children}
		data-message={at}
	>
		{shown?.text}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
		{#if shown?.link}<a href={shown.link.href} data-sveltekit-reset="false">{shown.link.label}</a
			>{/if}
	</p>
{/snippet}

{#if children}
	<div>{@render children()}{@render text()}</div>
{:else}
	{@render text()}
{/if}

<style>
	div {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2) var(--s4);
	}
	.below-title:not(:global(.sr-only)) {
		position: sticky;
		top: var(--head);
		/* Above the menus of the rows that scroll below it. */
		z-index: 2;
		padding: var(--s2) var(--s3);
		background: var(--selected);
	}
	/* What takes the focus on the way up stops below the message, too. */
	:global(:root:has([data-message='page']:not(.sr-only))) {
		scroll-padding-top: calc(var(--head) + var(--s3) + 3.5rem);
	}
	.failed {
		color: var(--error);
		font-weight: 500;
	}
	.failed.below-title {
		background: var(--error-well);
	}
	/* So that a failure is not told by its colour alone. */
	.failed::before {
		content: '! ' / '';
	}
</style>
