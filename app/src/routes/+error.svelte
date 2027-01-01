<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PageHead from '#lib/components/PageHead.svelte';
	import { addressWith } from '#lib/login-address.js';
	import { sourceListAddress } from '#lib/source-address.js';
	import { errorTitle } from './error-titles';
	import { m } from '#lib/paraglide/messages.js';

	const gone = $derived(page.error?.gone);
	// Of getting in: what leads on stands below the head, as on the pages it belongs to.
	const gettingIn = $derived(
		gone === 'reset-link' || ((gone === 'setup' || gone === 'link') && !page.data.user)
	);
</script>

{#snippet lead()}
	{#if gone === 'link'}
		<p>{m.error_link_incomplete()}</p>
	{:else if gone === 'reset-link'}
		<p>{m.error_reset_link_incomplete()}</p>
	{:else if page.status !== 404 && page.status !== 403}
		<p>{m.error_unexpected()}</p>
	{/if}
	<!-- A user turned away here wanted something of their own: their keys come first. -->
	{#if page.status === 403 && page.data.user}
		<p>{m.error_forbidden_admins()}</p>
		<p class="ways">
			<a href={resolve('/account/api-keys')}>{m.error_api_keys()}</a>
			<a href={resolve('/')}>{m.error_start_page()}</a>
		</p>
	{:else if gone === 'source'}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved there -->
		<p><a href={sourceListAddress(page.url)}>{m.error_sources()}</a></p>
	{:else if !gettingIn}
		<p><a href={resolve('/')}>{m.error_start_page()}</a></p>
	{/if}
{/snippet}

<section class="sheet only">
	<!-- An empty lead would still take a gap below the title. -->
	<PageHead
		title={errorTitle(page.status, gone)}
		children={gettingIn && gone === 'setup' ? undefined : lead}
	/>
	{#if gettingIn}
		<p class="ways">
			{#if gone === 'reset-link' && page.data.user}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved, with a query -->
				<a class="button primary" href={addressWith(resolve('/account'), { forgotten: 'wrong' })}
					>{m.reset_request_new_account()}</a
				>
			{:else}
				{#if gone === 'reset-link'}
					<a class="button primary" href={resolve('/login/forgot')}>{m.reset_request_new()}</a>
				{/if}
				<!-- Who was invited may have no account yet: the login is not what comes first. -->
				<a class={gone === 'setup' ? 'button primary' : undefined} href={resolve('/login')}
					>{m.header_log_in()}</a
				>
			{/if}
		</p>
	{/if}
</section>

<style>
	section {
		max-width: 30rem;
	}
	.ways {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s4);
	}
</style>
