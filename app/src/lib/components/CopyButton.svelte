<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';

	/**
	 * Copies `value` to the clipboard and says whether that worked. Appears only where the browser
	 * offers a clipboard; the value itself stays on the page to be selected by hand.
	 */
	let {
		value,
		label,
		main = false,
		describedBy,
		oncopied
	}: {
		value: string;
		label: string;
		/** The main action where it stands: it looks so and takes the focus. */
		main?: boolean;
		/** The ID of what to read with the button. */
		describedBy?: string;
		oncopied?: () => void;
	} = $props();

	let button = $state<HTMLButtonElement>();

	let available = $state(false);
	let outcome = $state<'copied' | 'failed'>();

	onMount(async () => {
		available = navigator.clipboard !== undefined;
		await tick();
		if (main) button?.focus();
	});

	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			outcome = 'copied';
			oncopied?.();
		} catch {
			// The browser may refuse, e.g. without permission or focus.
			outcome = 'failed';
		}
	}
</script>

{#if available}
	<button
		type="button"
		class:primary={main}
		aria-describedby={describedBy}
		bind:this={button}
		onclick={copy}>{label}</button
	>
	<span role="status" class={outcome}
		>{outcome === 'copied' ? m.copy_done() : outcome === 'failed' ? m.copy_failed() : ''}</span
	>
{/if}

<style>
	span {
		font-size: var(--fs-5);
		font-weight: 500;
	}
	.copied {
		color: var(--muted);
	}
	.failed {
		color: var(--error);
	}
	/* So that the error is not told by its colour alone. */
	.failed::before {
		content: '! ' / '';
	}
</style>
