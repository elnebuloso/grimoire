<script lang="ts">
	import { resolve } from '$app/paths';
	import FormError from '#lib/components/FormError.svelte';
	import ProviderButtons from '#lib/components/ProviderButtons.svelte';
	import Outcome from '#lib/components/Outcome.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { fieldError } from '#lib/forms.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Not past the note that somebody else is logged in, which a screen reader would then skip.
	const startsAtPassword = $derived(!form && !data.loggedInAs);
</script>

{#if !data.email || form?.linkInvalid}
	<PageHead title={m.invite_invalid_title()} />
	{#if data.loggedInAs}
		<Outcome alert>{m.invite_invalid_logged_in({ email: data.loggedInAs })}</Outcome>
		<p><a class="button primary" href={resolve('/')}>{m.error_start_page()}</a></p>
	{:else}
		<Outcome alert>{form?.error ?? m.auth_invite_link_invalid()}</Outcome>
		<p><a class="button primary" href={resolve('/login')}>{m.header_log_in()}</a></p>
	{/if}
{:else}
	<PageHead title={m.invite_title({ name: data.instanceTitle })} namesInstance
		><p>{m.invite_intro({ name: data.instanceTitle, email: data.email })}</p></PageHead
	>
	{#if data.problem && !form}
		<Outcome alert={!data.problem.cancelled}>{data.problem.message}</Outcome>
	{/if}
	{#if data.loggedInAs}
		<p class="notice warn">{m.invite_logged_in_as({ email: data.loggedInAs })}</p>
	{/if}
	<form method="post" novalidate>
		<!-- Fixed: the invitation is for this address. It also tells a password manager the login. -->
		<TextField
			label={m.field_email()}
			name="email"
			type="email"
			readonly
			autocomplete="username"
			value={data.email}
		/>
		<TextField
			label={m.field_new_password()}
			name="password"
			secret="password"
			required
			minlength={data.minPasswordLength}
			autofocus={startsAtPassword ? true : undefined}
			error={fieldError(form, 'password')}
		/>
		<FormError message={form?.field ? undefined : form?.error} />
		<button class="primary">{m.invite_submit()}</button>
	</form>
	<ProviderButtons
		providers={data.providers}
		fields={{ invite: data.token }}
		lead={m.invite_providers_lead()}
		label={m.login_continue_with}
	/>
{/if}
