<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { sourceFilterQuery } from '#lib/source-state.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	interface Entry {
		/** The route that marks the entry; every route below it marks it too, unless `exact`. */
		route: string;
		exact?: boolean;
		href: string;
		label: string;
	}

	// Matched by route, not by href: on the server `resolve` gives relative hrefs, which never equal
	// the pathname, so the current item would only be marked once the page hydrates.
	const entries: Entry[] = [
		{ route: '/manage', exact: true, href: resolve('/manage'), label: m.admin_overview() },
		{ route: '/manage/sources', href: resolve('/manage/sources'), label: m.sources() },
		{ route: '/manage/dead-links', href: resolve('/manage/dead-links'), label: m.dead_links() },
		{
			route: '/manage/missed-queries',
			href: resolve('/manage/missed-queries'),
			label: m.missed_title()
		},
		{ route: '/manage/users', href: resolve('/manage/users'), label: m.users_title() },
		{ route: '/manage/api-keys', href: resolve('/manage/api-keys'), label: m.api_keys_all() },
		{ route: '/manage/settings', href: resolve('/manage/settings'), label: m.settings_title() }
	];

	function current(entry: Entry): 'page' | 'true' | undefined {
		const route = page.route.id ?? '';
		if (route === entry.route) return 'page';
		if (!entry.exact && route.startsWith(`${entry.route}/`)) return 'true';
		return undefined;
	}
</script>

<div class="area">
	<nav aria-label={m.manage_nav()}>
		<ul>
			{#each entries as entry (entry.route)}
				<li>
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in `entries` -->
					<a class="entry" href={entry.href} aria-current={current(entry)}>{entry.label}</a>
					<!-- The only number: something is broken, seen from every page. -->
					{#if entry.route === '/manage/sources' && data.failedSources > 0}
						<a
							class="failed"
							href="{resolve('/manage/sources')}{sourceFilterQuery('status', 'error')}"
							aria-label={m.manage_count_failed({ count: data.failedSources })}
							><span class="count">{data.failedSources}</span></a
						>
					{/if}
				</li>
			{/each}
		</ul>
	</nav>

	<div class="content">
		{@render children()}
	</div>
</div>

<style>
	.area {
		display: grid;
		grid-template-columns: 14.5rem minmax(0, 1fr);
		align-items: start;
		gap: var(--s6);
	}
	/* With a panel open there is no room for both. */
	@media (max-width: 77.5rem) {
		.area:has(:global([data-panel])) {
			grid-template-columns: minmax(0, 1fr);
			/* The side menu brings its own distance to the edge. */
			padding-inline-start: var(--s5);
		}
		.area:has(:global([data-panel])) > nav {
			display: none;
		}
	}
	nav {
		position: sticky;
		top: calc(var(--head) + var(--s4));
	}
	ul {
		display: grid;
		list-style: none;
	}
	li {
		display: flex;
	}
	.entry {
		position: relative;
		display: flex;
		flex: 1;
		align-items: center;
		min-height: 39px;
		padding: 0 var(--s3) 0 38px;
		color: var(--muted);
		font-weight: 500;
		text-decoration: none;
		transition: color var(--t);
	}
	.entry:hover,
	.entry[aria-current] {
		color: var(--ink);
	}
	/* The bookmark lies beside the current item, as it does in a list. */
	.entry[aria-current]::before {
		content: '';
		position: absolute;
		inset-inline-start: 0;
		width: 24px;
		height: 14px;
		background: var(--bookmark);
		clip-path: polygon(0 0, 100% 0, 70% 50%, 100% 100%, 0 100%);
	}
	/* As high as the entry, and wide enough to hit. */
	.failed {
		display: grid;
		place-items: center;
		padding-inline: var(--s3);
		text-decoration: none;
	}
	.failed:hover .count {
		text-decoration: underline;
	}
	.count {
		min-width: 20px;
		padding: 0 6px;
		color: var(--on-destructive);
		background: var(--destructive);
		border-radius: 999px;
		font-size: var(--fs-3);
		font-weight: 600;
		line-height: 20px;
		text-align: center;
	}
	.content {
		display: grid;
		gap: var(--s5);
		min-width: 0;
	}
	.content > :global(*) {
		min-width: 0;
	}
</style>
