<script lang="ts">
	/** Sub pages of one thing as tabs below its title: links, the current one underlined. */
	let {
		label,
		tabs
	}: {
		label: string;
		/** `href` resolved by the caller; `current` decided by route, which the server knows too. */
		tabs: { href: string; label: string; current: boolean }[];
	} = $props();
</script>

<nav aria-label={label}>
	{#each tabs as tab (tab.href)}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
		<a href={tab.href} aria-current={tab.current ? 'page' : undefined}>{tab.label}</a>
	{/each}
</nav>

<style>
	nav {
		display: flex;
		gap: var(--s5);
		border-bottom: 1px solid var(--line);
	}
	a {
		margin-bottom: -1px;
		padding: 6px 0 12px;
		color: var(--muted);
		font-weight: 500;
		text-decoration: none;
		transition: color var(--t);
	}
	a:hover {
		color: var(--ink);
	}
	/* The others have no transparent border: forced colours would draw it. */
	a[aria-current] {
		padding-bottom: 9px;
		color: var(--ink);
		border-bottom: 3px solid;
	}
</style>
