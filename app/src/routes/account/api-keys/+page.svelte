<script lang="ts">
	import { tick } from 'svelte';
	import { enhance, type SubmitFunction } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate, beforeNavigate, goto, invalidateAll } from '$app/navigation';
	import ActionMenu from '#lib/components/ActionMenu.svelte';
	import ChoiceField from '#lib/components/ChoiceField.svelte';
	import ConfirmAction from '#lib/components/ConfirmAction.svelte';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import ConnectAgent from '#lib/components/ConnectAgent.svelte';
	import DataTable from '#lib/components/DataTable.svelte';
	import Dialog from '#lib/components/Dialog.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import FormError from '#lib/components/FormError.svelte';
	import KeyExpiry from '#lib/components/KeyExpiry.svelte';
	import KeyLastUse from '#lib/components/KeyLastUse.svelte';
	import KeyScope from '#lib/components/KeyScope.svelte';
	import PageHead from '#lib/components/PageHead.svelte';
	import ShownOnce from '#lib/components/ShownOnce.svelte';
	import SourcePicker from '#lib/components/SourcePicker.svelte';
	import RequestsPerDay from '#lib/components/RequestsPerDay.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { fieldError, submitWithMessage, type Refusal } from '#lib/forms.js';
	import { keyStatusFilter } from '#lib/key-status.js';
	import { PAGE_SIZE } from '#lib/list.js';
	import { say } from '#lib/message.svelte.js';
	import { revokeConsequence } from '#lib/revoke-consequence.js';
	import { MAX_NAME_LENGTH } from '#lib/slug.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	interface KeyValues {
		name: string;
		allSources: boolean;
		sources: string[];
		validUntil: string;
	}
	type Key = PageProps['data']['keys']['rows'][number];

	// Once offered the search and the filter stay: going with the last key too many, they would stay set
	// or take the focus with them.
	let offered = false;
	const searchable = $derived.by(() => (offered ||= data.total > PAGE_SIZE || data.filtered));

	const NEW_KEY: KeyValues = { name: '', allSources: true, sources: [], validUntil: '' };

	// Each opening starts a fresh form: what was typed or picked before is gone.
	let opened = $state(0);

	let creating = $state(false);
	let createValues = $state(NEW_KEY);
	let createRefusal = $state<Refusal>();
	let created = $state<{ name: string; key: string; sources: 'all' | string[] }>();
	let copied = $state(false);
	let askClose = $state(false);
	/** A key is being created: it may exist already, so the dialog waits for the answer. */
	let busy = $state(false);
	// The list lacks a new key, or one that may exist although no answer came.
	let listStale = false;

	function openNew() {
		if (!busy) {
			createValues = NEW_KEY;
			createRefusal = undefined;
			created = undefined;
			copied = false;
			opened++;
		}
		creating = true;
	}

	const linkTo = (name: string) => ({
		href: `${resolve('/account/api-keys')}?${new URLSearchParams({ search: name })}`,
		label: m.apikeys_created_show()
	});

	let dialogWasOpen = false;
	$effect(() => {
		if (!creating && created) {
			// A filter, or keys on other pages, may keep the new one out of view.
			const hidden = data.filtered || data.total >= PAGE_SIZE;
			say(m.apikeys_created({ name: created.name }), {
				link: hidden ? linkTo(created.name) : undefined
			});
			// The key leaves the page with its dialog.
			created = undefined;
		}
		const dialogOpen = creating || editOpen;
		if (dialogWasOpen && !dialogOpen) void afterDialog();
		dialogWasOpen = dialogOpen;
	});

	async function afterDialog() {
		await keepFocus();
		if (!listStale) return;
		// A server out of reach would replace the page by the error page.
		const answer = await fetch(page.url.href, { method: 'HEAD' }).catch(() => undefined);
		if (!answer?.ok) return;
		listStale = false;
		await invalidateAll();
		await keepFocus();
	}

	/** Gives the focus a place when the control that opened the dialog is gone. */
	async function keepFocus() {
		await tick();
		const focused = document.activeElement;
		// A button in the closed dialog keeps the focus until the browser next renders.
		if (focused && focused !== document.body && focused.checkVisibility()) return;
		// "New key" stands in the head of the page or in the empty list.
		const newKey = document.querySelector<HTMLElement>('.primary[aria-haspopup="dialog"]');
		(newKey ?? document.querySelector('h1'))?.focus();
	}

	/** Whether the dialog may close: a key not copied yet would be lost, so that is asked first. */
	function mayCloseNew(): boolean {
		if (busy) return false;
		if (created && !copied) askClose = true;
		return !askClose;
	}
	const closeNew = () => {
		if (mayCloseNew()) creating = false;
	};

	beforeNavigate((navigation) => {
		if (!busy && !(created && !copied)) return;
		navigation.cancel();
		// Closing the browser tab or loading another site: only the browser itself can ask.
		if (!busy && navigation.type !== 'leave') askClose = true;
	});

	// The start page links here to create a key straight away, the queries without results to change one.
	afterNavigate(() => {
		const name = page.url.searchParams.get('edit');
		if (!page.url.searchParams.has('new') && name === null) return;
		const named = data.keys.rows.filter((key) => key.name === name);
		if (name === null) openNew();
		// Two keys may share a name: then the list shows both to choose from.
		else if (named.length === 1) openEdit(named[0]);
		// Out of the address, or a reload would open the dialog again.
		const url = new URL(page.url.href);
		url.searchParams.delete('new');
		url.searchParams.delete('edit');
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- this page with another query
		void goto(url, { replace: true, reset: false });
	});

	let editOpen = $state(false);
	let editing = $state<Key>();
	let editValues = $state(NEW_KEY);
	let editRefusal = $state<Refusal>();

	function openEdit(key: Key) {
		editing = key;
		editValues = {
			name: key.name,
			allSources: key.sources === 'all',
			sources: key.sources === 'all' ? [] : key.sources,
			validUntil: key.validUntil ?? ''
		};
		editRefusal = undefined;
		opened++;
		editOpen = true;
	}

	const createSubmit = submitWithMessage({
		noAnswer: m.apikeys_error_no_answer(),
		onfailure: (answer) => {
			createRefusal = answer;
			createValues = (answer?.values as KeyValues | undefined) ?? createValues;
			if (answer?.gone) void invalidateAll();
		}
	});
	const submitNew: SubmitFunction = (input) => {
		const done = createSubmit(input);
		if (typeof done !== 'function') return;
		busy = true;
		return async (output) => {
			const { result } = output;
			busy = false;
			// A browser may close a dialog in spite of `cancel`.
			creating = true;
			listStale ||= result.type === 'success' || result.type === 'error';
			if (result.type !== 'success') return done(output);
			// The form gives way to the key: nothing is left to send a second time. The list waits until
			// the dialog closes, since a refresh that fails would replace the page and the key with it.
			// `update` would also keep the key in `page.form`.
			copied = false;
			// A long form was scrolled down to its end: the key starts with its title.
			output.formElement.closest('dialog')?.scrollTo(0, 0);
			created = result.data?.created as typeof created;
		};
	};

	const nameOf = (slug: string) =>
		data.sources.find((source) => source.slug === slug)?.name ?? slug;

	const editSubmit = submitWithMessage({
		onfailure: (answer) => {
			editRefusal = answer;
			editValues = (answer?.values as KeyValues | undefined) ?? editValues;
			if (answer?.gone) void invalidateAll();
		},
		onsuccess: async (result) => {
			if (result.type !== 'success') return;
			const { id, name } = result.data?.updated as { id: number; name: string };
			editOpen = false;
			// Once the dialog is gone: nothing behind it is announced before.
			await tick();
			// Its new name, sources or expiry may have taken it out of view.
			const listed = data.keys.rows.some((key) => key.id === id);
			say(m.apikeys_updated({ name }), { link: listed ? undefined : linkTo(name) });
		}
	});

	/** A refusal goes once the field it is about changes. */
	const createCorrected = (field: string) => {
		if (field && field === createRefusal?.field) createRefusal = undefined;
	};
	const editCorrected = (field: string) => {
		if (field && field === editRefusal?.field) editRefusal = undefined;
	};
