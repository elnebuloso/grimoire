<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import type { Area } from '#lib/areas.js';

	/** The areas the viewer may enter; the bookmark hangs above the current one. */
	let { current, loggedIn, mayManage }: { current?: Area; loggedIn: boolean; mayManage: boolean } =
		$props();

	const areas = $derived([
		{ area: 'start', href: resolve('/'), label: m.area_start() },
		...(loggedIn
			? [{ area: 'keys', href: resolve('/account/api-keys'), label: m.api_keys() }]
			: []),
		...(mayManage ? [{ area: 'manage', href: resolve('/manage'), label: m.area_manage() }] : [])
	]);
</script>

<nav aria-label={m.area_nav()}>
	{#each areas as { area, href, label } (area)}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
		<a {href} aria-current={area === current ? 'true' : undefined}>{label}</a>
	{/each}
</nav>

<style>
	nav {
		display: flex;
		gap: var(--s1);
		height: 100%;
	}
	a {
		position: relative;
		display: flex;
		align-items: center;
		padding: 0 14px;
		color: var(--muted);
		font-weight: 500;
		text-decoration: none;
	}
	a:hover,
	a[aria-current] {
		color: var(--ink);
	}
	a[aria-current]::after {
		content: '';
		position: absolute;
		inset-block-start: 0;
		inset-inline-start: 14px;
		width: 13px;
		height: 17px;
		background: var(--bookmark);
		clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 68%, 0 100%);
	}
</style>
