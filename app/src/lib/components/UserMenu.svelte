<script lang="ts">
	import { resolve } from '$app/paths';
	import CircleUserRound from '@lucide/svelte/icons/circle-user-round';
	import Preferences from './Preferences.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { placeBelow } from '#lib/popover.js';
	import type { Theme } from '#lib/theme.js';

	/**
	 * The logged-in user's menu: their address, language, theme and log out. A native popover, so
	 * Escape and a click beside it close it and focus returns to the button.
	 */
	let { email, theme }: { email: string; theme: Theme | 'system' } = $props();

	const menuId = $props.id();
	let button = $state<HTMLButtonElement>();
	let menu = $state<HTMLElement>();
</script>

<button bind:this={button} class="trigger" popovertarget={menuId}>
	<CircleUserRound size={18} aria-hidden="true" />
	<span class="email">{email}</span>
</button>

<div
	bind:this={menu}
	id={menuId}
	class="menu"
	popover="auto"
	onbeforetoggle={(event) => placeBelow(event, button, menu, 6)}
>
	<p class="muted">{m.header_logged_in_as()}</p>
	<h2>{email}</h2>
	<Preferences {theme} />
	<!-- A link inside the menu is no click beside it: close the menu for the page it opens. -->
	<a href={resolve('/account')} onclick={() => menu?.hidePopover()}>{m.user_menu_account()}</a>
	<!-- Not enhanced: logging out leads to the login page, a plain form page. -->
	<form method="post" action="/logout">
		<button>{m.header_log_out()}</button>
	</form>
</div>

<style>
	.trigger {
		display: inline-flex;
		align-items: center;
		gap: var(--s2);
		max-width: 20rem;
		min-height: 34px;
		font-size: var(--fs-5);
	}
	.email {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.menu {
		position: absolute;
		inset: auto;
		margin: 0;
		display: none;
		gap: var(--s3);
		width: max-content;
		max-width: 28rem;
		padding: var(--s4);
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--edge);
		border-radius: var(--r-menu);
		box-shadow: var(--lift);
	}
	.menu:popover-open {
		display: grid;
	}
	p,
	h2 {
		margin: 0;
	}
	p {
		font-size: var(--fs-1);
	}
	h2 {
		overflow-wrap: anywhere;
		font-size: var(--fs-6);
	}
	form {
		gap: 0;
	}
	/* The way to the account and out as a list of texts, their text in line with the rest. */
	a,
	form button {
		display: flex;
		align-items: center;
		justify-content: start;
		width: calc(100% + 2 * var(--s2));
		min-height: 36px;
		margin-inline: calc(-1 * var(--s2));
		padding: 0 var(--s2);
		color: var(--ink);
		border: 0;
		border-radius: var(--r-mark);
		font-weight: 400;
		text-decoration: none;
	}
	a {
		margin-bottom: calc(-1 * var(--s3));
	}
	a:hover,
	form button:hover {
		background: var(--hover);
	}
</style>
