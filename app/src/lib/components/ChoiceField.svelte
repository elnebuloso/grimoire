<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { errorAttributes } from '#lib/forms.js';
	import FieldError from './FieldError.svelte';

	/** A checkbox or radio button with its label after it. */
	let {
		label,
		type = 'checkbox',
		mono = false,
		error,
		'aria-describedby': hintId,
		...input
	}: {
		label: string;
		type?: 'checkbox' | 'radio';
		/** For a machine string as the label, such as a source slug. */
		mono?: boolean;
		/** Why the choice was refused, shown below it. */
		error?: string;
	} & HTMLInputAttributes = $props();

	const errorId = $props.id();
</script>

<label
	><input {type} {...input} {...errorAttributes(error, errorId, hintId)} />
	<span class:mono>{label}</span></label
>
<FieldError message={error} id={errorId} />

<style>
	label {
		display: flex;
		align-items: flex-start;
		gap: var(--s3);
		font-weight: 400;
		line-height: 1.45;
		cursor: pointer;
	}
	input {
		flex: none;
		margin-top: 1px;
		cursor: pointer;
	}
	.mono {
		font-family: var(--mono);
		font-size: var(--fs-4);
	}
</style>
