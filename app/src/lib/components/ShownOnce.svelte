<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import CopyButton from './CopyButton.svelte';

	/** A secret shown only once, such as a new API key or an invitation link, to select or copy. */
	let {
		value,
		copyLabel,
		main = false,
		focused = main,
		describedBy,
		oncopied,
		children
	}: {
		value: string;
		copyLabel: string;
		/** Copying it is the main action where it stands. */
		main?: boolean;
		/** Takes the focus once shown, also where another action is the main one. */
		focused?: boolean;
		/** The ID of what to read with it, such as that it is not shown again. */
		describedBy?: string;
		oncopied?: () => void;
		/** Buttons beside the one that copies. */
		children?: Snippet;
	} = $props();

	let output = $state<HTMLOutputElement>();
	// Without https the browser offers no clipboard, so there is no button to take the focus.
	onMount(() => {
		if (focused && !navigator.clipboard) output?.focus();
	});
</script>

<!-- Sunk in a well, dashed: it is not stored anywhere it could be shown again. -->
<div class="secret">
	<output bind:this={output} tabindex="-1" aria-describedby={describedBy}>{value}</output>
	<CopyButton {value} label={copyLabel} {main} {focused} {describedBy} {oncopied} />
	{@render children?.()}
</div>

<style>
	.secret {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s2) var(--s3);
	}
	/* A line of its own that always stands there, so "Copied." moves nothing. */
	.secret > :global([role='status']) {
		order: 1;
		flex-basis: 100%;
		min-height: 1lh;
	}
	output {
		flex: 1 1 18rem;
		padding: var(--s3);
		font-family: var(--mono);
		font-size: var(--fs-5);
		background: var(--field);
		border: 1px solid var(--edge);
		border-radius: var(--r-control);
		overflow-wrap: anywhere;
		user-select: all;
	}
</style>
