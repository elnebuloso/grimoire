<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * A modal dialog over the page. It closes with Escape, a click beside it, or by setting `open`
	 * to false; the page behind cannot be used meanwhile. With `mayClose`, it first asks there.
	 */
	let {
		open = $bindable(false),
		title,
		mayClose = () => true,
		children,
		actions
	}: {
		open?: boolean;
		title: string;
		/** Called on Escape and a click beside the dialog; false keeps it open. */
		mayClose?: () => boolean;
		children?: Snippet;
		/** The buttons at the end, e.g. cancel and confirm. */
		actions?: Snippet;
	} = $props();

	let dialog = $state<HTMLDialogElement>();
	const titleId = $props.id();
	// A press in a field released over the backdrop also clicks the dialog element, the nearest
	// element both share: only a press that started on the backdrop closes it.
	let pressedOnBackdrop = false;

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	aria-labelledby={titleId}
	onkeydown={(event) => {
		// Not left to `cancel` alone: a browser lets that be prevented only once in a row.
		if (event.key === 'Escape' && !mayClose()) event.preventDefault();
	}}
	oncancel={(event) => {
		// Other ways a device asks to close it, such as the back gesture of a phone.
		if (event.target === dialog && !mayClose()) event.preventDefault();
	}}
	onclose={() => {
		// Reported late: opened again meanwhile, it stays open.
		if (!dialog?.open) open = false;
	}}
	onpointerdown={(event) => (pressedOnBackdrop = event.target === dialog)}
	onclick={(event) => {
		// Only the backdrop is the dialog element itself; its content is inside the box.
		if (event.target === dialog && pressedOnBackdrop && mayClose()) open = false;
	}}
>
	<div class="box">
		<h2 id={titleId}>{title}</h2>
		{@render children?.()}
		{#if actions}<div class="actions">{@render actions()}</div>{/if}
	</div>
</dialog>

<style>
	dialog {
		width: min(32rem, calc(100vw - 2 * var(--s4)));
		/* Not centred: a dialog that grows while it is filled in keeps its place. */
		--top: 15dvh;
		margin-block: var(--top) auto;
		max-height: calc(100dvh - var(--top) - var(--s4));
		padding: 0;
		color: var(--ink);
		background: var(--page);
		border: 1px solid var(--edge);
		/* A field reached by key stops above the buttons, which stay in view. */
		scroll-padding-block-end: calc(40px + var(--s5) + var(--s4));
	}
	dialog::backdrop {
		background: var(--backdrop);
	}
	.box {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--s4);
		padding: var(--s5);
		overflow-wrap: anywhere;
	}
	h2 {
		margin: 0;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--s2);
		position: sticky;
		inset-block-end: 0;
		/* Its ground covers what scrolls below it; the margins take the padding back from the box. */
		padding-block: var(--s2) var(--s5);
		margin-block: calc(-1 * var(--s2)) calc(-1 * var(--s5));
		background: var(--page);
	}
</style>
