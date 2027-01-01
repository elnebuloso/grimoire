<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';

	/**
	 * Copies `value` to the clipboard and says whether that worked. Appears only where the browser
	 * offers a clipboard; the value itself stays on the page to be selected by hand. A long list is
	 * fetched from `href` instead once it is asked for, and linked when copying fails.
	 */
	let {
		value = '',
		href,
		label,
		buttonLabel,
		main = false,
		focused = main,
		describedBy,
		oncopied
	}: {
		value?: string;
		/** Where the text to copy is, in place of `value`. */
		href?: string;
		label: string;
		/** Accessible name when `label` alone is ambiguous; starts with it. */
		buttonLabel?: string;
		/** The main action where it stands: it looks so and takes the focus. */
		main?: boolean;
		/** Takes the focus once shown, also where another action is the main one. */
		focused?: boolean;
		/** The ID of what to read with the button. */
		describedBy?: string;
		oncopied?: () => void;
	} = $props();

	let button = $state<HTMLButtonElement>();

	let available = $state(false);
	let busy = $state(false);
	let last = $state<{ outcome: 'copied' | 'failed'; href?: string }>();
	// What was said of another list says nothing of this one.
	const outcome = $derived(last?.href === href ? last?.outcome : undefined);

	onMount(async () => {
		available = navigator.clipboard !== undefined;
		await tick();
		if (focused) button?.focus();
	});

	async function fetchText(from: string) {
		busy = true;
		try {
			// An ended session redirects to the login, whose page must not be copied.
			const response = await fetch(from, { redirect: 'error' });
			if (!response.ok) throw new Error(`${from} answered ${response.status}`);
			return await response.text();
		} finally {
			busy = false;
		}
	}

	async function copy() {
		if (busy) return;
		const from = href;
		try {
			await navigator.clipboard.writeText(from ? await fetchText(from) : value);
			last = { outcome: 'copied', href: from };
			oncopied?.();
		} catch {
			// The browser may refuse, e.g. without permission or focus.
			last = { outcome: 'failed', href: from };
		}
	}
</script>

{#if available}
	<button
		type="button"
		class:primary={main}
		aria-label={buttonLabel}
		aria-describedby={describedBy}
		aria-busy={busy || undefined}
		bind:this={button}
		onclick={copy}>{label}</button
	>
	<span role="status" class={outcome}
		>{#if outcome === 'copied'}{m.copy_done()}{:else if outcome === 'failed' && href}{m.copy_failed_open()}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
			<a {href} rel="external">{m.copy_open_list()}</a
			>{:else if outcome === 'failed'}{m.copy_failed()}{/if}</span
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
