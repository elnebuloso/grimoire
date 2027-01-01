<script lang="ts">
	import PageHead from '#lib/components/PageHead.svelte';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { tick, untrack } from 'svelte';
	import CurrentPassword from '#lib/components/CurrentPassword.svelte';
	import DescriptionList from '#lib/components/DescriptionList.svelte';
	import FormError from '#lib/components/FormError.svelte';
	import Message from '#lib/components/Message.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { fieldError, focusRefusal, logInAgain, submitWithMessage } from '#lib/forms.js';
	import { isLogin } from '#lib/login-address.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { describeRuns } from '#lib/schedule.js';
	import { clearMessage, say } from '#lib/message.svelte.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const runs = $derived(
		describeRuns(data.operator.schedule, getLocale(), data.timeZone, new Date(data.operator.now))
	);

	let exporting = $state(false);
	let exportFailed = $state('');
	let exportButton = $state<HTMLButtonElement>();
	let problems = $state.raw(untrack(() => data.exportProblems));
	// Stays while the password is typed again: below the field, it must not move what follows.
	let forgotten = $state(untrack(() => forgottenIn(problems)));
	const exportError = (field: string) =>
		problems.map((problem) => fieldError(problem, field)).find(Boolean);
	const formProblem = $derived(problems.find((problem) => !problem.field));

	function forgottenIn(refusals: typeof data.exportProblems) {
		return refusals.find((refusal) => refusal.forgotten)?.forgotten;
	}

	// The answer is either the file, saved through a link of its own, or the way back to this page
	// with the reason in the address; anything else, a lost connection included, is a failure.
	async function exportInstance(event: SubmitEvent) {
		event.preventDefault();
		const form = event.currentTarget as HTMLFormElement;
		exporting = true;
		exportFailed = '';
		clearMessage();
		try {
			const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
			const disposition = response.headers.get('content-disposition') ?? '';
			const fileName = /filename="([^"]+)"/.exec(disposition)?.[1];
			const refusal = response.redirected && new URL(response.url).searchParams.has('export');
			if (response.ok && fileName) {
				const link = document.createElement('a');
				link.href = URL.createObjectURL(await response.blob());
				link.download = fileName;
				link.click();
				URL.revokeObjectURL(link.href);
				form.reset();
				say(m.export_downloaded({ file: fileName }), { at: 'export' });
				problems = [];
				forgotten = undefined;
				if (data.exportProblems.length > 0) await forget();
			} else if (response.redirected && isLogin(response.url)) {
				await logInAgain('export');
			} else if (refusal) {
				// The refusal comes back as the reason in the address of this page.
				// eslint-disable-next-line svelte/no-navigation-without-resolve -- this page, resolved, plus its query
				await goto(`${resolve('/manage/settings')}${new URL(response.url).search}`, {
					replace: true,
					reset: false
				});
				problems = data.exportProblems;
				forgotten = forgottenIn(problems);
				// Those of a field are over with a reload. The sources to fix stay in the address: the way
				// back from one of them leads to the others.
				if (!formProblem?.sources) await forget();
				await focusRefusal(form, problems[0]?.field);
			} else {
				fail(m.export_failed());
			}
		} catch {
			fail(m.error_server_failed());
		} finally {
			exporting = false;
			// Disabling the button dropped the focus; a field that took it meanwhile keeps it.
			await tick();
			if (document.activeElement === document.body) exportButton?.focus({ preventScroll: true });
			if (document.activeElement === exportButton)
				exportButton?.scrollIntoView({ block: 'nearest' });
		}
	}

	function fail(reason: string) {
		problems = [];
		exportFailed = reason;
	}

	/** Takes the refusal out of the address, not off the page. */
	const forget = () => goto(resolve('/manage/settings'), { replace: true, reset: false });
</script>

<PageHead title={m.settings_title()} />

