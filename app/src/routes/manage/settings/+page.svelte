<script lang="ts">
	import PageHead from '#lib/components/PageHead.svelte';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ChoiceField from '#lib/components/ChoiceField.svelte';
	import DescriptionList from '#lib/components/DescriptionList.svelte';
	import FormError from '#lib/components/FormError.svelte';
	import Message from '#lib/components/Message.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { fieldError, focusRefusal, submitWithMessage } from '#lib/forms.js';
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
	let exportFailed = $state(false);
	const refusal = $derived(exportFailed ? undefined : data.exportProblem);

	// The answer is either the file, saved through a link of its own, or the way back to this page
	// with the reason in the address; anything else, a lost connection included, is a failure.
	async function exportInstance(event: SubmitEvent) {
		event.preventDefault();
		const form = event.currentTarget as HTMLFormElement;
		exporting = true;
		exportFailed = false;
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
				say(m.export_downloaded(), { at: 'export' });
				if (data.exportProblem) await goto(resolve('/manage/settings'), { reset: false });
			} else if (refusal) {
				// The refusal comes back as the reason in the address of this page.
				// eslint-disable-next-line svelte/no-navigation-without-resolve -- this page, resolved, plus its query
				await goto(`${resolve('/manage/settings')}${new URL(response.url).search}`, {
					reset: false
				});
				await focusRefusal(form, data.exportProblem?.field);
			} else {
				exportFailed = true;
			}
		} catch {
			exportFailed = true;
		} finally {
			exporting = false;
		}
	}
</script>

<PageHead title={m.settings_title()} />

{#if data.settings.syncsPaused}
	<p class="notice warn">{m.syncs_paused_notice()}</p>
{/if}

<section class="sheet" aria-labelledby="syncs">
	<h2 id="syncs">{m.settings_syncs()}</h2>
	<form
		method="post"
		use:enhance={submitWithMessage({ at: 'syncs', success: () => m.settings_saved() })}
	>
		<ChoiceField
			name="syncsPaused"
			checked={data.settings.syncsPaused}
			label={m.settings_syncs_paused()}
			aria-describedby="syncs-paused-hint"
		/>
		<p class="hint" id="syncs-paused-hint">{m.settings_syncs_paused_hint()}</p>
		<Message at="syncs"><button class="primary">{m.settings_submit()}</button></Message>
	</form>
</section>

{#snippet schedule()}
	<code>{data.operator.schedule}</code>
	<p class="hint">{m.schedule_next_runs({ zone: data.timeZone, runs: runs ?? '' })}</p>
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
	<p class="muted">{m.settings_operator_lead()}</p>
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
	<p class="notice warn">{m.export_warning()}</p>
	<form
		method="post"
		action={resolve('/manage/settings/export')}
		novalidate
		onsubmit={exportInstance}
	>
		<!-- Tells a password manager whose password it is. Nameless, so it is not posted. -->
		<input hidden autocomplete="username" value={data.user?.name} />
		<TextField
			label={m.password_current()}
			name="current"
			type="password"
			required
			autocomplete="current-password"
			error={fieldError(refusal, 'current')}
		/>
		<TextField
			label={m.export_passphrase({ min: data.minPassphraseLength })}
			name="passphrase"
			type="password"
			required
			minlength={data.minPassphraseLength}
			autocomplete="new-password"
			error={fieldError(refusal, 'passphrase')}
		/>
		<TextField
			label={m.export_passphrase_repeat()}
			name="repeat"
			type="password"
			required
			autocomplete="new-password"
			error={fieldError(refusal, 'repeat')}
		/>
		<FormError
			message={exportFailed ? m.export_failed() : refusal?.field ? undefined : refusal?.error}
		/>
		<Message at="export">
			<button class="primary" disabled={exporting} aria-busy={exporting || undefined}
				>{m.export_submit()}</button
			>
		</Message>
	</form>
</section>

<style>
	.notice,
	.sheet {
		max-width: 40rem;
	}
	/* Under the label, past the 18px checkbox and its gap. */
	form .hint {
		margin-top: calc(var(--s2) * -1);
		padding-inline-start: calc(18px + var(--s3));
	}
	.hint {
		color: var(--muted);
		font-size: var(--fs-3);
		text-wrap: pretty;
	}
</style>
