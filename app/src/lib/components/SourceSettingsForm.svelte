<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import ChoiceField from './ChoiceField.svelte';
	import ConfirmDialog from './ConfirmDialog.svelte';
	import CopyButton from './CopyButton.svelte';
	import DateTime from './DateTime.svelte';
	import FieldError from './FieldError.svelte';
	import FormSection from './FormSection.svelte';
	import NameField from './NameField.svelte';
	import ScheduleField from './ScheduleField.svelte';
	import TextAreaField from './TextAreaField.svelte';
	import TextField from './TextField.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isLogin } from '#lib/login-address.js';
	import { fieldError, submitWithMessage, type Refusal, type SubmitResult } from '#lib/forms.js';
	import { MAX_NAME_LENGTH } from '#lib/slug.js';
	import { VISIBILITY_LABEL } from '#lib/visibility-label.js';
	import type { SyncErrorKind } from '#lib/server/sync/error-kind.js';
	import {
		addExclusions,
		repositoryPath,
		type OverlapFix,
		type SourceFields
	} from '#lib/source-fields.js';

	/**
	 * The settings of a source. A saved one posts to `?/save`, with a connection test posting to
	 * `?/test`. A new one is entered in two steps: the repository, posted to `?/check`, then the
	 * name, schedule and visibility, posted to `?/save` with everything of the first step. Adding the
	 * exclusions that end an overlap checks it again. Its buttons are in `SourceSettingsFooter`.
	 * Saving a source as public asks first. An entered token comes back only encrypted, in
	 * `encryptedToken`, and the field is emptied once it did.
	 */
	let {
		id,
		step = 1,
		found,
		values,
		refusal,
		access,
		source,
		tokenUnreadable = false,
		synced = false,
		keysWithout = 0,
		globalSchedule,
		timeZone,
		nextCheck,
		syncError,
		syncsPaused = false,
		instanceTitle
	}: {
		/** Names the form for the buttons outside of it. */
		id: string;
		/** Which step of a new source shows; a saved one has none. */
		step?: 1 | 2;
		/** What the first step found in the repository, and the name it suggested. */
		found?: { pages: number; wholeRepository: boolean; name: string };
		values: SourceFields & { removeToken: boolean; encryptedToken: string };
		/** Why the last save or test was refused; `overlapFixes` ask for the confirmation box. */
		refusal?: Refusal & { overlapFixes?: OverlapFix[] };
		/** The answer of the last connection test. */
		access?: { message: string } | Refusal;
		/** The saved source; undefined for a new one. */
		source?: {
			name: string;
			visibility: string;
			hasToken: boolean;
			schedule: string | null;
			path: string;
		};
		/** The stored token does not decrypt with the key of this instance. */
		tokenUnreadable?: boolean;
		/** Whether agents may know IDs of its pages. */
		synced?: boolean;
		/** How many API keys lose the source once it is internal. */
		keysWithout?: number;
		globalSchedule: string;
		timeZone: string;
		/** When polling checks the source next; undefined while it is paused. */
		nextCheck?: string;
		/** What the last sync failed for: the section to correct it in opens. */
		syncError?: SyncErrorKind | null;
		/** While all syncs are paused, saving a new source starts none. */
		syncsPaused?: boolean;
		instanceTitle: string;
	} = $props();

	// More than a documentation usually has: rather a whole repository entered by mistake.
	const MANY_PAGES = 1000;

	// The boxes that save a source although the server warned.
	const CONFIRMATIONS = ['confirmOverlap', 'confirmEmpty'];

	const checking = $derived(!source && step === 1);

	// Saving a source as public opens it to everyone: asked once, then the same submit again.
	let askPublic = $state(false);
	let publicConfirmed = false;
	let pendingSubmitter: HTMLElement | null = null;
	let formElement = $state<HTMLFormElement>();

	// Runs before the submit handler of `enhance`, which it keeps from posting until confirmed.
	function confirmPublic(event: SubmitEvent) {
		const saving = !checking && !event.submitter?.hasAttribute('formaction');
		const form = event.currentTarget as HTMLFormElement;
		const data = new FormData(form, event.submitter);
		const becomesPublic = data.get('visibility') === 'public' && source?.visibility !== 'public';
		// Refused by the server until it is ticked: asked before, the question would come twice.
		const refused = CONFIRMATIONS.some((name) => {
			const box = form.elements.namedItem(name);
			return box instanceof HTMLInputElement && !box.checked;
		});
		if (!saving || publicConfirmed || !becomesPublic || refused) {
			publicConfirmed = false;
			return;
		}
		event.preventDefault();
		event.stopImmediatePropagation();
		pendingSubmitter = event.submitter;
		askPublic = true;
	}

	// Submitting by Enter clicks the hidden button: the visible one submits in its place, so that it
	// shows that its action is running.
	function passOn(event: MouseEvent) {
		const visible = document.querySelector<HTMLElement>(`button.primary[form="${id}"]`);
		if (!visible) return;
		event.preventDefault();
		visible.click();
	}

	// Compared as they would be sent, so an undone change is none. The snapshot is what was loaded or
	// saved last.
	const sent = () =>
		formElement ? new URLSearchParams([...new FormData(formElement)] as [string, string][]) : '';
	let savedFields = '';
	onMount(() => forget());
	// A refresh brings what was saved elsewhere into the fields nobody typed into: no input to lose.
	let untouched = false;
	$effect.pre(() => {
		void values;
		untouched = untrack(() => formElement !== undefined && !unsaved());
	});
	$effect(() => {
		void values;
		if (untouched) forget();
	});

	/** Whether something was entered that is not saved yet. */
	export function unsaved(): boolean {
		return String(sent()) !== savedFields;
	}

	/** Takes what is entered as settled, before the page moves on by itself. */
	export function forget() {
		savedFields = String(sent());
	}

	/** Opens the section of a field and puts the focus there. */
	export async function showField(name: string) {
		const section = SECTION_OF_FIELD[name];
		if (!section) return;
		opened[section] = true;
		await tick();
		const field = formElement?.elements.namedItem(name);
		if (!(field instanceof HTMLElement)) return;
		field.focus({ preventScroll: true });
		field.scrollIntoView({ block: 'center' });
	}

	// The next step starts at its first field; the button that led there may be gone.
	// svelte-ignore state_referenced_locally
	let shownStep = step;
	$effect(() => {
		if (step === shownStep) return;
		shownStep = step;
		const first = formElement?.elements.namedItem(step === 1 ? 'gitUrl' : 'name');
		if (first instanceof HTMLElement) first.focus();
	});

	type Section = 'repository' | 'access' | 'schedule' | 'general';
	const SECTION_OF_FIELD: Record<string, Section> = {
		name: 'general',
		description: 'general',
		docsUrl: 'general',
		gitUrl: 'repository',
		branch: 'repository',
		path: 'repository',
		exclusions: 'repository',
		confirmOverlap: 'repository',
		confirmEmpty: 'repository',
		token: 'access',
		schedule: 'schedule'
	};
	const SECTION_OF_ERROR: Record<SyncErrorKind, Section> = {
		path: 'repository',
		branch: 'repository',
		unreachable: 'repository',
		redirect: 'repository',
		forbidden: 'repository',
		noAddress: 'repository',
		deadline: 'repository',
		aborted: 'repository',
		noPage: 'repository',
		access: 'access',
		// No field is known: most of what a sync reads stands there.
		unknown: 'repository'
	};

	// Everything of a new source is still to be filled in.
	// svelte-ignore state_referenced_locally
	const opened = $state<Record<Section, boolean>>({
		repository: !source || (syncError ? SECTION_OF_ERROR[syncError] === 'repository' : false),
		access:
			!source || tokenUnreadable || (syncError ? SECTION_OF_ERROR[syncError] === 'access' : false),
		schedule: !source,
		general: !source
	});
	// A sync may fail, and a field be refused, while its section is closed.
	$effect(() => {
		const section = syncError && SECTION_OF_ERROR[syncError];
		if (section) opened[section] = true;
	});
	$effect(() => {
		const section = refusal?.field && SECTION_OF_FIELD[refusal.field];
		if (section) opened[section] = true;
	});

	// The overlap to confirm, with the tick, outlasts a save refused for another reason: that answer
	// does not name it again.
	let overlap = $state.raw<{
		error: string;
		fixes: OverlapFix[];
		/** Whether the fix of this source is among what is entered now. */
		added?: boolean;
		location: string;
	}>();
	const locationWith = (exclusions: string) =>
		JSON.stringify([values.gitUrl, values.path, exclusions]);
	function followOverlap() {
		const location = locationWith(values.exclusions);
		if (refusal?.overlapFixes) {
			if (refusal.overlapFixes !== overlap?.fixes)
				overlap = { error: refusal.error, fixes: refusal.overlapFixes, location };
		} else if (!(refusal || access) || overlap?.location !== location) overlap = undefined;
	}
	// Once at the start too: without JavaScript the answer comes as a new page.
	followOverlap();
	$effect(() => {
		void [refusal, access, values];
		untrack(followOverlap);
	});
	// The box whose notice stood there already when a save without the tick was refused again.
	let tickMissing = $state<string>();
	const overlapOpen = $derived(overlap?.fixes.some(({ source }) => source || !overlap?.added));

	let addedText = $state<HTMLElement>();
	async function addFix(exclusions: string[]) {
		const field = formElement?.elements.namedItem('exclusions');
		if (!overlap || !(field instanceof HTMLTextAreaElement)) return;
		field.value = addExclusions(field.value, exclusions);
		field.dispatchEvent(new Event('input', { bubbles: true }));
		overlap = { ...overlap, added: true, location: locationWith(field.value) };
		await tick();
		// Its button is gone.
		addedText?.focus();
	}

	// What a closed section names: as entered, not only as stored.
	let entered = $state.raw<Record<string, string>>();
	function readEntered() {
		if (!formElement) return;
		entered = Object.fromEntries(
			[...new FormData(formElement)].map(([name, value]) => [name, String(value)])
		);
	}
	// New values come with every refresh, and the fields keep what was typed.
	$effect(() => {
		void values;
		readEntered();
	});
	const shown = $derived({
		path: entered?.path ?? values.path,
		name: entered?.name ?? values.name,
		schedule: (entered?.schedule ?? values.schedule).trim(),
		visibility: (entered?.visibility ?? values.visibility) as typeof values.visibility,
		token:
			entered?.token ||
			(values.encryptedToken && !(entered && 'discardToken' in entered)) ||
			(source?.hasToken && !(entered ? 'removeToken' in entered : values.removeToken))
	});

	// Where nothing would be left to index: its notice goes with the first change of that, and the
	// server counts again.
	const pagesFrom = (fields: Record<string, unknown>) =>
		JSON.stringify(
			['gitUrl', 'branch', 'path', 'exclusions'].map((name) =>
				String(fields[name] ?? '').replaceAll('\r\n', '\n')
			)
		);
	// Set from the start only without JavaScript, where the answer comes as a new page.
	// svelte-ignore state_referenced_locally
	let emptyFrom = $state(refusal?.field === 'confirmEmpty' ? pagesFrom({ ...values }) : undefined);
	const empty = $derived(emptyFrom === pagesFrom(entered ?? { ...values }));

	const reachable = $derived(access && 'message' in access ? access.message : undefined);
	// The field changed since it was refused.
	let corrected = $state<string>();
	// Until it is replaced or removed.
	const tokenLost = $derived(
		tokenUnreadable &&
			!values.encryptedToken &&
			!(entered ? entered.token || 'removeToken' in entered : values.removeToken)
	);
	const errorAt = (field: string) => (field === corrected ? undefined : fieldError(refusal, field));
