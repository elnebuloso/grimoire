<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import ActionMenu from './ActionMenu.svelte';
	import ConfirmAction from './ConfirmAction.svelte';
	import SlugAction from './SlugAction.svelte';

	/** The rare actions on a source that break what others use, in the list and in its panel. */
	let {
		source,
		ondeleted
	}: {
		source: { id: number; name: string; slug: string };
		/** Runs before the page moves on from the deleted source. */
		ondeleted?: () => void;
	} = $props();

	const address = $derived(resolve('/manage/sources/[id]/[[tab=tab]]', { id: String(source.id) }));
</script>

<ActionMenu label={m.source_actions_named({ name: source.name })}>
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
