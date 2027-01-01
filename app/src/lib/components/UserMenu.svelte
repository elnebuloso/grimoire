<script lang="ts">
	import { resolve } from '$app/paths';
	import CircleUserRound from '@lucide/svelte/icons/circle-user-round';
	import { m } from '#lib/paraglide/messages.js';
	import { closeOnLeave, placePopover } from '#lib/popover.js';

	/**
	 * The logged-in user's menu: their address, account and log out. A native popover, so Escape and a click beside it close it and focus returns to the button; it closes too when the focus moves on.
	 */
	let {
		email,
		current = false
	}: { email: string; /** The account page is open. */ current?: boolean } = $props();

	const menuId = $props.id();
	let button = $state<HTMLButtonElement>();
	let menu = $state<HTMLElement>();
	const onfocusout = (event: FocusEvent) => closeOnLeave(event, button, menu);
</script>

<button bind:this={button} class="trigger" popovertarget={menuId} {onfocusout}>
	<CircleUserRound size={18} aria-hidden="true" />
	<span class="email">{email}</span>
</button>

<div
	bind:this={menu}
	id={menuId}
	class="menu"
	popover="auto"
	onbeforetoggle={(event) => placePopover(event, button, menu, 6)}
	{onfocusout}
>
	<p class="muted">{m.header_logged_in_as()}</p>
	<h2>{email}</h2>
	<!-- A link inside the menu is no click beside it: close the menu for the page it opens. -->
	<a
		href={resolve('/account')}
		aria-current={current ? 'page' : undefined}
		onclick={() => menu?.hidePopover()}>{m.account_title()}</a
	>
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
	/* A long address is cut, not the icon. */
	.trigger > :global(svg) {
		flex-shrink: 0;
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
	/* The bookmark lies in the edge of the menu, beside the entry, as in the side menu. */
	a[aria-current] {
		position: relative;
		font-weight: 500;
	}
	a[aria-current]::before {
		content: '';
		position: absolute;
		inset-inline-start: calc(-1 * var(--s2));
		width: 12px;
		height: 14px;
		background: var(--bookmark);
		clip-path: polygon(0 0, 100% 0, 70% 50%, 100% 100%, 0 100%);
	}
	a:hover,
	form button:hover {
		background: var(--hover);
	}
</style>
