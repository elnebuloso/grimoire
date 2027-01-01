<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { errorAttributes } from '#lib/forms.js';
	import FieldError from './FieldError.svelte';

	let {
		label,
		mono = false,
		value,
		error,
		'aria-describedby': hintId,
		...input
	}: {
		label: string;
		/** For machine strings such as slugs, paths and cron expressions. */
		mono?: boolean;
		/** Why the field was refused, shown below it. */
		error?: string;
	} & HTMLInputAttributes = $props();

	const errorId = $props.id();
</script>

<!-- As `defaultValue`: hydration sets `value` again and so erases what was typed before it. -->
<div>
	<label
		><span>{label}</span>
		<input
			class:mono
			defaultValue={value}
			{...input}
			{...errorAttributes(error, errorId, hintId)}
		/></label
	>
	<FieldError message={error} id={errorId} />
</div>

<style>
	div,
	label {
		display: grid;
		gap: var(--s1);
		align-content: start;
		min-width: 0;
	}
	.mono {
		font-family: var(--mono);
		font-size: var(--fs-5);
	}
</style>
