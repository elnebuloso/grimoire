<script lang="ts">
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import { errorAttributes } from '#lib/forms.js';
	import FieldError from './FieldError.svelte';

	let {
		label,
		value,
		error,
		...textarea
	}: {
		label: string;
		value: string;
		/** Why the field was refused, shown below it. */
		error?: string;
	} & HTMLTextareaAttributes = $props();

	const errorId = $props.id();
</script>

<div>
	<label
		><span>{label}</span>
		<textarea {...textarea} {...errorAttributes(error, errorId)}>{value}</textarea></label
	>
	<FieldError message={error} id={errorId} />
</div>

<style>
	div,
	label {
		display: grid;
		gap: var(--s1);
		min-width: 0;
	}
</style>
