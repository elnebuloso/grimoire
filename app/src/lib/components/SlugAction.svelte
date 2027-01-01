<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import { fieldError, submitWithMessage, type Refusal } from '#lib/forms.js';
	import { MAX_SLUG_LENGTH } from '#lib/slug.js';
	import ConfirmAction from './ConfirmAction.svelte';
	import Dialog from './Dialog.svelte';
	import FormError from './FormError.svelte';
	import TextField from './TextField.svelte';

	/**
	 * Changes the slug of a source in two steps: the new one, which the server checks, and only then
	 * what follows from it, confirmed by typing the old one.
	 */
	let {
		source,
		address
	}: {
		source: { name: string; slug: string };
		/** The page of the source, whose actions it posts to. */
		address: string;
	} = $props();

	const formId = $props.id();
	let checking = $state(false);
	let confirming = $state(false);
	let slug = $state('');
	let refusal = $state<Refusal>();
	let field = $state<HTMLDivElement>();

	function start() {
		slug = source.slug;
		refusal = undefined;
		checking = true;
	}

	$effect(() => {
		if (checking) queueMicrotask(() => field?.querySelector('input')?.select());
	});

	// One dialog closes before the other opens: closing gives the focus back to the menu.
	const check = submitWithMessage({
		onsuccess: async () => {
			if (!checking) return;
			refusal = undefined;
			checking = false;
			await tick();
			confirming = true;
		},
		onfailure: (answer) => (refusal = answer)
	});

	/** Taken by someone else meanwhile: back to the field. */
	function chooseAnother(answer: Refusal): boolean {
		if (answer.field !== 'slug') return false;
		confirming = false;
		refusal = answer;
		void tick().then(() => (checking = true));
		return true;
	}
</script>

<ConfirmAction
	bind:open={confirming}
	action="{address}?/slug"
	label={m.slug_change_submit()}
	buttonLabel={m.slug_change_named({ name: source.name })}
	title={m.slug_change_title({ name: source.name, slug: slug.trim() })}
	consequence={m.slug_change_source_effects({ slug: source.slug })}
	typed={{ value: source.slug, label: m.confirm_type_slug({ slug: source.slug }) }}
	success={m.slug_changed()}
	onask={start}
	onrefused={chooseAnother}
>
	<input type="hidden" name="slug" value={slug} />
</ConfirmAction>

<Dialog bind:open={checking} title={m.slug_change_heading()}>
	<!-- Nothing while closed: every row of the list has one. -->
	{#if checking}
		<form id={formId} method="post" action="{address}?/checkSlug" novalidate use:enhance={check}>
			<p>{m.slug_change_source_effects_short()}</p>
			<div bind:this={field}>
				<TextField
					label={m.slug_change_new()}
					name="slug"
					required
					maxlength={MAX_SLUG_LENGTH}
					autocomplete="off"
					mono
					value={slug}
					error={fieldError(refusal, 'slug')}
					oninput={(event) => {
						slug = event.currentTarget.value;
						if (refusal?.field) refusal = undefined;
					}}
				/>
			</div>
			<FormError message={refusal?.field ? undefined : refusal?.error} />
		</form>
	{/if}
	{#snippet actions()}
		<button type="button" onclick={() => (checking = false)}>{m.dialog_cancel()}</button>
		<button class="primary" form={formId}>{m.dialog_continue()}</button>
	{/snippet}
</Dialog>
