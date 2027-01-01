<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { fieldError, type Refusal } from '#lib/forms.js';
	import CurrentPassword from './CurrentPassword.svelte';
	import Dialog from './Dialog.svelte';
	import FormError from './FormError.svelte';
	import TextField from './TextField.svelte';

	/**
	 * Asks before an action: its question, what follows from it, and a button named after it. With
	 * `typed`, the button stays locked until that text is typed, for actions that destroy data or
	 * break what others use. With `password`, it asks for the current password, for actions an open
	 * session left behind must not take; the button stays locked for an account that has none. The button submits the form `formId` names, or calls
	 * `onconfirm`.
	 */
	let {
		open = $bindable(false),
		title,
		consequence,
		confirmLabel,
		cancelLabel = m.dialog_cancel(),
		danger = false,
		typed,
		password = false,
		hasPassword = true,
		formId,
		onconfirm,
		busy = false,
		refusal
	}: {
		open?: boolean;
		title: string;
		/** One text, or several: the first is what matters most, the others stand below it as a list. */
		consequence: string | string[];
		confirmLabel: string;
		/** Names the way back where "Cancel" could mean something else. */
		cancelLabel?: string;
		danger?: boolean;
		/**
		 * Text to type before the button unlocks, posted as `confirmation`. Of an `email` address,
		 * neither case nor spaces around it count.
		 */
		typed?: { value: string; label: string; email?: boolean };
		/** Asks for the current password, posted as `current`. */
		password?: boolean;
		/** Whether the account that is asked has one. */
		hasPassword?: boolean;
		formId?: string;
		onconfirm?: () => void;
		/** The action is running: the dialog waits for its answer. */
		busy?: boolean;
		/** Why the action was refused. */
		refusal?: Refusal;
	} = $props();

	const [first, ...others] = $derived([consequence].flat());

	let typedValue = $state('');
	let cancel = $state<HTMLButtonElement>();
	let box = $state<HTMLDivElement>();
	// Until the field it is about changes.
	let shown = $derived(refusal);
	const typedError = $derived(typed && fieldError(shown, 'confirmation'));
	const passwordError = $derived(password ? fieldError(shown, 'current') : undefined);
	const comparable = (text: string) => (typed?.email ? text.trim().toLowerCase() : text);
	const locked = $derived(
		(typed !== undefined && comparable(typedValue) !== comparable(typed.value)) ||
			(password && !hasPassword)
	);

	// Closed meanwhile, it would seem cancelled. Not for good, though: an answer may never come.
	let waiting = $state(false);
	$effect(() => {
		waiting = busy;
		if (!busy) return;
		const timer = setTimeout(() => (waiting = false), 20_000);
		return () => clearTimeout(timer);
	});

	// Every opening starts empty, with new fields, and on the safe choice: cancel, or the first field
	// to type into.
	$effect(() => {
		if (!open) return;
		typedValue = '';
		queueMicrotask(() =>
			(box?.querySelector<HTMLInputElement>('input:not([hidden])') ?? cancel)?.focus()
		);
	});
</script>

<Dialog bind:open {title} mayClose={() => !waiting}>
	<div
		class="body"
		bind:this={box}
		oninput={(event) => {
			if (shown?.field === (event.target as HTMLInputElement).name) shown = undefined;
		}}
	>
		<p>{first}</p>
		{#if others.length > 1}
			<ul>
				{#each others as text (text)}<li>{text}</li>{/each}
			</ul>
		{:else if others.length === 1}
			<p>{others[0]}</p>
		{/if}
		<!-- Only while open: each opening starts with an empty field. -->
		{#if typed && open}
			<TextField
				label={typed.label}
				name="confirmation"
				form={formId}
				autocomplete="off"
				mono
				value=""
				error={typedError}
				oninput={(event) => (typedValue = event.currentTarget.value)}
			/>
		{/if}
		{#if password && open}
			<CurrentPassword {hasPassword} form={formId} error={passwordError} />
		{/if}
		<FormError message={typedError || passwordError ? undefined : shown?.error} />
	</div>
	{#snippet actions()}
		<button type="button" bind:this={cancel} disabled={waiting} onclick={() => (open = false)}
			>{cancelLabel}</button
		>
		<button
			type={formId ? 'submit' : 'button'}
			form={formId}
			class={danger ? 'destructive' : 'primary'}
			disabled={locked}
			aria-disabled={busy || undefined}
			aria-busy={busy || undefined}
			onclick={formId || busy ? undefined : onconfirm}>{confirmLabel}</button
		>
	{/snippet}
</Dialog>

<style>
	.body {
		display: grid;
		gap: var(--s3);
	}
	p,
	ul {
		margin: 0;
		text-wrap: pretty;
	}
	ul {
		display: grid;
		gap: var(--s2);
		padding-inline-start: var(--s4);
		list-style: disc;
	}
</style>
