<script lang="ts">
	import { resolve } from '$app/paths';
	import Outcome from '#lib/components/Outcome.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { fieldError } from '#lib/forms.js';
	import { addressWith } from '#lib/login-address.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const { next } = $derived(data);
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved, with a query -->
{#if form?.sent}
	<PageHead title={m.forgot_sent_title()} />
	<Outcome>{m.forgot_sent({ email: form.sent })}</Outcome>
	<p class="ways">
		<a href={addressWith(resolve('/login'), { next })}>{m.header_log_in()}</a>
		<a href={addressWith(resolve('/login/forgot'), { next })}>{m.forgot_other_address()}</a>
	</p>
{:else}
	<PageHead title={m.forgot_title()}><p>{m.forgot_intro()}</p></PageHead>
	<form method="post" novalidate>
		<TextField
			label={m.field_email()}
			name="email"
			type="email"
			required
			autocomplete="username"
			value={form?.email ?? ''}
			error={fieldError(form, 'email')}
		/>
		{#if form?.error && !form.field}<Outcome alert>{form.error}</Outcome>{/if}
		<button class="primary">{m.forgot_submit()}</button>
	</form>
{/if}

<style>
	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s4);
	}
</style>
