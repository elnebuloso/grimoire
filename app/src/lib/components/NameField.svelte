<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { errorAttributes } from '#lib/forms.js';
	import FieldError from './FieldError.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { MAX_NAME_LENGTH, slugify } from '#lib/slug.js';

	/** A name with the slug it turns into, updated while typing; without JavaScript as sent. */
	let {
		label,
		name,
		value = '',
		error,
		...input
	}: {
		label: string;
		name: string;
		value?: string;
		/** Why the name was refused, shown below it. */
		error?: string;
	} & HTMLInputAttributes = $props();

	const errorId = $props.id();

	// On its own, so new props with the same value do not undo what was typed.
	const given = $derived(value);
	let typed = $derived(given);
	const slug = $derived(slugify(typed));
</script>

<div>
	<label
		><span>{label}</span>
		<input
			{...input}
			{...errorAttributes(error, errorId, input['aria-describedby'])}
			{name}
			required
			maxlength={MAX_NAME_LENGTH}
			bind:value={typed}
		/></label
	>
	<FieldError message={error} id={errorId} />
	<output>{m.slug_preview({ slug: slug || m.slug_preview_empty() })}</output>
</div>

<style>
	div,
	label {
		display: grid;
		gap: var(--s1);
		min-width: 0;
	}
	output {
		color: var(--muted);
		font-family: var(--mono);
		font-size: var(--fs-3);
	}
</style>