</script>

{#snippet keyFields(
	formId: string,
	values: KeyValues,
	refusal: Refusal | undefined,
	corrected: (field: string) => void,
	kept: string[] = []
)}
	{@const choices = data.sources.filter(
		(source) => source.visibility === 'internal' || kept.includes(source.slug)
	)}
	<div class="stacked">
		<TextField
			label={m.field_name()}
			name="name"
			required
			maxlength={MAX_NAME_LENGTH}
			value={values.name}
			mono
			aria-describedby="{formId}-name-hint"
			error={fieldError(refusal, 'name')}
		/>
		<p class="hint" id="{formId}-name-hint">{m.apikeys_name_hint()}</p>
	</div>
	<fieldset>
		<legend>{m.apikeys_scope()}</legend>
		<ChoiceField
			type="radio"
			name="scope"
			value="all"
			checked={values.allSources}
			onchange={() => (values.allSources = true)}
			label={m.apikeys_scope_all()}
		/>
		<ChoiceField
			type="radio"
			name="scope"
			value="selected"
			checked={!values.allSources}
			onchange={() => (values.allSources = false)}
			label={m.apikeys_scope_selected()}
			error={fieldError(refusal, 'scope')}
		/>
		<!-- Hidden, not removed: a choice made before survives switching back and forth. -->
		<div class="sources" hidden={values.allSources}>
			<SourcePicker
				sources={choices}
				selected={values.sources}
				label={m.apikeys_scope_selected_sources()}
				onpick={() => corrected('scope')}
			/>
			<p class="hint">
				{choices.some((source) => source.visibility === 'public')
					? m.apikeys_scope_public_kept()
					: m.apikeys_scope_public_hint()}
			</p>
		</div>
	</fieldset>
	<div class="stacked">
		<TextField
			label={m.apikeys_valid_until()}
			name="validUntil"
			type="date"
			min={data.today}
			value={values.validUntil}
			aria-describedby="{formId}-until-hint"
			error={fieldError(refusal, 'validUntil')}
		/>
		<p class="hint" id="{formId}-until-hint">{m.apikeys_valid_until_hint()}</p>
	</div>
{/snippet}

