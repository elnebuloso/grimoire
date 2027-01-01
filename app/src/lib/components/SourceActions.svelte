<script lang="ts">
	import { tick } from 'svelte';
	import { enhance, type SubmitFunction } from '$app/forms';
	import { resolve } from '$app/paths';
	import { submitWithMessage } from '#lib/forms.js';
	import { m } from '#lib/paraglide/messages.js';
	import { rememberRow } from '#lib/row-focus.js';
	import ActionMenu from './ActionMenu.svelte';
	import ConfirmAction from './ConfirmAction.svelte';
	import SlugAction from './SlugAction.svelte';

	/**
	 * The actions on a source: in the list all of them, in its panel, where those for its syncs are
	 * buttons, only the rare ones that break what others use.
	 */
	let {
		source,
		sync,
		onsync,
		ondeleted
	}: {
		source: { id: number; name: string; slug: string };
		/** The state of its syncs, which brings the actions for them into the menu. */
		sync?: { paused: boolean; running: boolean };
		/** Runs after a sync was started or cancelled here; what came of it is for the page to say. */
		onsync?: () => void;
		/** Runs before the page moves on from the deleted source. */
		ondeleted?: () => void;
	} = $props();

	const address = $derived(resolve('/manage/sources/[id]/[[tab=tab]]', { id: String(source.id) }));

	// As it was when the menu opened: "Cancel sync" must not take the place of "Sync now" under the
	// pointer, nor the focus go with an entry.
	let open = $state(false);
	// svelte-ignore state_referenced_locally
	let offered = $state.raw(sync);
	$effect.pre(() => {
		if (!open) offered = sync;
	});

	/** Posts from the menu. The focus stays there, also when a filter drops the row. */
	function submit(success?: () => string, onsuccess?: () => void): SubmitFunction {
		return (input) => {
			const returnFocus = rememberRow(input.formElement);
			return submitWithMessage({
				success,
				onsuccess: async () => {
					onsuccess?.();
					await tick();
					if (document.activeElement === document.body) returnFocus();
				}
			})(input);
		};
	}
</script>

<ActionMenu
	label={m.source_actions_named({ name: source.name })}
	ontoggle={(opened) => (open = opened)}
>
	{#if offered?.running}
		<form method="post" action="{address}?/cancel" use:enhance={submit(undefined, onsync)}>
			<button aria-label={m.source_sync_cancel_named({ name: source.name })}
				>{m.source_sync_cancel()}</button
			>
		</form>
	{:else if offered}
		{@const { paused } = offered}
		<form
			method="post"
			action="{address}?/sync"
			use:enhance={submit(() => m.source_sync_started({ name: source.name }), onsync)}
		>
			<button aria-label={m.source_sync_now_named({ name: source.name })}
				>{m.source_sync_now()}</button
			>
		</form>
		<form
			method="post"
			action="{address}?/pause"
			use:enhance={(input) => {
				// Read now: after the refresh it is the other way round.
				const done = paused ? m.source_resumed_done : m.source_paused_done;
				return submit(() => done({ name: source.name }))(input);
			}}
		>
			{#if !paused}<input type="hidden" name="paused" value="on" />{/if}
			<button
				aria-label={paused
					? m.source_resume_named({ name: source.name })
					: m.source_pause_named({ name: source.name })}
				>{paused ? m.source_resume() : m.source_pause()}</button
			>
		</form>
	{/if}
	<SlugAction {source} {address} />
	<ConfirmAction
		action="{address}?/delete"
		label={m.delete()}
		buttonLabel={m.source_delete_named({ name: source.name })}
		title={m.source_delete_title({ name: source.name })}
		consequence={m.source_delete_consequence()}
		confirmLabel={m.source_delete()}
		danger
		typed={{ value: source.slug, label: m.confirm_type_slug({ slug: source.slug }) }}
		success={() => {
			ondeleted?.();
			return m.source_deleted({ name: source.name });
		}}
	/>
</ActionMenu>
