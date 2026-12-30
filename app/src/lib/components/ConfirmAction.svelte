<script lang="ts">
	import type { Snippet } from 'svelte';
	import { enhance, type ActionResult } from '$app/forms';
	import { focusRefusal, submitWithMessage, type Refusal } from '#lib/forms.js';
	import ConfirmDialog from './ConfirmDialog.svelte';

	/**
	 * A form action that asks first. Its button opens a `ConfirmDialog`; confirmed, the form posts,
	 * the dialog shows a refusal or closes and a `Message` reports success. `children` are the form's
	 * fields: hidden inputs, or fields on the page such as a new slug.
	 */
	let {
		action,
		label,
		buttonLabel,
		title,
		consequence,
		confirmLabel = label,
		danger = false,
		typed,
		password = false,
		success,
		at,
		check,
		children
	}: {
		action: string;
		/** The button that opens the dialog. */
		label: string;
		/** Accessible name of that button when `label` alone is ambiguous, e.g. in a list. */
		buttonLabel?: string;
		title: string;
		consequence: string;
		confirmLabel?: string;
		danger?: boolean;
		typed?: { value: string; label: string };
		/** Asks for the current password in the dialog, posted as `current`. */
		password?: boolean;
		/** What to say after the action succeeded, or how to tell it from the answer. */
		success: string | ((result: ActionResult) => string | undefined);
		/** The `Message` that says it, by default the one below the page's title. */
		at?: string;
		/** Checks the fields on the page before the dialog covers them, marking what is wrong. */
		check?: () => boolean;
		children?: Snippet;
	} = $props();

	const formId = $props.id();
	let open = $state(false);
	let busy = $state(false);
	let refusal = $state<Refusal>();

	// The refresh after the action replaced this form, as a role change swaps the action, or
	// removed its row: the dialog went without closing, so the focus is seen to here.
	function leftPage(trigger: HTMLElement | null) {
		const target = trigger?.isConnected ? trigger : document.getElementById('main');
		target?.focus();
	}

	const submit = $derived(
		submitWithMessage({
			at,
			success: (result) => (typeof success === 'string' ? success : success(result)),
			onsuccess: () => (open = false),
			onfailure: (data) => (refusal = data)
		})
	);
</script>

<form
	id={formId}
	method="post"
	{action}
	novalidate
	use:enhance={(input) => {
		busy = true;
		refusal = undefined;
		// The button of the menu the action sits in, as it is before the page refreshes.
		const menu = input.formElement.closest<HTMLElement>('[popover]');
		const trigger = menu && document.querySelector<HTMLElement>(`[popovertarget="${menu.id}"]`);
		const done = submit(input);
		return async (output) => {
			try {
				if (typeof done === 'function') await done(output);
			} finally {
				busy = false;
			}
			if (!input.formElement.isConnected) leftPage(trigger);
		};
	}}
>
	{@render children?.()}
	<button
		type="button"
		class={danger ? 'danger' : undefined}
		aria-label={buttonLabel}
		aria-haspopup="dialog"
		onclick={(event) => {
			if (check && !check()) {
				void focusRefusal(event.currentTarget.form!);
				return;
			}
			refusal = undefined;
			open = true;
		}}>{label}</button
	>
</form>

<ConfirmDialog
	bind:open
	{title}
	{consequence}
	{confirmLabel}
	{danger}
	{typed}
	{password}
	{formId}
	{busy}
	{refusal}
/>