<!-- A browser may keep the page as it was for its back button. -->
<svelte:window
	onpagehide={() => {
		created = undefined;
		creating = false;
	}}
/>

<PageHead title={m.api_keys()}>
	{#snippet action()}
		{#if data.total > 0}
			<button type="button" class="primary" aria-haspopup="dialog" onclick={openNew}
				>{m.apikeys_new()}</button
			>
		{/if}
	{/snippet}
	<p>{m.apikeys_lead()}</p>
	<p>{m.apikeys_lead_missed()}</p>
</PageHead>

<section class="sheet only" aria-label={m.api_keys()}>
	{#if data.total === 0}
		<!-- Set on the first login of a new account: the key is what it came for. -->
		<EmptyState
			text={page.url.searchParams.has('welcome')
				? m.apikeys_welcome({ name: page.data.instanceTitle })
				: m.apikeys_none()}
			action={{ label: m.apikeys_new(), onclick: openNew }}
		/>
	{:else}
		<DataTable
			label={m.apikeys_list()}
			list={data.keys}
			key={(key) => key.id}
			search={searchable ? m.apikeys_search_own() : undefined}
			filters={searchable ? [keyStatusFilter()] : []}
			columns={[
				{ label: m.field_name(), sort: 'name' },
				{ label: m.apikeys_reads() },
				{ label: m.apikeys_last_used_heading(), sort: 'used', descending: true },
				{ label: m.requests_count(), hint: m.requests_hint() },
				{ label: m.apikeys_valid_until_heading(), sort: 'validUntil' },
				{ label: m.users_actions() }
			]}
		>
			{#snippet row(key)}
				<th scope="row"><code>{key.name}</code></th>
				<td><KeyScope sources={key.sources} /></td>
				<td>
					<KeyLastUse
						lastUsedAt={key.lastUsedAt}
						createdAt={key.createdAt}
						timeZone={data.timeZone}
					/>
				</td>
				<td><RequestsPerDay days={key.requests} /></td>
				<td><KeyExpiry validUntil={key.validUntil} today={data.today} /></td>
				<td class="action">
					<ActionMenu label={m.source_actions_named({ name: key.name })}>
						<button
							type="button"
							aria-haspopup="dialog"
							aria-label={m.apikeys_edit_named({ name: key.name })}
							onclick={() => openEdit(key)}>{m.apikeys_edit()}</button
						>
						<ConfirmAction
							action="?/revoke"
							title={m.apikeys_revoke_title({ name: key.name })}
							consequence={revokeConsequence(key, data.timeZone)}
							danger
							label={m.apikeys_revoke()}
							buttonLabel={m.apikeys_revoke_named({ name: key.name })}
							success={m.apikeys_revoked({ name: key.name })}
						>
							<input type="hidden" name="id" value={key.id} />
						</ConfirmAction>
					</ActionMenu>
				</td>
			{/snippet}
			{#snippet empty()}<p class="muted">{m.list_no_match()}</p>{/snippet}
		</DataTable>
	{/if}
</section>

{#if data.total > 0}
	<section class="sheet" aria-labelledby="connect">
		<h2 id="connect">{m.apikeys_connect_heading()}</h2>
		<ConnectAgent origin={data.origin} mcpName={data.mcpName} />
	</section>
{/if}

<Dialog
	bind:open={creating}
	title={created ? m.apikeys_created_title({ name: created.name }) : m.apikeys_new()}
	mayClose={mayCloseNew}
>
	{#if created}
		{@const { key } = created}
		<p id="created-note">
			{created.sources === 'all'
				? m.apikeys_created_reads_all()
				: m.apikeys_created_reads({ sources: created.sources.map(nameOf).join(', ') })}
			<strong>{m.apikeys_created_once()}</strong>
		</p>
		<!-- Copied by hand counts too: without https the browser offers no button. -->
		<div
			class="copies"
			role="group"
			oncopy={() => {
				if (getSelection()?.toString().includes(key)) copied = true;
			}}
		>
			<ShownOnce
				value={key}
				copyLabel={m.apikeys_copy()}
				describedBy="created-note"
				main
				oncopied={() => (copied = true)}
			/>
			<ConnectAgent
				origin={data.origin}
				mcpName={data.mcpName}
				apiKey={key}
				oncopied={() => (copied = true)}
			/>
		</div>
	{:else}
		{#key opened}
			<form
				id="create-key"
				method="post"
				action="?/create"
				novalidate
				use:enhance={submitNew}
				oninput={(event) => createCorrected((event.target as HTMLInputElement).name)}
			>
				{@render keyFields('create-key', createValues, createRefusal, createCorrected)}
				<FormError message={createRefusal?.field ? undefined : createRefusal?.error} />
			</form>
		{/key}
	{/if}
	{#snippet actions()}
		{#if created}
			<button type="button" onclick={closeNew}>{m.dialog_done()}</button>
		{:else}
			<button type="button" disabled={busy} onclick={closeNew}>{m.dialog_cancel()}</button>
			<button class="primary" form="create-key">{m.apikeys_submit()}</button>
		{/if}
	{/snippet}
</Dialog>

<ConfirmDialog
	bind:open={askClose}
	title={m.apikeys_uncopied_title()}
	consequence={m.apikeys_uncopied_consequence()}
	cancelLabel={m.apikeys_uncopied_back()}
	confirmLabel={m.apikeys_uncopied_confirm()}
	danger
	onconfirm={() => {
		askClose = false;
		creating = false;
	}}
/>

<Dialog
	bind:open={editOpen}
	title={editing ? m.apikeys_edit_title({ name: editing.name }) : m.apikeys_edit()}
>
	{#if editing}
		{#key opened}
			<form
				id="edit-key"
				method="post"
				action="?/update"
				novalidate
				use:enhance={editSubmit}
				oninput={(event) => editCorrected((event.target as HTMLInputElement).name)}
			>
				<input type="hidden" name="id" value={editing.id} />
				{#if editing.sources.length === 0}
					<p class="hint">{m.apikeys_sources_deleted()}</p>
				{/if}
				<!-- A public source chosen for the key before stays in view. -->
				{@render keyFields(
					'edit-key',
					editValues,
					editRefusal,
					editCorrected,
					editing.sources === 'all' ? [] : editing.sources
				)}
				<FormError message={editRefusal?.field ? undefined : editRefusal?.error} />
			</form>
		{/key}
	{/if}
	{#snippet actions()}
		<button type="button" onclick={() => (editOpen = false)}>{m.dialog_cancel()}</button>
		<button class="primary" form="edit-key">{m.apikeys_change_submit()}</button>
	{/snippet}
</Dialog>

<style>
	fieldset {
		display: grid;
		gap: var(--s2);
	}
	.stacked {
		display: grid;
		gap: var(--s1);
	}
	.sources:not([hidden]) {
		display: grid;
		gap: var(--s2);
		padding-inline-start: 30px;
	}
	.hint {
		color: var(--muted);
		font-size: var(--fs-3);
	}
	.copies {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--s4);
	}
	th code {
		overflow-wrap: anywhere;
	}
	.action {
		width: 1%;
	}
	form {
		display: grid;
		gap: var(--s4);
	}
</style>
