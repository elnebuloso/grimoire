<script lang="ts">
	import type { Snippet } from 'svelte';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import { closeOnLeave, placePopover } from '#lib/popover.js';

	/**
	 * The rare and destructive actions of one row, behind a button. A native popover: Escape and a
	 * click beside it close it and focus returns to the button; it closes too when the focus moves on. `children` are the actions, such as
	 * `ConfirmAction`s, one below the other, a destructive one last. One not available is
	 * `aria-disabled`, with the reason right behind it.
	 */
	let {
		label,
		ontoggle,
		children
	}: {
		label: string;
		/** Told whether the menu is open, for actions that must not change under the pointer meanwhile. */
		ontoggle?: (open: boolean) => void;
		children: Snippet;
	} = $props();

	const menuId = $props.id();
	let button = $state<HTMLButtonElement>();
	let menu = $state<HTMLElement>();
	// The second one of a double click falls on what lay under the menu, such as the link of another row.
	function dropSecondClick(event: MouseEvent) {
		if (event.detail < 2) return;
		event.preventDefault();
		event.stopPropagation();
	}
	const onfocusout = (event: FocusEvent) => closeOnLeave(event, button, menu);
</script>

<button bind:this={button} class="trigger" popovertarget={menuId} aria-label={label} {onfocusout}>
	<Ellipsis size={18} aria-hidden="true" />
</button>

<!-- Picking an action closes the menu before its dialog opens, so the dialog gives the focus back to
the button above. The clicks, by key too, are those of the actions inside. A click on an
action not available, or on its reason, leaves the menu open: the reason is there to be read. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	bind:this={menu}
	id={menuId}
	class="menu"
	popover="auto"
	onbeforetoggle={(event) => placePopover(event, button, menu, 4)}
	ontoggle={(event) => ontoggle?.(event.newState === 'open')}
	{onfocusout}
	onclick={(event) => {
		const unavailable = '[aria-disabled="true"], [aria-disabled="true"] + *';
		if ((event.target as Element).closest(unavailable)) return;
		menu?.hidePopover();
		document.addEventListener('click', dropSecondClick, { capture: true, once: true });
	}}
>
	{@render children()}
</div>

<style>
	.trigger {
		display: inline-flex;
		align-items: center;
		min-height: 34px;
		padding-inline: var(--s2);
		border-color: transparent;
	}
	/* Taller than a line of text: neither the row grows by it, nor do the dots leave its line. */
	:global(td) > .trigger {
		margin-block: -6px;
		vertical-align: top;
	}
	/* No frame in every row of a table; the ground says that it can be clicked. */
	.trigger:hover {
		background: var(--hover);
		border-color: transparent;
	}
	.menu {
		position: absolute;
		text-align: start;
		inset: auto;
		margin: 0;
		display: none;
		width: max-content;
		min-width: 12rem;
		max-width: 24rem;
		padding: var(--s1);
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--edge);
		border-radius: var(--r-menu);
		box-shadow: var(--lift);
	}
	.menu:popover-open {
		display: grid;
	}
	/* The dialog of an action lives inside the menu: closed, the menu goes without hiding it. */
	.menu:not(:popover-open):has(:global(dialog[open])) {
		display: contents;
	}
	.menu:not(:popover-open) > :global(:not(dialog)) {
		display: none;
	}
	/* The actions as a list of texts; not the buttons of their dialogs. */
	.menu > :global(:is(a, button)),
	.menu > :global(form) > :global(button) {
		justify-content: start;
		width: 100%;
		min-height: 36px;
		padding-block: var(--s1);
		text-align: start;
		overflow-wrap: anywhere;
		border: 0;
		border-radius: var(--r-mark);
		font-weight: 400;
	}
	.menu:popover-open > :global(a) {
		display: flex;
		align-items: center;
		padding-inline: 14px;
		color: inherit;
		text-decoration: none;
	}
	.menu > :global(a:hover),
	.menu > :global(button:not([aria-disabled='true']):hover),
	.menu > :global(form) > :global(button:hover) {
		background: var(--hover);
	}
</style>
