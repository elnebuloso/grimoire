<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import AreaSwitch from './AreaSwitch.svelte';
	import AuthLayout from './AuthLayout.svelte';
	import Logo from './Logo.svelte';
	import Preferences from './Preferences.svelte';
	import UserMenu from './UserMenu.svelte';
	import { releaseNotesUrl } from '#lib/release.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { Area } from '#lib/areas.js';
	import type { Theme } from '#lib/theme.js';

	/**
	 * The frame of every page: brand, areas, help and user menu above, version, language, theme and
	 * links below.
	 * A page of getting in (`auth`) sits in an `AuthLayout` instead of below the header.
	 */
	let {
		user,
		area,
		auth,
		theme,
		instanceTitle,
		version,
		loginHref = resolve('/login'),
		children
	}: {
		user: { name: string; mayManage: boolean } | null;
		/** None on a page that does not exist. */
		area?: Area;
		/** A page of getting in: one card, or a wide page with cards of its own. */
		auth?: 'card' | 'wide';
		theme: Theme | 'system';
		instanceTitle: string;
		version: string;
		/** A login that leads back to what is in view. */
		loginHref?: string;
		children: Snippet;
	} = $props();

	const HANDBOOK = 'https://elnebuloso.github.io/grimoire/';

	const releaseNotes = $derived(releaseNotesUrl(version));
	const loggedIn = $derived(user !== null && !auth);
</script>

<a class="button skip sr-only-focusable" href="#main">{m.skip_to_content()}</a>

{#if auth}
	<main id="main" class="auth" tabindex="-1">
		<AuthLayout {instanceTitle} wide={auth === 'wide'}>{@render children()}</AuthLayout>
	</main>
{:else}
	<header>
		<a class="brand" href={resolve('/')}>
			<Logo size={34} />
			<span>{instanceTitle}</span>
		</a>
		<AreaSwitch current={area} {loggedIn} mayManage={user?.mayManage ?? false} />
		<a class="help" href={HANDBOOK}>{m.header_help()}</a>
		{#if loggedIn && user}
			<UserMenu email={user.name} current={area === 'account'} />
		{:else}
			<!-- A full request: the login page loads no data, so a client-side navigation would never
			reach the server hook that sends a first visit on to the setup. -->
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
			<a class="button" href={loginHref} data-sveltekit-reload>{m.header_log_in()}</a>
		{/if}
	</header>

	<main id="main" class={area} tabindex="-1">
		{@render children()}
	</main>
{/if}

<footer>
	<div class="links">
		<!-- The product, whatever INSTANCE_TITLE calls this instance. -->
		<span class="product"
			>grimoire
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- a page on GitHub -->
			{#if releaseNotes}<a href={releaseNotes}>{version}</a>{:else}{version}{/if}</span
		>
		<!-- Kept by the browser, not by the account: so not in the user menu. -->
		<Preferences {theme} />
		<a
			class="icon"
			href="https://github.com/elnebuloso/grimoire"
			aria-label={m.footer_github()}
			title={m.footer_github()}
		>
			<!-- The GitHub mark: Lucide has no brand icons. -->
			<svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor" aria-hidden="true">
				<path
					d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
				/>
			</svg>
		</a>
		<!-- Elsewhere it is in the top menu. -->
		{#if auth}
			<a class="help" href={HANDBOOK}>{m.header_help()}</a>
		{/if}
	</div>
</footer>

<style>
	/* Focused by a script or the skip link to start reading there, not to be typed into. */
	main:focus {
		outline: none;
	}
	/* Off screen until focused, so keyboard users can pass the header. */
	.skip:focus {
		position: absolute;
		top: var(--s2);
		inset-inline-start: var(--s4);
		/* Above the header. */
		z-index: 11;
		background: var(--page);
	}
	/* In view on every page, as wide as the window. */
	header {
		position: sticky;
		top: 0;
		z-index: 10;
		height: var(--head);
		padding-inline: var(--s5);
		background: var(--page);
		border-bottom: 1px solid var(--line);
	}
	main {
		max-width: 78rem;
		margin: 0 auto;
		padding-inline: var(--s5);
	}
	main.start {
		max-width: 85rem;
	}
	/* From the left edge of the window, where its side menu stands. An error without that menu stands
	where the other pages do. */
	main.manage:has(:global(nav)) {
		max-width: 107.5rem;
		margin-inline: 0;
		padding-inline-start: 0;
	}
	header {
		display: flex;
		align-items: center;
		gap: var(--s5);
	}
	.brand {
		display: flex;
		align-items: center;
		gap: var(--s3);
		margin-inline-end: auto;
		color: var(--ink);
		font-size: var(--fs-7);
		font-weight: 600;
		letter-spacing: -0.01em;
		text-decoration: none;
	}
	.help {
		color: var(--muted);
	}
	.help:hover {
		color: var(--ink);
	}

	main {
		display: grid;
		gap: var(--s5);
		padding-block: var(--s6) var(--s7);
	}
	main > :global(*) {
		min-width: 0;
	}
	main.auth {
		padding-block: var(--s7);
	}

	/* At the lower edge of the window under a short page: its switches keep their place. */
	footer {
		position: sticky;
		top: 100vh;
		padding: var(--s3) var(--s5);
		border-top: 1px solid var(--line);
	}
	/* Beside a panel the page ends where the panel begins. */
	main:has(:global([data-panel])) {
		padding-inline-end: calc(var(--panel-width) + var(--s5) - max(0px, 100% - 107.5rem));
	}
	main:has(:global([data-panel])) + footer {
		padding-inline-end: calc(var(--panel-width) + var(--s5));
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2) var(--s4);
	}
	footer .icon {
		display: inline-grid;
		place-items: center;
		min-width: 32px;
		min-height: 32px;
		color: var(--muted);
		transition: color var(--t);
	}
	.product {
		margin-inline-end: auto;
		color: var(--muted);
		font-size: var(--fs-3);
		font-weight: 500;
		letter-spacing: -0.01em;
	}
	.product a {
		color: inherit;
		font-weight: 400;
	}
	.product a:hover,
	footer .icon:hover {
		color: var(--ink);
	}
</style>
