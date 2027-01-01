<script lang="ts">
	import { resolve } from '$app/paths';
	import Outcome from '#lib/components/Outcome.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { fieldError } from '#lib/forms.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

{#if form?.sent}
	<PageHead title={m.forgot_sent_title()} />
	<Outcome>{m.forgot_sent({ email: form.sent })}</Outcome>
	<p class="ways">
		<a href={resolve('/login')}>{m.header_log_in()}</a>
		<a href={resolve('/login/forgot')}>{m.forgot_other_address()}</a>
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
			autofocus={form ? undefined : true}
		/>
		{#if form?.error && !form.field}<Outcome alert>{form.error}</Outcome>{/if}
		<button class="primary">{m.forgot_submit()}</button>
		<p><a href={resolve('/login')}>{m.forgot_back()}</a></p>
	</form>
{/if}

<style>
	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s4);
	}
</style>
