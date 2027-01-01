<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import X from '@lucide/svelte/icons/x';
	import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
	import { m } from '#lib/paraglide/messages.js';
	import ConfirmDialog from './ConfirmDialog.svelte';
	import TabNav from './TabNav.svelte';

	/**
	 * One entry of a list, open at the right edge beside it: the list stays usable. It is a page of
	 * its own, so opening, switching and closing are navigations, and the back button closes it.
	 * Escape and the close button lead to `closeHref`. Every way out asks first while there are
	 * `unsaved` changes.
	 */
	let {
		title,
		closeHref,
		view = '',
		tabs,
		tabsLabel = title,
		facts,
		outcome,
		menu,
		footer,
		unsaved = () => false,
		stays = () => false,
		children
	}: {
		title: string;
		/** The list without an open entry. */
		closeHref: string;
		/** What the body shows, such as the tab: another one starts at its top. */
		view?: string;
		tabs?: { href: string; label: string; current: boolean }[];
		tabsLabel?: string;
		/** A line below the title. */
		facts?: Snippet;
		/** What an action of the header reports: below the tabs, which stay where they are. */
		outcome?: Snippet;
		/** The `ActionMenu` of the entry. */
		menu?: Snippet;
		/** The main action, in view however long the body is. */
		footer?: Snippet;
		unsaved?: () => boolean;
		/** Whether `url` keeps the entry open, such as another of its tabs. */
		stays?: (url: URL) => boolean;
		children: Snippet;
	} = $props();

	const titleId = $props.id();
	let heading = $state<HTMLHeadingElement>();
	let body = $state<HTMLDivElement>();

	onMount(() => heading?.focus({ preventScroll: true }));
	$effect(() => {
		void view;
		body?.scrollTo(0, 0);
	});

	let asking = $state(false);
	let leave = () => {};
	let leaving = false;

	function askBefore(way: () => void) {
		leave = way;
		asking = true;
	}

	function close() {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it
		const way = () => void goto(closeHref, { reset: false });
		if (unsaved()) askBefore(way);
		else way();
	}

	beforeNavigate((navigation) => {
		if (leaving || !unsaved()) return;
		// Closing the browser tab or loading another site: only the browser itself can ask.
		if (navigation.type === 'leave' || !navigation.to) {
			navigation.cancel();
			return;
		}
		const { url } = navigation.to;
		if (stays(url)) return;
		navigation.cancel();
		const list = new URL(closeHref, location.href).pathname;
		const { willUnload } = navigation;
		const delta = navigation.type === 'popstate' ? navigation.delta : undefined;
		askBefore(() => {
			if (delta) history.go(delta);
			else if (willUnload) location.assign(url);
			// Another entry takes the place of this one, as a click in the list does.
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- where the user was going
			else if (url.pathname.startsWith(`${list}/`)) void goto(url, { replace: true, reset: false });
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- where the user was going
			else void goto(url, { reset: url.pathname !== list });
		});
	});
	afterNavigate(() => {
		leaving = false;
	});

	function closeOnEscape(event: KeyboardEvent) {
		if (event.key !== 'Escape' || event.defaultPrevented) return;
		// What lies over the panel closes first.
		if (document.querySelector('dialog[open], :popover-open')) return;
		// Escape empties a filter that is typed into.
		if (event.target instanceof HTMLInputElement && event.target.type === 'search') {
			if (event.target.value) return;
		}
		// Or the same key press would close the question it opens.
		event.preventDefault();
		close();
	}
</script>

<svelte:window onkeydown={closeOnEscape} />

<!-- Links in here change what the panel shows: the list keeps its place, and one step back closes. -->
<section
	class="panel"
	aria-labelledby={titleId}
	data-panel
	data-sveltekit-reset="false"
	data-sveltekit-replacestate="true"
>
	<header class:line={!tabs}>
		<div class="title">
			<h2 id={titleId} tabindex="-1" bind:this={heading}>{title}</h2>
			{@render menu?.()}
			<button type="button" class="close" aria-label={m.panel_close()} onclick={close}
				><X size={18} aria-hidden="true" /></button
			>
		</div>
		{@render facts?.()}
		{#if tabs}<TabNav label={tabsLabel} {tabs} />{/if}
		{@render outcome?.()}
	</header>
	<!-- Scrolled by key too, whatever it holds. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="body" bind:this={body} tabindex="0" role="group" aria-label={title}>
		{@render children()}
	</div>
	{#if footer}<footer>{@render footer()}</footer>{/if}
</section>

<ConfirmDialog
	bind:open={asking}
	title={m.panel_unsaved_title()}
	consequence={m.panel_unsaved_consequence({ name: title })}
	confirmLabel={m.panel_unsaved_confirm()}
	danger
	onconfirm={() => {
		asking = false;
		leaving = true;
		leave();
	}}
/>

<style>
	.panel {
		position: fixed;
		inset: var(--head) 0 0 auto;
		z-index: 5;
		display: flex;
		flex-direction: column;
		width: var(--panel-width);
		background: var(--panel);
		border-inline-start: 1px solid var(--line);
		box-shadow: -18px 0 40px var(--shade);
	}
	@media (prefers-reduced-motion: no-preference) {
		.panel {
			animation: enter 220ms ease-out;
		}
	}
	@keyframes enter {
		from {
			translate: 100%;
		}
	}
	header {
		display: grid;
		/* No wider than the panel: a long slug would push the close button out of view. */
		grid-template-columns: minmax(0, 1fr);
		gap: var(--s3);
		padding: var(--s4) var(--s5) 0;
	}
	/* With tabs, theirs is the line. */
	header.line {
		padding-bottom: var(--s4);
		border-bottom: 1px solid var(--line);
	}
	.title {
		display: flex;
		align-items: flex-start;
		gap: var(--s1);
		/* The icon of the close button stands on the edge, not its box. */
		margin-inline-end: calc(-1 * var(--s2));
	}
	h2 {
		flex: 1;
		min-width: 0;
		font-size: var(--fs-panel);
		overflow-wrap: anywhere;
	}
	/* Focused by a script to start reading here. */
	h2:focus {
		outline: none;
	}
	.close {
		min-height: 34px;
		padding: 0 var(--s2);
		border-color: transparent;
	}
	.body {
		/* What sticks in here sticks to its own top edge, which its padding would keep it from, and not
		below the top menu. */
		--head: calc(-1 * var(--s5));
		flex: 1;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: var(--s5);
		overflow-y: auto;
		scrollbar-width: thin;
		overscroll-behavior: contain;
		/* A field reached by key keeps its focus ring in view. */
		scroll-padding-block: var(--s4);
		padding: var(--s5);
	}
	.body:focus-visible {
		outline-offset: -2px;
	}
	/* The heading of a tab, above the labels in it. */
	.body :global(h3) {
		font-size: var(--fs-7);
		overflow-wrap: anywhere;
	}
	/* The line of the header or its tabs is above already. */
	.body > :global(.sheet:first-child) {
		padding-top: 0;
		border-top: 0;
	}
	footer {
		padding: var(--s3) var(--s5);
		border-top: 1px solid var(--line);
	}
</style>
