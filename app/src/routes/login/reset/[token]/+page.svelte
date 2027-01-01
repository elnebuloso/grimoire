<script lang="ts">
	import { resolve } from '$app/paths';
	import FormError from '#lib/components/FormError.svelte';
	import Outcome from '#lib/components/Outcome.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { fieldError } from '#lib/forms.js';
	import { addressWith } from '#lib/login-address.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

{#if !data.valid || form?.linkInvalid}
	<PageHead title={m.reset_invalid_title()} />
	<Outcome alert>
		{data.resetByMail ? m.auth_reset_link_invalid() : m.auth_reset_link_invalid_ask_admin()}
	</Outcome>
	<p class="ways">
		{#if data.loggedIn && data.resetByMail}
			<!-- As after a forgotten password there: the account page then offers to mail a link. -->
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved, with a query -->
			<a class="button primary" href={addressWith(resolve('/account'), { forgotten: 'wrong' })}
				>{m.reset_request_new_account()}</a
			>
		{:else if data.loggedIn}
			<a class="button primary" href={resolve('/')}>{m.error_start_page()}</a>
		{:else if data.resetByMail}
			<a class="button primary" href={resolve('/login/forgot')}>{m.reset_request_new()}</a>
			<a href={resolve('/login')}>{m.header_log_in()}</a>
		{:else}
			<a class="button primary" href={resolve('/login')}>{m.header_log_in()}</a>
		{/if}
	</p>
{:else}
	<PageHead title={m.reset_title()}><p id="reset-lead">{m.reset_lead()}</p></PageHead>
	<form method="post" novalidate>
		<TextField
			label={m.field_new_password()}
			name="password"
			secret="password"
			required
			minlength={data.minPasswordLength}
			autofocus={form ? undefined : true}
			aria-describedby="reset-lead"
			error={fieldError(form, 'password')}
		/>
		<FormError message={form?.field ? undefined : form?.error} />
		<button class="primary">{m.reset_submit()}</button>
	</form>
{/if}

<style>
	.ways {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s4);
	}
</style>
