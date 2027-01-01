<script lang="ts">
	import type { Snippet } from 'svelte';
	import { enhance, type ActionResult } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { focusRefusal, submitWithMessage, type Refusal, type RefusalData } from '#lib/forms.js';
	import { say, type MessageLink } from '#lib/message.svelte.js';
	import ConfirmDialog from './ConfirmDialog.svelte';

	/**
	 * A form action that asks first. Its button opens a `ConfirmDialog`; confirmed, the form posts,
	 * the dialog shows a refusal or closes and a `Message` reports success. A refusal marked `gone`, as
	 * what the action is for no longer exists, closes the dialog too: the page is refreshed and the
	 * `Message` says it, as `gone` if given. `children` are the form's hidden inputs.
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
		hasPassword,
		success,
		gone,
		goneLink,
		noAnswer,
		at,
		onsuccess,
		children
	}: {
		action: string;
		/** The button that opens the dialog. */
		label: string;
		/** Accessible name of that button when `label` alone is ambiguous, e.g. in a list. */
		buttonLabel?: string;
		title: string;
		/** As `ConfirmDialog` takes it: one text, or several. */
		consequence: string | string[];
		confirmLabel?: string;
		danger?: boolean;
		/** As `ConfirmDialog` takes it. */
		typed?: { value: string; label: string; email?: boolean };
		/** Asks for the current password in the dialog, posted as `current`. */
		password?: boolean;
		/** Whether the account that is asked has one; if not, the dialog says so and stays locked. */
		hasPassword?: boolean;
		/** What to say after the action succeeded, or how to tell it from the answer. */
		success: string | ((result: ActionResult) => string | undefined);
		/** Names what no longer exists, where the refusal of the server cannot. */
		gone?: string;
		/** Leads from that message to what is there instead, asked after the refresh. */
		goneLink?: (refusal: RefusalData) => MessageLink | undefined;
		/** What to say without an answer, where trying again is not all there is to it. */
		noAnswer?: string;
		/** The `Message` that says it, by default the one below the page's title. */
		at?: string;
		/** Runs once the dialog closed after a success, before that is said, with the answer. */
		onsuccess?: (result: ActionResult) => unknown;
		children?: Snippet;
	} = $props();

	const formId = $props.id();
	let open = $state(false);
	let busy = $state(false);
	let refusal = $state<Refusal>();

	// The refresh after the action replaced this form, as a role change swaps the action, or
	// removed its row: the dialog went without closing, so the focus is seen to here. In a list it
	// stays at the place of the row, on the menu of the next one, or on its button where it has no
	// menu; past the last one on the heading of the section, where that takes the focus.
	function leftPage(trigger: HTMLElement | null, rows: Element[], heading?: HTMLElement | null) {
		const buttons = rows.map((row) =>
			row.querySelector<HTMLElement>(row.matches('li') ? 'button' : '[popovertarget]')
		);
		const target = [trigger, ...buttons, heading].find((element) => element?.isConnected);
		(target ?? document.querySelector('h1'))?.focus();
	}

	const submit = $derived(
		submitWithMessage({
			at,
			noAnswer,
			success: (result) => (typeof success === 'string' ? success : success(result)),
			onsuccess: (result) => {
				open = false;
				return onsuccess?.(result);
			},
			onfailure: (data) => {
				if (data?.gone) open = false;
				else if (open) refusal = data;
				// Closed when no answer came for long.
				else if (data) say(data.error, { at, failed: true });
			}
		})
	);
</script>

<form
	id={formId}
	method="post"
	{action}
	novalidate
	use:enhance={(input) => {
		if (busy) return input.cancel();
		refusal = undefined;
		// The button of the menu the action sits in, as it is before the page refreshes.
		const menu = input.formElement.closest<HTMLElement>('[popover]');
		const trigger = menu && document.querySelector<HTMLElement>(`[popovertarget="${menu.id}"]`);
		const row = input.formElement.closest('tr, li');
		const heading = input.formElement
			.closest('section')
			?.querySelector<HTMLElement>('h2[tabindex]');
		// The rows after it, then those before it, the nearest first: a head among them has no menu.
		const all = [...(row?.parentElement?.children ?? [])];
		const place = all.findIndex((other) => other === row);
		const rows = [...all.slice(place), ...all.slice(0, place).reverse()];
		// Without the button, which would be disabled and lose the focus: the dialog marks it.
		const done = submit({ ...input, submitter: null });
		if (typeof done !== 'function') return;
		busy = true;
		return async (output) => {
			try {
				await done(output);
				const refused = output.result.type === 'failure' ? output.result.data : undefined;
				if (refused?.gone) {
					await invalidateAll();
					const link = goneLink?.(refused as RefusalData);
					say(gone ?? String(refused.error), { at, failed: true, link });
				} else if (refused?.field === 'confirmation' && !typed) {
					// What needs typing came after the page was loaded: refreshed, the dialog has the field.
					await invalidateAll();
					await focusRefusal(input.formElement, refused.field);
				}
			} finally {
				busy = false;
			}
			if (!input.formElement.isConnected) leftPage(trigger, rows, heading);
		};
	}}
>
	{@render children?.()}
	<button
		type="button"
		class={danger ? 'danger' : undefined}
		aria-label={buttonLabel}
		aria-haspopup="dialog"
		onclick={() => {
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
	{hasPassword}
	{formId}
	{busy}
	{refusal}
/>
