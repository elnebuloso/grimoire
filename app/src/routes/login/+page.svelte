<script lang="ts">
	import { resolve } from '$app/paths';
	import FormError from '#lib/components/FormError.svelte';
	import Outcome from '#lib/components/Outcome.svelte';
	import ProviderButtons from '#lib/components/ProviderButtons.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { errorAmong } from '#lib/forms.js';
	import { addressWith } from '#lib/login-address.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Without a field, the refusal concerns both: it never says which of the two was wrong.
	const wrong = $derived(errorAmong(form?.problems));
	const both = $derived(
		wrong ? ({ 'aria-invalid': true, 'aria-describedby': 'login-error' } as const) : {}
	);
	// Without the address typed here: in a URL it would stand in logs and in the history.
	const forgotHref = $derived(addressWith(resolve('/login/forgot'), { next: data.next }));

	// More names than these would be a list to read.
	const MAX_NAMED = 3;
	function noAccountYet(providers: string[]): string {
		if (providers.length === 0) return m.login_no_signup();
		if (providers.length > MAX_NAMED) return m.login_no_signup_providers();
		const names = new Intl.ListFormat(getLocale(), { type: 'disjunction' }).format(providers);
		return m.login_no_signup_named({ providers: names });
	}
</script>

<PageHead title={m.login_title({ name: data.instanceTitle })} namesInstance />

{#if !form}
	{#if data.problem}
		<Outcome alert={!data.problem.cancelled}>
			{data.problem.message}
			{#if data.problem.emailTaken}
				{#if data.resetByMail}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above, with a query -->
					<a href={forgotHref}>{m.login_email_taken_forgotten()}</a>
				{:else}
					{m.login_email_taken_ask_admin()}
				{/if}
			{/if}
		</Outcome>
	{:else if data.ended}
		<Outcome>{m.login_session_ended()}</Outcome>
	{:else if data.loggedOut}
		<Outcome>{m.login_logged_out()}</Outcome>
	{:else if data.imported}
		<Outcome>{m.login_imported()}</Outcome>
		{#if data.refused.length > 0}
			<p class="notice warn" role="status">
				{m.login_imported_refused({ sources: data.refused.join(', ') })}
			</p>
		{/if}
	{/if}
{/if}

<!-- An outcome above comes first in the page and takes the focus before the empty address does. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved above, with a query -->
<form method="post" novalidate>
	<TextField
		label={m.field_email()}
		name="email"
		type="email"
		required
		autocomplete="username"
		value={form?.email ?? ''}
		error={errorAmong(form?.problems, 'email')}
		autofocus={form ? undefined : true}
		{...both}
	/>
	<TextField
		label={m.field_password()}
		name="password"
		type="password"
		required
		autocomplete="current-password"
		error={errorAmong(form?.problems, 'password')}
		autofocus={wrong ? true : undefined}
		{...both}
	/>
	<FormError message={wrong} id="login-error">
		{#if form?.problems.some(({ forgotten }) => forgotten === 'blocked')}
			<a href={forgotHref}>{m.login_blocked_forgotten()}</a>
		{/if}
	</FormError>
	<button class="primary">{m.header_log_in()}</button>
</form>

<ProviderButtons providers={data.providers} fields={{ next: data.next }} />

<div class="more">
	{#if data.resetByMail}
		<p><a href={forgotHref}>{m.login_forgot()}</a></p>
	{:else}
		<p>{m.login_forgot_ask_admin()}</p>
	{/if}
	<p class="muted">
		{noAccountYet(data.signUpWith)}
	</p>
</div>

<style>
	.more {
		display: grid;
		gap: var(--s2);
		padding-top: var(--s4);
		border-top: 1px solid var(--line);
	}
</style>
