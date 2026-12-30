<script lang="ts">
	import '../app.css';
	import { beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import AppShell from '#lib/components/AppShell.svelte';
	import { clearMessage } from '#lib/message.svelte.js';
	import { areaOf } from '#lib/areas.js';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	// Another page, not the same one with another filter or sort in its address.
	beforeNavigate(({ from, to }) => {
		if (from?.url.pathname !== to?.url.pathname) clearMessage();
	});

	// The pages of getting in: one task each, before anyone is logged in. The setup offers two ways.
	const AUTH_ROUTES = [
		'/login',
		'/login/forgot',
		'/login/reset/[token]',
		'/invite/[token]',
		'/auth/oidc/[key]/callback'
	];
	function authKind(route: string | null) {
		if (route === '/setup') return 'wide';
		if (AUTH_ROUTES.includes(route ?? '')) return 'card';
		return undefined;
	}
	const auth = $derived(authKind(page.route.id));
</script>

<AppShell
	user={data.user ?? null}
	area={areaOf(page.url.pathname)}
	{auth}
	theme={data.theme}
	instanceTitle={data.instanceTitle}
	version={data.version}
>
	{@render children()}
</AppShell>
