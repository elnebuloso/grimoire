<script lang="ts">
	import ConfirmAction from '#lib/components/ConfirmAction.svelte';
	import FormError from '#lib/components/FormError.svelte';
	import Message from '#lib/components/Message.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { tick, untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { fieldError, focusRefusal, submitWithMessage, type Forgettable } from '#lib/forms.js';
	import { clearMessage, say } from '#lib/message.svelte.js';
	import { canLogIn } from '#lib/user-actions.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Back from linking at the provider: the outcome comes in the address, shown once. A refusal
	// stays on the page until the next action, not in the address.
	let problem = $state<Forgettable | undefined>(untrack(() => data.problem));
	const outcome = $derived(
		data.linked ? m.account_provider_linked({ provider: data.linked }) : data.cancelled
	);
	// A success or a cancel stands in the page as the server renders it until `say` takes it over.
	let said = $state(false);
	const canLink = $derived(data.hasPassword && data.linkable.length > 0);
	let linkForm = $state<HTMLFormElement>();
	let providers = $state<HTMLElement>();
	let providersTitle = $state<HTMLElement>();
	// Stays once the last login is removed and none is offered: what was done is said there.
	const showProviders = untrack(() => data.links.length > 0 || data.linkable.length > 0);

	/** Without a password or another provider that still logs in, the server refuses to remove it. */
	const isLastWayIn = (link: PageProps['data']['links'][number]) =>
		!canLogIn({ ...data, links: data.links.filter((other) => other !== link) });

	/** Which form refused the current password: a link for a new one is offered there. */
	function refusedAt(): { at: 'password' | 'link'; after: 'wrong' | 'blocked' } | undefined {
		const after = form?.problems?.find((refusal) => refusal.forgotten)?.forgotten;
		if (after) return { at: 'password', after };
		return data.problem?.forgotten && { at: 'link', after: data.problem.forgotten };
	}
	let forgotten = $state(
		untrack(
			() => refusedAt() ?? (data.forgotten && { at: 'password' as const, after: data.forgotten })
		)
	);
	const mailLink = submitWithMessage({
		at: 'password-link',
		success: () =>
			m.account_password_link_sent({ email: data.email, minutes: data.passwordLinkMinutes })
	});

	// The provider the browser is leaving for.
	let leavingFor = $state('');
	async function link(event: SubmitEvent) {
		const { value } = event.submitter as HTMLButtonElement;
		if (leavingFor || !value) event.preventDefault();
		if (leavingFor) return;
		clearMessage();
		if (value) {
			leavingFor = value;
			return;
		}
		// Out of the page for a moment: the same message again would not be announced.
		problem = undefined;
		await tick();
		problem = { error: m.account_provider_choose() };
		await tick();
		linkForm?.scrollIntoView({ block: 'nearest' });
	}
	$effect(() => {
		if (!outcome && !data.problem) return;
		if (outcome) say(outcome, { at: 'providers' });
		said = true;
		goto(resolve('/account'), { replace: true, reset: false }).then(async () => {
			// Without a field of its own, the refusal is followed by the password for another try.
			if (problem && linkForm) {
				await focusRefusal(linkForm, problem.field ?? 'current');
				// With its buttons, which start the other try.
				linkForm.scrollIntoView({ block: 'nearest' });
				return;
			}
			await tick();
			providersTitle?.focus({ preventScroll: true });
			providers?.scrollIntoView({ block: 'nearest' });
		});
	});
	$effect(() => {
		if (!form) return;
		problem = undefined;
		// The answer to the link itself stands beside its button.
		if (!form.linkSent && !form.error) forgotten = refusedAt();
	});

	// As the password was refused, each until its field is changed.
	let refusals = $derived(form?.problems ?? []);
	const passwordError = (field: string) =>
		refusals.map((refusal) => fieldError(refusal, field)).find(Boolean);
	const nameOf = (event: Event) => (event.target as HTMLInputElement).name;
</script>

<!-- Back from the provider, a browser may show the page as it was left. -->
<svelte:window onpageshow={() => (leavingFor = '')} />

