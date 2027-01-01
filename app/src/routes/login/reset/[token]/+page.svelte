<script lang="ts">
	import { resolve } from '$app/paths';
	import FormError from '#lib/components/FormError.svelte';
	import Outcome from '#lib/components/Outcome.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { fieldError } from '#lib/forms.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<PageHead title={m.reset_title()} />

{#if !data.valid || form?.linkInvalid}
	<Outcome alert>
		{data.resetByMail ? m.auth_reset_link_invalid() : m.auth_reset_link_invalid_ask_admin()}
	</Outcome>
	<p class="ways">
		{#if data.resetByMail}<a href={resolve('/login/forgot')}>{m.reset_request_new()}</a>{/if}
		<a href={resolve('/login')}>{m.header_log_in()}</a>
	</p>
{:else}
	<form method="post" novalidate>
		<TextField
			label={m.field_new_password()}
			name="password"
			secret="password"
			required
			minlength={data.minPasswordLength}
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
		gap: var(--s4);
	}
</style>