</script>

{#snippet schedule()}
	{@const withdrawn = source?.visibility === 'public' && shown.visibility === 'internal'}
	<FormSection
		title={m.source_section_schedule()}
		value={[VISIBILITY_LABEL[shown.visibility](), shown.schedule].filter(Boolean).join(', ')}
		bind:open={opened.schedule}
	>
		<ScheduleField
			label={m.field_schedule({ schedule: globalSchedule })}
			name="schedule"
			value={values.schedule}
			error={errorAt('schedule')}
			{globalSchedule}
			{timeZone}
		/>
		<!-- Only what is stored has a next check. -->
		{#if source && nextCheck && shown.schedule === (source.schedule ?? '')}
			<p class="hint">
				{m.source_next_check()}
				<DateTime value={nextCheck} {timeZone} />
			</p>
		{/if}
		<fieldset>
			<legend>{m.visibility()}</legend>
			<ChoiceField
				type="radio"
				name="visibility"
				value="internal"
				checked={values.visibility === 'internal'}
				label={m.field_visibility_internal({ name: instanceTitle })}
				aria-describedby={withdrawn ? 'visibility-withdrawn' : undefined}
			/>
			<ChoiceField
				type="radio"
				name="visibility"
				value="public"
				checked={values.visibility === 'public'}
				label={m.field_visibility_public({ name: instanceTitle })}
			/>
			{#if source}
				<!-- Present while empty: a live region announces only what is added to it. -->
				<div role="status" class:sr-only={!withdrawn}>
					{#if withdrawn}
						<p class="notice warn" id="visibility-withdrawn">
							{m.field_visibility_withdrawn()}
							{#if keysWithout > 0}{m.field_visibility_withdrawn_keys({ count: keysWithout })}{/if}
						</p>
					{/if}
				</div>
			{/if}
		</fieldset>
	</FormSection>
{/snippet}

{#snippet general()}
	<FormSection title={m.source_section_general()} value={shown.name} bind:open={opened.general}>
		{#if source}
			<TextField
				label={m.field_name()}
				name="name"
				required
				maxlength={MAX_NAME_LENGTH}
				value={values.name}
				error={errorAt('name')}
			/>
		{:else}
			<div class="stacked">
				<NameField
					label={m.field_name()}
					name="name"
					value={values.name}
					aria-describedby="name-hint"
					error={errorAt('name')}
				/>
				<p class="hint" id="name-hint">{m.field_name_hint({ max: MAX_NAME_LENGTH })}</p>
			</div>
		{/if}
		<div class="stacked">
			<TextField
				label={m.field_description()}
				name="description"
				value={values.description}
				aria-describedby="description-hint"
			/>
			<p class="hint" id="description-hint">{m.field_description_hint()}</p>
		</div>
		{#if source}
			<div class="stacked">
				<TextField
					label={m.field_docs_url()}
					name="docsUrl"
					type="url"
					value={values.docsUrl}
					aria-describedby="docs-url-hint"
					error={errorAt('docsUrl')}
				/>
				<p class="hint" id="docs-url-hint">{m.field_docs_url_hint()}</p>
			</div>
		{/if}
	</FormSection>
{/snippet}

{#snippet overlapNotice()}
	{#if overlap}
		<!-- Another overlap is confirmed anew. -->
		{#key overlap.fixes}
			<div class="confirm">
				<div class="notice" class:warn={overlapOpen} role="alert">
					{#if overlapOpen}<p id="overlap-warning">{overlap.error}</p>{/if}
					{#each overlap.fixes as { source: other, exclusions }, index (index)}
						{#if !other && overlap.added}
							<p tabindex="-1" bind:this={addedText}>{m.overlap_fix_added()}</p>
						{:else}
							<p>{other ? m.overlap_fix_other({ name: other }) : m.overlap_fix_here()}</p>
							<div class="fix">
								<code>{exclusions.join('\n')}</code>
								<!-- Together, so that they wrap as one. -->
								<div class="fix">
									{#if !other}
										{#if source}
											<button type="button" onclick={() => addFix(exclusions)}
												>{m.overlap_fix_add()}</button
											>
										{:else}
											<!-- Added by the server, which counts the pages left: entered here, they would
											stay with the old count when the check fails. -->
											<button
												formaction="?/check"
												name="addExclusions"
												value={exclusions.join('\n')}>{m.overlap_fix_add()}</button
											>
										{/if}
									{/if}
									<CopyButton value={exclusions.join('\n')} label={m.overlap_fix_copy()} />
								</div>
							</div>
						{/if}
					{/each}
				</div>
				{#if overlapOpen}
					<ChoiceField
						name="confirmOverlap"
						label={m.field_confirm_overlap()}
						error={tickMissing === 'confirmOverlap' ? m.error_overlap_unconfirmed() : undefined}
						onchange={() => (tickMissing = undefined)}
						aria-describedby="overlap-warning"
					/>
				{/if}
			</div>
		{/key}
	{/if}
{/snippet}

{#snippet emptyNotice()}
	{#if empty}
		<div class="confirm">
			<p class="notice warn" id="empty-warning" role="alert">{m.source_found_none()}</p>
			<ChoiceField
				name="confirmEmpty"
				label={m.field_confirm_empty()}
				error={tickMissing === 'confirmEmpty' ? m.error_empty_unconfirmed() : undefined}
				onchange={() => (tickMissing = undefined)}
				aria-describedby="empty-warning"
			/>
		</div>
	{/if}
{/snippet}

{#snippet path()}
	{@const moved = source && synced && repositoryPath(shown.path) !== repositoryPath(source.path)}
	<div class="stacked">
		<TextField
			label={m.field_path()}
			name="path"
			value={values.path}
			mono
			aria-describedby={moved ? 'path-hint path-changed' : 'path-hint'}
			error={errorAt('path')}
		/>
		<p class="hint" id="path-hint">{m.field_path_hint()}</p>
		{#if source}
			<!-- Present while empty: a live region announces only what is added to it. -->
			<div role="status" class:sr-only={!moved}>
				{#if moved}<p class="notice warn" id="path-changed">{m.field_path_changed()}</p>{/if}
			</div>
		{/if}
	</div>
{/snippet}

<!-- In place: the connection test answers without reloading what was typed and where it was
scrolled to; saving a new source leads to it. -->
<form
	{id}
	class="source-form"
	method="post"
	action={checking ? '?/check' : '?/save'}
	novalidate
	bind:this={formElement}
	onsubmit={confirmPublic}
	oninput={(event) => {
		readEntered();
		const field = (event.target as HTMLInputElement).name;
		if (field === refusal?.field) corrected = field;
	}}
	use:enhance={(input) => {
		const saving = input.action.search === '?/save';
		const isNew = !source;
		const name = String(input.formData.get('name'));
		const asked = CONFIRMATIONS.filter(
			(box) => saving && input.formElement.elements.namedItem(box)
		);
		tickMissing = undefined;
		const submit = submitWithMessage({
			at: 'save',
			atNextPage: 'panel',
			success: (result) => {
				if (!saving) return undefined;
				if (isNew)
					return syncsPaused ? m.source_created_syncs_paused({ name }) : m.source_created({ name });
				const reindexing = result.type === 'success' && result.data?.reindexing === true;
				return reindexing ? m.source_saved_sync({ name }) : m.source_saved({ name });
			}
		})(input) as SubmitResult;
		return async (output) => {
			// The session had ended: nothing came back, so what is entered stays until the user leaves.
			if (output.result.type === 'redirect' && isLogin(output.result.location))
				return submit(output);
			// A new source leads to itself, saved.
			if (output.result.type === 'redirect') forget();
			const refused = output.result.type === 'failure' && String(output.result.data?.field);
			tickMissing = asked.find((box) => box === refused);
			if (refused) {
				// Out of the page for a moment: the same message again would not be announced.
				corrected = refusal?.field;
				await tick();
			}
			await submit({
				...output,
				update: async (options) => {
					await output.update(options);
					corrected = undefined;
					if (refused === 'confirmEmpty') {
						readEntered();
						emptyFrom = entered && pagesFrom(entered);
					} else if (saving && output.result.type === 'success') emptyFrom = undefined;
				}
			});
			// The button that adds exclusions is gone with the overlap.
			if (
				input.action.search === '?/check' &&
				output.result.type === 'success' &&
				document.activeElement === document.body
			)
				input.formElement.querySelector<HTMLElement>('[name="name"]')?.focus();
			// The answer carries an entered token back only encrypted; as after a reload, the page
			// keeps no plain copy of it. A failed request brings none back.
			const token = input.formElement.elements.namedItem('token');
			if (output.result.type !== 'error' && token instanceof HTMLInputElement) {
				token.value = '';
				readEntered();
			}
			if (saving && output.result.type === 'success') forget();
		};
	}}
>
	<!-- Enter in a field submits with the first submit button: saving or the next step, not the
	connection test further down. -->
	<button class="default-submit" tabindex="-1" aria-hidden="true" onclick={passOn}></button>
	<!-- Hidden like the stars it explains; screen readers announce `required` instead. -->
	<p class="hint" aria-hidden="true">{m.source_required_legend()}</p>
	<!-- Hidden, not removed: every post carries both steps. -->
	<div hidden={!source && !checking}>
		<!-- After a failed sync the notice above says what to correct: the field for it stays in view. -->
		<FormSection
			title={m.source_section_repository()}
			value={shown.path || m.source_whole_repository()}
			lead={syncError ? undefined : m.source_section_repository_lead()}
			bind:open={opened.repository}
		>
			{#if source}{@render path()}{/if}
			<div class="stacked">
				<TextField
					label={m.field_git_url()}
					name="gitUrl"
					type="url"
					required
					value={values.gitUrl}
					aria-describedby="git-url-hint"
					error={errorAt('gitUrl')}
				/>
				<p class="hint" id="git-url-hint">{m.field_git_url_hint()}</p>
			</div>
			<TextField
				label={m.field_branch()}
				name="branch"
				required
				value={values.branch}
				mono
				error={errorAt('branch')}
			/>
			{#if !source}{@render path()}{/if}
			<TextAreaField
				label={m.field_exclusions()}
				name="exclusions"
				value={values.exclusions}
				error={errorAt('exclusions')}
			/>
			{#if source}
				{@render emptyNotice()}
				{@render overlapNotice()}
			{/if}
		</FormSection>
		<FormSection
			title={m.source_section_access()}
			value={shown.token ? m.source_with_token() : m.source_without_token()}
			bind:open={opened.access}
		>
			<p class="muted">
				{m.source_section_access_lead()}
				<!-- In a tab of its own: what is typed here would be gone with the page. -->
				<a
					href="https://elnebuloso.github.io/grimoire/admin/#access-tokens-per-git-host"
					target="_blank">{m.source_token_handbook()}</a
				>
			</p>
			<div class="fields">
				<TextField label={m.field_username()} name="username" value={values.username} />
				<div class="stacked">
					<TextField
						label={values.encryptedToken
							? m.field_token_entered()
							: source?.hasToken
								? tokenUnreadable
									? m.field_token_unreadable()
									: m.field_token_stored()
								: m.field_token_none_stored()}
						name="token"
						type="password"
						autocomplete="off"
						aria-describedby={tokenLost && !errorAt('token') ? 'token-unreadable' : undefined}
						error={errorAt('token')}
					/>
					<!-- Not as the error of the field, which would take the focus from whoever opens the form. -->
					{#if tokenLost && !errorAt('token')}
						<FieldError message={m.error_stored_token_unreadable()} id="token-unreadable" />
					{/if}
					{#if values.encryptedToken}
						<ChoiceField name="discardToken" label={m.field_remove_entered_token()} />
					{:else if source?.hasToken}
						<ChoiceField
							name="removeToken"
							checked={values.removeToken}
							label={m.field_remove_stored_token()}
						/>
					{/if}
				</div>
			</div>
			<input type="hidden" name="encryptedToken" value={values.encryptedToken} />
			{#if source}
				{#if access && 'error' in access}
					<p class="notice alert" role="alert">{access.error}</p>
				{/if}
				<!-- Present while empty: a live region announces only what is added to it. -->
				<div role="status" class:sr-only={!reachable}>
					{#if reachable}
						<p class="notice reachable">
							<CircleCheck size={18} aria-hidden="true" />
							{reachable}
						</p>
					{/if}
				</div>
				<button class="test" formaction="?/test">{m.access_test()}</button>
			{/if}
		</FormSection>
	</div>
	{#if source}
		{@render schedule()}
		{@render general()}
	{:else}
		<!-- Present while empty, as above, so outside of what the first step hides. -->
		<div role="status" class:sr-only={checking || !found}>
			{#if found && !checking}
				<div class="found">
					<p class="notice">{m.source_found({ count: found.pages })}</p>
					{#if found.wholeRepository || found.pages === 0 || found.pages > MANY_PAGES}
						<div class="notice warn">
							{#if found.wholeRepository}<p>{m.source_found_whole()}</p>{/if}
							{#if found.pages === 0}<p>{m.source_found_none()}</p>{/if}
							{#if found.pages > MANY_PAGES}<p>{m.source_found_many()}</p>{/if}
						</div>
					{/if}
				</div>
			{/if}
		</div>
		<div hidden={checking}>
			<input type="hidden" name="suggestedName" value={found?.name ?? ''} />
			{@render overlapNotice()}
			{@render general()}
			{@render schedule()}
		</div>
	{/if}
</form>
<ConfirmDialog
	bind:open={askPublic}
	title={m.source_public_title({ name: shown.name || m.source_new() })}
	consequence={m.source_public_consequence({ instance: instanceTitle })}
	confirmLabel={m.source_public_confirm()}
	onconfirm={() => {
		askPublic = false;
		publicConfirmed = true;
		formElement?.requestSubmit(pendingSubmitter);
	}}
/>

<style>
	.source-form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
	}
	/* Out of sight and out of reach; it only takes the Enter of the form. */
	.default-submit {
		display: none;
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: var(--s4);
	}
	.stacked,
	fieldset {
		display: grid;
		gap: var(--s2);
	}
	.found,
	.found .warn,
	.confirm .notice {
		display: grid;
		gap: var(--s2);
	}
	.confirm {
		display: grid;
		gap: var(--s3);
	}
	/* As far from the section below it as the notice of the pages found. */
	.confirm + :global(details) {
		margin-top: var(--s3);
	}
	.fix {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2) var(--s3);
	}
	.fix code {
		overflow-wrap: anywhere;
		white-space: pre-wrap;
	}
	.found {
		padding-block: var(--s3);
	}
	.test {
		justify-self: start;
	}
	/* The empty alternative keeps the star out of the accessible name; `required` is announced. */
	.source-form :global(label:has(:required) > span::after) {
		content: ' *' / '';
	}
	.hint {
		color: var(--muted);
		font-size: var(--fs-3);
	}
	.reachable {
		display: flex;
		align-items: center;
		gap: var(--s2);
	}
	.reachable :global(svg) {
		flex: none;
		color: var(--muted);
	}
</style>
