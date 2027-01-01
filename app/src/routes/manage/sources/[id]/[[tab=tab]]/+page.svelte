<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { enhance, type SubmitFunction } from '$app/forms';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import Message from '#lib/components/Message.svelte';
	import Panel from '#lib/components/Panel.svelte';
	import SourceActions from '#lib/components/SourceActions.svelte';
	import SourceSettingsFooter from '#lib/components/SourceSettingsFooter.svelte';
	import SourceSettingsForm from '#lib/components/SourceSettingsForm.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import { VISIBILITY_LABEL } from '#lib/visibility-label.js';
	import { isWebUrl } from '#lib/source-fields.js';
	import { m } from '#lib/paraglide/messages.js';
	import { submitWithMessage } from '#lib/forms.js';
	import { message, say } from '#lib/message.svelte.js';
	import { NEW_SOURCE_FIELDS, toSourceFields } from '#lib/source-fields.js';
	import { SOURCE_TABS } from '#lib/source-tabs.js';
	import { listAddress, sourceAddress, sourceListAddress } from '#lib/source-address.js';
	import SyncFailure from '#lib/components/SyncFailure.svelte';
	import { getRunningSyncs } from '#lib/running-syncs.svelte.js';
	import { sourceState } from '#lib/source-state.js';
	import HistoryTab from './HistoryTab.svelte';
	import PagesTab from './PagesTab.svelte';
	import StatusTab from './StatusTab.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const syncs = getRunningSyncs();
	const syncing = $derived(data.source !== undefined && data.source.id in syncs());
	const progress = $derived((data.source && syncs()[data.source.id]) ?? undefined);

	// Reports the outcome of a sync that ended while its source was open. Every tab shares this
	// component, so that goes on when the tab changes.
	let followed: number | undefined;
	$effect(() => {
		const id = data.source?.id;
		const ended = !syncing && followed !== undefined && followed === id;
		followed = syncing ? id : undefined;
		if (ended) untrack(reportSync);
	});
	function reportSync() {
		const name = data.source!.name;
		// In place of the message that announced the sync, wherever it stands.
		const at = message.current?.at ?? 'panel';
		const saved = at === 'save' && !message.current?.failed;
		if (data.status?.cancelled) say(m.source_sync_cancelled({ name }), { at });
		else if (data.status?.error) {
			const text = saved ? m.source_saved_sync_failed({ name }) : m.source_sync_failed({ name });
			say(text, { at, failed: true });
		} else if (data.unmatchedExclusions.length > 0) {
			const exclusions = data.unmatchedExclusions.join(', ');
			say(m.source_sync_done_unmatched({ name, exclusions }), { at });
		} else say(saved ? m.source_saved_synced({ name }) : m.source_sync_done({ name }), { at });
	}

	let syncButton = $state<HTMLButtonElement>();
	let pauseButton = $state<HTMLButtonElement>();
	// Before a sync takes the button away, and the focus with it.
	$effect.pre(() => {
		if (syncing && pauseButton && document.activeElement === pauseButton) syncButton?.focus();
	});
	// Before the notice of a failed sync goes, and its button with it.
	$effect.pre(() => {
		if (data.status?.error || data.tab !== 'settings') return;
		if (syncButton && document.activeElement === syncButton) focusTitle();
	});
	const focusTitle = () =>
		document.querySelector<HTMLElement>('[data-panel] h2')?.focus({ preventScroll: true });

	// Links from before the sub pages pointed at sections of one page.
	$effect(() => {
		if (data.source && data.tab === 'status' && location.hash === '#settings') {
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved in sourceAddress()
			goto(tabHref('settings'), { replace: true });
		}
	});

	const tabHref = (tab?: 'pages' | 'history' | 'settings') =>
		sourceAddress(listAddress(), data.source?.id ?? 'new', { tab });
	const tabs = $derived(
		(['status', 'settings', 'pages', 'history'] as const).map((tab) => ({
			href: tabHref(tab === 'status' ? undefined : tab),
			label: SOURCE_TABS[tab](),
			current: data.tab === tab
		}))
	);

	const headState = $derived(
		data.source && data.status
			? sourceState(
					{
						error: data.status.error !== null,
						paused: data.source.paused,
						lastSync: data.status.lastSyncedAt
					},
					syncing
				)
			: 'never'
	);

	// As in the list, a duplicate comes before an overlap.
	const overlap = $derived(
		(data.overlaps.find((pair) => pair.overlap === 'duplicate') ?? data.overlaps[0])?.overlap
	);

	// The answer to the settings form goes on when the tab changes, as what was entered does: a tested
	// token is only in there.
	let kept = $state.raw<{ id?: number; form: NonNullable<typeof form> }>();
	const settingsAnswer = $derived(form && ('values' in form || 'saved' in form) ? form : undefined);
	$effect(() => {
		if (settingsAnswer) kept = { id: data.source?.id, form: settingsAnswer };
	});
	const answer = $derived(
		settingsAnswer ?? (kept?.id === data.source?.id ? kept?.form : undefined)
	);

	const submitPause: SubmitFunction = (input) => {
		const paused = input.formData.get('paused') === 'on';
		const name = data.source!.name;
		return submitWithMessage({
			at: 'panel',
			success: () => (paused ? m.source_paused_done({ name }) : m.source_resumed_done({ name })),
			onsuccess: async () => {
				await tick();
				// Resumed, a sync may have taken the button away while it was disabled.
				if (!pauseButton && document.activeElement === document.body) syncButton?.focus();
			}
		})(input);
	};

	// A new source is entered in two steps. The second follows a check that found the repository, and
	// a refusal at a field of the first leads back there.
	const FIRST_STEP_FIELDS = ['gitUrl', 'branch', 'path', 'exclusions', 'token'];
	let step = $state<1 | 2>(1);
	let found = $state.raw<{ pages: number; wholeRepository: boolean; name: string }>();
	function follow(result: typeof settingsAnswer) {
		if (!result) return;
		if ('found' in result && result.found) {
			found = result.found;
			step = 2;
		} else if ('field' in result && FIRST_STEP_FIELDS.includes(result.field ?? '')) step = 1;
	}
	// Once at the start too: without JavaScript the answer comes as a new page.
	// svelte-ignore state_referenced_locally
	follow(settingsAnswer);
	$effect(() => follow(settingsAnswer));
	// The next new source starts empty, also when the panel stayed open in between. Reading starts at
	// the title of what is open now, as when the panel opens.
	afterNavigate(({ from, to }) => {
		if (!from || from.params?.id === to?.params?.id) return;
		kept = undefined;
		found = undefined;
		step = 1;
		focusTitle();
	});
	// The address may name one field, such as `#description`.
	afterNavigate(({ to }) => {
		if (data.tab === 'settings' && to?.url.hash) void settings?.showField(to.url.hash.slice(1));
	});

	// What the settings form shows: what was sent, after a refusal or a test, else what is stored.
	const settingsForm = $derived({
		id: 'source-settings',
		step,
		found,
		values: answer?.values ?? {
			...(data.source ? toSourceFields(data.source) : NEW_SOURCE_FIELDS),
			removeToken: false,
			encryptedToken: ''
		},
		refusal:
			answer && typeof answer.error === 'string'
				? {
						error: answer.error,
						field: answer.field,
						overlapFixes: 'overlapFixes' in answer ? answer.overlapFixes : undefined
					}
				: undefined,
		access: answer?.access,
		source: data.source,
		tokenUnreadable: data.tokenUnreadable,
		keysWithout: data.keysWithout,
		synced: data.status !== undefined && data.status.lastSyncedAt !== null,
		globalSchedule: data.globalSchedule,
		timeZone: data.timeZone,
		nextCheck: data.nextCheck,
		syncError: data.status?.errorKind,
		syncsPaused: data.syncsPaused,
		instanceTitle: data.instanceTitle
	});

	let settings = $state<SourceSettingsForm>();
	const editing = $derived(!data.source || data.tab === 'settings');
	const id = $derived(data.source?.id ?? 'new');
