<script lang="ts">
	import ConfirmAction from '#lib/components/ConfirmAction.svelte';
	import FormError from '#lib/components/FormError.svelte';
	import Message from '#lib/components/Message.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { fieldError, focusRefusal, submitWithMessage, type Refusal } from '#lib/forms.js';
	import { say } from '#lib/message.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Back from linking at the provider: the outcome comes in the address, shown once. A refusal
	// stays on the page until the next action, not in the address.
	let problem = $state<Refusal>();
	let linkForm = $state<HTMLFormElement>();
	$effect(() => {
		if (!data.linked && !data.problem) return;
		if (data.linked) say(m.account_provider_linked({ provider: data.linked }));
		problem = data.problem;
		goto(resolve('/account'), { replace: true, reset: false }).then(() => {
			if (problem && linkForm) void focusRefusal(linkForm, problem.field);
		});
	});
	$effect(() => {
		if (form) problem = undefined;
	});
</script>

<PageHead title={m.account_title()}>
	<p>
		{data.admin
			? m.account_as_admin({ email: data.email })
			: m.account_as_user({ email: data.email })}
	</p>
</PageHead>

{#if !data.hasPassword}
	{#if data.resetByMail}
		<form
			class="notice no-password"
			method="post"
			action="?/passwordLink"
			use:enhance={submitWithMessage({
				at: 'password-link',
				success: () => m.password_link_sent({ email: data.email })
			})}
		>
			<p>{m.password_none_reset()}</p>
			<FormError message={form?.error} />
			<Message at="password-link"><button>{m.password_none_send_link()}</button></Message>
		</form>
	{:else}
		<p class="notice">{m.password_none_ask_admin()}</p>
	{/if}
{:else}
	<section class="sheet" aria-labelledby="password-title">
		<h2 id="password-title">{m.password_title()}</h2>
		<p class="muted">{m.password_lead()}</p>
		<form
			method="post"
			action="?/password"
			novalidate
			use:enhance={submitWithMessage({
				reset: true,
				at: 'password',
				success: () => m.password_changed()
			})}
		>
			<!-- Tells a password manager which saved login the new password belongs to. -->
			<TextField
				label={m.field_email()}
				name="email"
				type="email"
				readonly
				autocomplete="username"
				value={data.email}
			/>
			<TextField
				label={m.password_current()}
				name="current"
				type="password"
				required
				autocomplete="current-password"
				error={fieldError(form, 'current')}
			/>
			<TextField
				label={m.password_new()}
				name="password"
				type="password"
				required
				minlength={data.minPasswordLength}
				autocomplete="new-password"
				error={fieldError(form, 'password')}
			/>
			<FormError message={form?.field ? undefined : form?.error} />
			<Message at="password"><button class="primary">{m.password_submit()}</button></Message>
		</form>
	</section>
{/if}

{#if data.links.length > 0 || data.linkable.length > 0}
	<section class="sheet" aria-labelledby="providers-title">
		<h2 id="providers-title">{m.account_providers_title()}</h2>
		<p class="muted">{m.account_providers_lead()}</p>
		{#if data.links.length > 0}
			<ul class="links">
				{#each data.links as link (link.issuer)}
					<li>
						<span>
							{#if link.configured}{link.label}{:else}
								<span title={link.issuer}>{link.label}</span>
								<span class="muted">{m.account_provider_unconfigured()}</span>
							{/if}
						</span>
						<ConfirmAction
							action="?/unlink"
							title={m.account_unlink_title({ provider: link.label })}
							consequence={link.configured
								? m.account_unlink_consequence({ provider: link.label })
								: m.account_unlink_consequence_unconfigured({ issuer: link.issuer })}
							danger
							label={m.account_provider_unlink({ provider: link.label })}
							success={m.account_provider_unlinked({ provider: link.label })}
						>
							<input type="hidden" name="issuer" value={link.issuer} />
						</ConfirmAction>
					</li>
				{/each}
			</ul>
		{/if}
		{#if data.linkable.length > 0}
			{#if data.hasPassword}
				<!-- A plain form: linking continues at the provider, outside this application. -->
				<form method="post" action={resolve('/account/link')} novalidate bind:this={linkForm}>
					<!-- Tells a password manager whose password it is. Nameless, so it is not posted. -->
					<input hidden autocomplete="username" value={data.email} />
					<TextField
						label={m.account_provider_password()}
						name="current"
						type="password"
						required
						autocomplete="current-password"
						error={fieldError(problem, 'current')}
					/>
					<div class="buttons">
						{#each data.linkable as provider (provider.key)}
							<button name="provider" value={provider.key}
								>{m.account_provider_link({ provider: provider.label })}</button
							>
						{/each}
					</div>
				</form>
			{:else}
				<p class="muted">{m.account_provider_link_needs_password()}</p>
			{/if}
		{/if}
		<FormError message={problem?.field ? undefined : problem?.error} />
	</section>
{/if}

<style>
	/* Forms of a single column: as wide as one reads, not as wide as the page. */
	.sheet,
	.no-password {
		max-width: 30rem;
	}
	.no-password {
		display: grid;
		justify-items: start;
		gap: var(--s3);
	}
	.no-password p {
		margin: 0;
	}
	.links {
		display: grid;
		gap: var(--s2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.links li {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
		align-items: center;
		justify-content: space-between;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
	}
</style>
