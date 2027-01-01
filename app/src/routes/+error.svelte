<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PageHead from '#lib/components/PageHead.svelte';
	import { sourceListAddress } from '#lib/source-address.js';
	import { errorTitles } from './error-titles';
	import { m } from '#lib/paraglide/messages.js';

	const { heading, documentTitle } = $derived(errorTitles(page.status, page.error?.gone));
</script>

<section class="sheet only">
	<PageHead title={heading} {documentTitle}>
		<!-- A user turned away here wanted something of their own: their account comes first. -->
		{#if page.status === 403 && page.data.user}
			<p>{m.error_forbidden_admins()}</p>
			<p class="ways">
				<a href={resolve('/account/api-keys')}>{m.error_account()}</a>
				<a href={resolve('/')}>{m.error_start_page()}</a>
			</p>
		{:else if page.error?.gone === 'source'}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved there -->
			<p><a href={sourceListAddress(page.url)}>{m.error_sources()}</a></p>
		{:else if page.error?.gone === 'setup' && !page.data.user}
			<p><a href={resolve('/login')}>{m.header_log_in()}</a></p>
		{:else}
			<p><a href={resolve('/')}>{m.error_start_page()}</a></p>
		{/if}
	</PageHead>
</section>

<style>
	section {
		max-width: 30rem;
	}
	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s4);
	}
</style>