</script>

{#snippet facts()}
	{#if data.source}
		<div class="facts">
			<code title={data.source.slug}>{data.source.slug}</code>
			<span>{VISIBILITY_LABEL[data.source.visibility]()}</span>
			<!-- All in one line, or the tabs would move when a sync starts: what is wrong stands only in
			place of "ok", and the link gives way to the progress. -->
			{#if headState === 'synced'}
				<StatusBadge state="synced" {overlap} warnings={data.status?.warnings.length} />
			{:else}
				<StatusBadge state={headState} {progress} />
			{/if}
			{#if isWebUrl(data.source.docsUrl) && !syncing}
				<a href={data.source.docsUrl} rel="external">{m.source_docs_link()}</a>
			{/if}
		</div>
	{:else}
		<p class="muted">{step === 1 ? m.source_step_repository() : m.source_step_name()}</p>
	{/if}
{/snippet}

{#snippet syncNow()}
	<!-- Only the page data reloads: the settings form keeps what was entered, a tested token included,
	which following the redirect would drop. -->
	<form
		method="post"
		action="?/sync"
		use:enhance={submitWithMessage({
			at: 'panel',
			success: () => m.source_sync_started({ name: data.source!.name })
		})}
	>
		<button bind:this={syncButton} aria-disabled={syncing} aria-busy={syncing}
			>{m.source_sync_now()}</button
		>
	</form>
{/snippet}

{#snippet actions()}
	{#if data.source}
		<div class="buttons">
			<!-- First, so it stays where it is during a sync. -->
			{@render syncNow()}
			{#if syncing}
				<!-- What to say comes with the end of the sync, as for one that ends by itself. The button
				is gone then and leaves the focus to "Sync now". -->
				<form
					class="cancel"
					method="post"
					action="?/cancel"
					use:enhance={submitWithMessage({
						at: 'panel',
						onsuccess: () => void tick().then(() => syncButton?.focus())
					})}
				>
					<button>{m.source_sync_cancel()}</button>
				</form>
			{:else}
				<!-- Not during a sync: three buttons do not fit one row in every language. -->
				<form method="post" action="?/pause" use:enhance={submitPause}>
					{#if !data.source.paused}<input type="hidden" name="paused" value="on" />{/if}
					<button bind:this={pauseButton}
						>{data.source.paused ? m.source_resume() : m.source_pause()}</button
					>
				</form>
			{/if}
		</div>
		<!-- Below the buttons, which would move under the pointer. -->
		<Message at="panel" />
	{/if}
{/snippet}

{#snippet outcome()}
	{#if !data.source || data.tab !== 'status'}<Message at="panel" />{/if}
{/snippet}

{#snippet menu()}
	{#if data.source}
		<!-- Gone with the source, its changes are nothing to ask about on the way to the list. -->
		<SourceActions source={data.source} ondeleted={() => settings?.forget()} />
	{/if}
{/snippet}

{#snippet footer()}
	<SourceSettingsFooter
		form={settingsForm.id}
		step={data.source ? undefined : step}
		onback={() => (step = 1)}
		refusal={settingsForm.refusal}
		cancelHref={sourceListAddress(listAddress())}
	/>
{/snippet}

<Panel
	title={data.source?.name ?? m.source_new()}
	closeHref={sourceListAddress(listAddress())}
	view="{page.url.pathname} {data.preview?.file} {step}"
	tabs={data.source ? tabs : undefined}
	tabsLabel={m.source_tabs()}
	{facts}
	{outcome}
	menu={data.source ? menu : undefined}
	footer={editing ? footer : undefined}
	unsaved={() => settings?.unsaved() ?? false}
	stays={(url) => {
		const own = new URL(sourceAddress(listAddress(), id), location.href).pathname;
		return url.pathname === own || url.pathname.startsWith(`${own}/`);
	}}
>
	{#key id}
		{#if data.source && data.status}
			{@const source = data.source}
			{@const status = data.status}
			{#if data.tab === 'status'}
				<StatusTab
					data={{ ...data, source, status }}
					state={headState}
					{overlap}
					{progress}
					{actions}
				/>
			{:else if data.tab === 'pages'}
				<PagesTab data={{ ...data, source, status }} />
			{:else if data.tab === 'history'}
				<HistoryTab data={{ ...data, status }} />
			{/if}
			<!-- Hidden, not removed: what was entered outlives a look at another tab. -->
			<div class="settings" hidden={data.tab !== 'settings'}>
				{#if status.error}
					<SyncFailure
						error={status.error}
						kind={status.errorKind}
						lastSyncedAt={status.lastSyncedAt}
						paused={source.paused}
						action={data.tab === 'settings' ? syncNow : undefined}
					/>
				{/if}
				<SourceSettingsForm {...settingsForm} bind:this={settings} />
			</div>
		{:else}
			<SourceSettingsForm {...settingsForm} bind:this={settings} />
		{/if}
	{/key}
</Panel>

<style>
	.facts {
		display: flex;
		align-items: center;
		gap: var(--s4);
		color: var(--muted);
		white-space: nowrap;
	}
	.facts code {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		font-size: var(--fs-2);
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--s2);
	}
	/* Away from where "Pause" and "Resume" stand: a second click there must not cancel the sync. */
	.cancel {
		margin-inline-start: auto;
	}
	.settings:not([hidden]) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--s5);
	}
</style>