<!-- In a form of its own, outside of the one it stands in, whose Enter it must not take. -->
{#snippet offer(at: 'password' | 'link')}
	{#if forgotten?.at === at}
		<div class="forgotten">
			<p class="reason" id="forgotten-{at}">
				{forgotten.after === 'blocked' ? m.password_forgotten_blocked() : m.password_forgotten()}
			</p>
			<FormError message={form?.error} />
			<Message at="password-link"
				><button form="password-link">{m.password_none_send_link()}</button></Message
			>
		</div>
	{/if}
{/snippet}

<PageHead title={m.account_title()}>
	<p class="lead">
		{data.admin
			? m.account_as_admin({ email: data.email })
			: m.account_as_user({ email: data.email })}
	</p>
</PageHead>

{#if !data.hasPassword}
	<section class="sheet" aria-labelledby="no-password-title">
		<h2 id="no-password-title">{m.field_password()}</h2>
		{#if data.resetByMail}
			<form class="notice no-password" method="post" action="?/passwordLink" use:enhance={mailLink}>
				<p>{m.password_none_reset()}</p>
				<FormError message={form?.error} />
				<Message at="password-link"><button>{m.password_none_send_link()}</button></Message>
			</form>
		{:else}
			<p class="notice">{m.password_none_ask_admin()}</p>
		{/if}
	</section>
{:else}
	<section class="sheet" aria-labelledby="password-title">
		<h2 id="password-title">{m.password_title()}</h2>
		<p class="muted">{m.password_lead()}</p>
		{#if data.resetByMail}
			<form
				id="password-link"
				class="detached"
				method="post"
				action="?/passwordLink"
				use:enhance={mailLink}
			></form>
		{/if}
		<form
			aria-labelledby="password-title"
			method="post"
			action="?/password"
			novalidate
			oninput={(event) => {
				refusals = refusals.filter(({ field }) => field !== nameOf(event));
			}}
			use:enhance={submitWithMessage({
				reset: true,
				at: 'password',
				success: () => m.password_changed()
			})}
		>
			<!-- Tells a password manager which saved login the new password belongs to. Nameless, so it is
			not posted; as `defaultValue`, so the reset of the form leaves it. -->
			<input hidden autocomplete="username" defaultValue={data.email} />
			<TextField
				label={m.password_current_own()}
				name="current"
				type="password"
				required
				autocomplete="current-password"
				aria-describedby={forgotten?.at === 'password' ? 'forgotten-password' : undefined}
				error={passwordError('current')}
			/>
			{@render offer('password')}
			<TextField
				label={m.password_new()}
				name="password"
				secret="password"
				required
				minlength={data.minPasswordLength}
				error={passwordError('password')}
			/>
			<FormError message={refusals.find(({ field }) => !field)?.error} />
			<Message at="password"><button class="primary">{m.password_submit()}</button></Message>
		</form>
	</section>
{/if}

{#if showProviders}
	<section class="sheet" aria-labelledby="providers-title" bind:this={providers}>
		<h2
			id="providers-title"
			tabindex="-1"
			aria-describedby={!canLink && problem ? 'link-problem' : undefined}
			bind:this={providersTitle}
		>
			{m.account_providers_title()}
		</h2>
		<Message at="providers">
			<div class="linked">
				{#if canLink}
					<p class="muted">{m.account_providers_lead()}</p>
				{:else if data.links.length > 0}
					<p class="muted">{m.account_providers_lead_linked()}</p>
				{/if}
				{#if data.links.length > 0}<ul class="links">
						{#each data.links as link, index (link.issuer)}
							<li>
								<span class="provider">
									{#if link.configured}{link.label}{:else}
										<span title={link.issuer}>{link.label}</span>
										<span class="muted">{m.account_provider_unconfigured()}</span>
									{/if}
								</span>
								{#if isLastWayIn(link)}
									<button
										type="button"
										aria-disabled="true"
										aria-label={m.account_provider_unlink({ provider: link.label })}
										aria-describedby="last-way-in-{index}">{m.users_unlink()}</button
									>
									<p class="reason" id="last-way-in-{index}">
										{m.auth_last_sign_in()}
										{#if data.linkable.length > 0}{m.account_provider_link_then()}{/if}
									</p>
								{:else}
									<ConfirmAction
										action="?/unlink"
										at="providers"
										title={m.account_unlink_title({ provider: link.label })}
										consequence={link.configured
											? m.account_unlink_consequence({ provider: link.label })
											: m.account_unlink_consequence_unconfigured({ issuer: link.issuer })}
										danger
										label={m.users_unlink()}
										buttonLabel={m.account_provider_unlink({ provider: link.label })}
										success={m.account_provider_unlinked({ provider: link.label })}
									>
										<input type="hidden" name="issuer" value={link.issuer} />
									</ConfirmAction>
								{/if}
							</li>
						{/each}
					</ul>{/if}
			</div>
			{#if outcome && !said}
				<p>{outcome}</p>
			{/if}
		</Message>
		{#if data.linkable.length > 0}
			{#if data.hasPassword}
				<!-- A plain form: linking continues at the provider, outside this application. -->
				<h3 id="link-title">{m.account_provider_link_title()}</h3>
				<form
					aria-labelledby="link-title"
					method="post"
					action={resolve('/account/link')}
					novalidate
					bind:this={linkForm}
					onsubmit={link}
					oninput={(event) => {
						if (problem?.field === nameOf(event)) problem = undefined;
					}}
				>
					<!-- Tells a password manager whose password it is. Nameless, so it is not posted. -->
					<input hidden autocomplete="username" value={data.email} />
					<TextField
						label={m.password_current_own()}
						name="current"
						type="password"
						required
						autocomplete="current-password"
						aria-describedby={[
							// Takes the focus on the way back, where an alert already in the page goes unread.
							problem && !problem.field && 'link-problem',
							forgotten?.at === 'link' && 'forgotten-link'
						]
							.filter(Boolean)
							.join(' ') || undefined}
						error={fieldError(problem, 'current')}
					/>
					{@render offer('link')}
					<FormError id="link-problem" message={problem?.field ? undefined : problem?.error} />
					<div class="buttons">
						<!-- Enter presses the first button of a form: with several providers, it asks for one. -->
						<!-- svelte-ignore a11y_consider_explicit_label -->
						{#if data.linkable.length > 1}<button hidden></button>{/if}
						{#each data.linkable as provider (provider.key)}
							<button
								name="provider"
								value={provider.key}
								aria-busy={leavingFor === provider.key || undefined}
								>{m.account_provider_link({ provider: provider.label })}</button
							>
						{/each}
					</div>
				</form>
			{:else if !data.links.some(isLastWayIn)}
				<p class="muted">{m.account_provider_link_needs_password()}</p>
			{/if}
		{/if}
		{#if !canLink}<FormError id="link-problem" message={problem?.error} />{/if}
	</section>
{/if}

<style>
	/* Forms of a single column: as wide as one reads, not as wide as the page. */
	.sheet,
	.lead {
		max-width: 30rem;
	}
	.detached {
		display: none;
	}
	.forgotten {
		display: grid;
		gap: var(--s2);
	}
	.no-password {
		display: grid;
		justify-items: start;
		gap: var(--s3);
	}
	.no-password p {
		margin: 0;
	}
	/* Scrolled to after a refusal: not flush with the edge of the window. */
	form {
		scroll-margin-block-end: var(--s5);
	}
	/* A form of its own, apart from the list above it. */
	h3 {
		margin-block-start: var(--s4);
	}
	h2:focus {
		outline: none;
	}
	.linked {
		flex: 1 1 100%;
		display: grid;
		gap: var(--s4);
	}
	.links {
		display: grid;
		gap: var(--s2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.links li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: var(--s1) var(--s3);
		align-items: center;
	}
	.provider {
		overflow-wrap: anywhere;
	}
	.links .reason {
		grid-column: 1 / -1;
	}
	.reason {
		color: var(--muted);
		font-size: var(--fs-3);
	}

	/* The look of a button would show it. */
	button[hidden] {
		display: none;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
	}
</style>
