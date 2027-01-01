<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import { errorAttributes } from '#lib/forms.js';
	import { m } from '#lib/paraglide/messages.js';
	import FieldError from './FieldError.svelte';

	let {
		label,
		mono = false,
		secret,
		value,
		error,
		errorId: givenErrorId,
		'aria-describedby': hintId,
		...input
	}: {
		label: string;
		/** For machine strings such as slugs, paths and cron expressions. */
		mono?: boolean;
		/**
		 * For a new secret, hidden as it is typed, with a button to show it (`static/fields.js`).
		 * `passphrase` is for one that is no password of an account: browsers look for those in every
		 * password field, whatever its `autocomplete`, and would offer to save it as one.
		 */
		secret?: 'password' | 'passphrase';
		/** Why the field was refused, shown below it. */
		error?: string;
		/** The ID of that message, where another field points to it too. */
		errorId?: string;
	} & HTMLInputAttributes = $props();

	const id = $props.id();
	const errorId = $derived(givenErrorId ?? id);
	const labelId = `${id}-label`;
	const inputId = `${id}-input`;
	const secretAttributes = $derived(
		secret === 'password'
			? ({ id: inputId, type: 'password', autocomplete: 'new-password' } as const)
			: secret && ({ id: inputId, type: 'text', autocomplete: 'off', spellcheck: false } as const)
	);
</script>

<!-- As `defaultValue`: hydration sets `value` again and so erases what was typed before it. -->
<div>
	<div class="entry" class:secret>
		<label
			><span id={labelId}>{label}</span>
			<input
				class:mono
				class:masked={secret === 'passphrase'}
				defaultValue={value}
				spellcheck={mono ? false : undefined}
				{...secretAttributes}
				{...input}
				{...errorAttributes(error, errorId, hintId)}
			/></label
		>
		{#if secret}
			<button
				type="button"
				data-hidden-as={secretAttributes?.type}
				aria-pressed="false"
				aria-controls={inputId}
				aria-label={m.field_show_typed()}
				aria-describedby={labelId}
				title={m.field_show_typed()}
				data-title-shown={m.field_hide_typed()}
			>
				<Eye size={18} aria-hidden="true" class="hidden-now" />
				<EyeOff size={18} aria-hidden="true" class="shown-now" />
			</button>
		{/if}
	</div>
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
	.entry {
		position: relative;
	}
	.secret input {
		padding-inline-end: 44px;
	}
	/* Edge has a button of its own, for password fields only. */
	.secret input::-ms-reveal {
		display: none;
	}
	.secret:has(:global([aria-pressed='false'])) .masked {
		-webkit-text-security: disc;
	}
	/* Within the edge of the field. */
	button {
		position: absolute;
		inset-block-end: 1px;
		inset-inline-end: 1px;
		width: 40px;
		padding: 0;
		color: var(--muted);
		border: 0;
	}
	/* Without JavaScript it could show nothing. */
	@media (scripting: none) {
		button {
			display: none;
		}
	}
	button:hover {
		color: var(--ink);
	}
	button:focus-visible {
		outline-offset: -2px;
	}
	button:global([aria-pressed='true']) > :global(.hidden-now),
	button:global([aria-pressed='false']) > :global(.shown-now) {
		display: none;
	}
</style>
