<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Message from './Message.svelte';
	import { m } from '#lib/paraglide/messages.js';

	/**
	 * The head of a page: its title, its primary action beside it, a way back above and a lead below,
	 * then what the last action did. Every page renders one, so it also gives the browser tab its title.
	 */
	let {
		title,
		documentTitle = title,
		namesInstance = false,
		back,
		action,
		children
	}: {
		title: string;
		/** What the browser tab names, where it differs from the heading. */
		documentTitle?: string;
		/** The title names the instance already, such as "Log in to grimoire": the tab shows it as is. */
		namesInstance?: boolean;
		/** A link back to where the page belongs, e.g. the list it is part of. */
		back?: { href: string; label: string };
		/** The primary action of a page that is one list, such as a button that adds to it. */
		action?: Snippet;
		/** The lead: what the page is for, or links that belong to its subject. */
		children?: Snippet;
	} = $props();
</script>

<svelte:head>
	<title
		>{namesInstance
			? documentTitle
			: m.document_title({ page: documentTitle, name: page.data.instanceTitle })}</title
	>
</svelte:head>

<div>
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
	{#if back}<a class="back" href={back.href}>{back.label}</a>{/if}
	<div class="title">
		<h1 tabindex="-1">{title}</h1>
		{@render action?.()}
	</div>
	{#if children}<div class="lead">{@render children()}</div>{/if}
</div>
<Message />

<style>
	div {
		display: grid;
		gap: var(--s2);
	}
	/* The title and the action in one row. */
	.title {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--s3);
	}
	/* Focused by a script to start reading here. */
	h1:focus {
		outline: none;
	}
	.back {
		justify-self: start;
		font-size: var(--fs-5);
	}
	/* A reading measure, not a layout width: 60ch of this face is about 78 characters, a line
	longer is hard to follow back to the next one. */
	.lead {
		justify-items: start;
		max-width: 60ch;
		text-wrap: pretty;
		color: var(--muted);
	}
</style>