<section class="sheet" aria-labelledby="syncs">
	<h2 id="syncs">{m.settings_syncs()}</h2>
	<p class="muted">
		{m.settings_syncs_lead()}
		{m.settings_syncs_hint()}
	</p>
	<form
		method="post"
		onsubmit={() => {
			// As a message gives way to the next action; the sources to fix are still to be fixed.
			exportFailed = '';
			problems = problems.filter(({ field, sources }) => field || sources);
		}}
		use:enhance={submitWithMessage({ at: 'syncs' })}
	>
		{#if !data.settings.syncsPaused}<input type="hidden" name="syncsPaused" value="on" />{/if}
		<Message at="syncs"
			><button
				>{data.settings.syncsPaused ? m.settings_resume_all() : m.settings_pause_all()}</button
			></Message
		>
	</form>
	<!-- Below the button, which keeps its place as the state changes. -->
	<div role="status">
		{#if data.settings.syncsPaused}<p class="notice warn">{m.settings_syncs_paused()}</p>
		{:else}<p class="muted">{m.settings_syncs_running()}</p>{/if}
	</div>
</section>

{#snippet schedule()}
	<code>{data.operator.schedule}</code>
	<p class="hint">
		{data.settings.syncsPaused
			? m.settings_schedule_paused()
			: m.schedule_next_runs({ zone: data.timeZone, runs: runs ?? '' })}
	</p>
	<p class="hint">{m.settings_set_with()} <code>SYNC_SCHEDULE</code></p>
{/snippet}
{#snippet mail()}
	{data.operator.mail ? m.settings_mail_on() : m.settings_mail_off()}
	<p class="hint">{m.settings_set_with()} <code>SMTP_HOST</code></p>
{/snippet}
{#snippet signOn()}
	{data.operator.providers.length > 0
		? data.operator.providers.join(', ')
		: m.settings_sign_on_off()}
	<p class="hint">{m.settings_set_with()} <code>OIDC_PROVIDERS</code></p>
{/snippet}
<section class="sheet" aria-labelledby="operator">
	<h2 id="operator">{m.settings_operator()}</h2>
	<p class="muted">
		{m.settings_operator_lead()}
		<!-- In a tab of its own: a passphrase typed below would be gone with the page. -->
		<a href="https://elnebuloso.github.io/grimoire/configuration/" target="_blank"
			>{m.settings_operator_handbook()}</a
		>
	</p>
	<DescriptionList
		items={[
			[m.settings_schedule(), schedule],
			[m.settings_mail(), mail],
			[m.settings_sign_on(), signOn]
		]}
	/>
</section>

<section class="sheet" aria-labelledby="export">
	<h2 id="export">{m.export_title()}</h2>
	<p class="muted">{m.export_lead()}</p>
	<p class="muted">
		{m.export_left_out()}
		<!-- In a tab of its own: a passphrase typed below would be gone with the page. -->
		<a href="https://elnebuloso.github.io/grimoire/moving/" target="_blank"
			>{m.export_handbook_link()}</a
		>
	</p>
	<!-- Without a password there is no file yet, and the note below says what comes first. -->
	{#if data.hasPassword}<p class="notice">{m.export_warning()}</p>{/if}
	<form
		method="post"
		action={resolve('/manage/settings/export')}
		novalidate
		onsubmit={exportInstance}
		oninput={(event) => {
			const { name } = event.target as HTMLInputElement;
			// That the two differ stands at the second, and a change of the first may settle it.
			problems = problems.filter(
				({ field }) => field !== name && !(field === 'repeat' && name === 'passphrase')
			);
		}}
	>
		<CurrentPassword
			hasPassword={data.hasPassword}
			noteId="export-needs-password"
			error={exportError('current')}
			{forgotten}
		/>
		{#if data.hasPassword}
			<TextField
				label={m.export_passphrase({ min: data.minPassphraseLength })}
				name="passphrase"
				secret="passphrase"
				required
				minlength={data.minPassphraseLength}
				error={exportError('passphrase')}
			/>
			<TextField
				label={m.export_passphrase_repeat()}
				name="repeat"
				secret="passphrase"
				required
				error={exportError('repeat')}
			/>
		{/if}
		<FormError message={exportFailed || formProblem?.error}>
			<!-- In a tab of its own, for the same reason. -->
			{#each formProblem?.sources ?? [] as { id, slug }, index (id)}{index > 0 ? ', ' : ''}<a
					href="{resolve('/manage/sources/[id]/[[tab=tab]]', {
						id: String(id),
						tab: 'settings'
					})}#token"
					target="_blank"><code>{slug}</code></a
				>{/each}
		</FormError>
		<Message at="export">
			<button
				bind:this={exportButton}
				class="primary"
				disabled={exporting || !data.hasPassword}
				aria-describedby={data.hasPassword ? undefined : 'export-needs-password'}
				aria-busy={exporting || undefined}>{m.export_submit()}</button
			>
		</Message>
	</form>
</section>

<style>
	.notice,
	.sheet {
		max-width: 40rem;
	}
	/* Scrolled to after a refusal: its focus ring is not cut by the edge of the window. */
	.primary {
		scroll-margin-block: var(--s5);
	}
	/* A reading measure, narrower than the fields and notes. */
	.sheet > .muted,
	.hint {
		max-width: 60ch;
	}
	.hint {
		color: var(--muted);
		font-size: var(--fs-3);
		text-wrap: pretty;
	}
</style>
