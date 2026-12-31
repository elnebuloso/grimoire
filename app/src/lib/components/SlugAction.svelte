<script lang="ts">
	import { enhance } from '$app/forms';
	import { m } from '#lib/paraglide/messages.js';
	import { fieldError, submitWithMessage, type Refusal } from '#lib/forms.js';
	import { MAX_SLUG_LENGTH } from '#lib/slug.js';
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
	let open = $state(false);
	let step = $state<'slug' | 'confirm'>('slug');
	let slug = $state('');
	let typed = $state('');
	let refusal = $state<Refusal>();
	let field = $state<HTMLDivElement>();

	function start() {
		step = 'slug';
		slug = source.slug;
		typed = '';
		refusal = undefined;
		open = true;
	}

	// Each step starts in its field.
	$effect(() => {
		void step;
		if (open) queueMicrotask(() => field?.querySelector('input')?.select());
	});

	const onfailure = (answer: Refusal | undefined) => {
		refusal = answer;
		// Taken by someone else meanwhile.
		if (answer?.field === 'slug') step = 'slug';
	};
	const check = submitWithMessage({
		onsuccess: () => {
			refusal = undefined;
			step = 'confirm';
		},
		onfailure
	});
	const change = submitWithMessage({
		success: () => m.slug_changed(),
		onsuccess: () => (open = false),
		onfailure
	});
</script>

<button
	type="button"
	aria-label={m.slug_change_named({ name: source.name })}
	aria-haspopup="dialog"
	onclick={start}>{m.slug_change_submit()}</button
>

<Dialog
	bind:open
	title={step === 'slug'
		? m.slug_change_heading()
		: m.slug_change_title({ name: source.name, slug: slug.trim() })}
>
	<!-- Nothing while closed: every row of the list has one. -->
	{#if open && step === 'slug'}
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
					oninput={(event) => (slug = event.currentTarget.value)}
				/>
			</div>
			<FormError message={refusal?.field ? undefined : refusal?.error} />
		</form>
	{:else if open}
		<form id={formId} method="post" action="{address}?/slug" novalidate use:enhance={change}>
			<p>{m.slug_change_source_effects({ slug: source.slug })}</p>
			<input type="hidden" name="slug" value={slug} />
			<div bind:this={field}>
				<TextField
					label={m.confirm_type_slug({ slug: source.slug })}
					name="confirmation"
					autocomplete="off"
					mono
					value=""
					error={fieldError(refusal, 'confirmation')}
					oninput={(event) => (typed = event.currentTarget.value)}
				/>
			</div>
			<FormError message={refusal?.field ? undefined : refusal?.error} />
		</form>
	{/if}
	{#snippet actions()}
		<button type="button" onclick={() => (open = false)}>{m.dialog_cancel()}</button>
		{#if step === 'slug'}
			<button class="primary" form={formId}>{m.dialog_continue()}</button>
		{:else}
			<button class="primary" form={formId} disabled={typed !== source.slug}
				>{m.slug_change_submit()}</button
			>
		{/if}
	{/snippet}
</Dialog>
