<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';

	/**
	 * One button per identity provider; each posts a form that starts the login there, so it works
	 * without JavaScript. `fields` go along as hidden inputs, such as the page to return to.
	 * `lead` says above them what they do where that is more than a login; the buttons then lead on
	 * instead of naming a login. Nothing is shown without
	 * providers.
	 */
	let {
		providers,
		fields = {},
		lead
	}: {
		providers: { key: string; label: string }[];
		fields?: Record<string, string>;
		lead?: string;
	} = $props();
</script>

{#if providers.length > 0}
	<div class="providers">
		{#if lead}<p>{lead}</p>{/if}
		{#each providers as provider (provider.key)}
			<form method="post" action={resolve('/auth/oidc/[key]', { key: provider.key })}>
				{#each Object.entries(fields) as [name, value] (name)}
					<input type="hidden" {name} {value} />
				{/each}
				<button
					>{lead
						? m.login_continue_with({ provider: provider.label })
						: m.login_with({ provider: provider.label })}</button
				>
			</form>
		{/each}
	</div>
{/if}

<style>
	.providers {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
		padding-top: var(--s4);
		border-top: 1px solid var(--line);
	}
	p {
		flex-basis: 100%;
	}
</style>
