<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';

	/**
	 * A choice between a few options as a segmented track, the picked one raised. Each option is a
	 * button that posts the form; the page stays and `onpick` applies the choice in place.
	 */
	let {
		label,
		action,
		name,
		options,
		current,
		onpick
	}: {
		label: string;
		action: string;
		name: string;
		/** `lang` names the language an option is written in, if not the page's. */
		options: { value: string; label: string; lang?: string }[];
		current: string;
		/** Runs once the endpoint stored the choice. */
		onpick: (value: string) => void | Promise<void>;
	} = $props();

	let failed = $state(false);

	async function pick(event: SubmitEvent) {
		event.preventDefault();
		failed = false;
		const form = event.currentTarget as HTMLFormElement;
		const body = new FormData(form, event.submitter);
		// The endpoint stores the choice and redirects back for a plain form; that page is not needed
		// here, and on an error page it would answer with an error.
		const response = await fetch(action, { method: 'POST', body, redirect: 'manual' }).catch(
			() => undefined
		);
		if (response && (response.type === 'opaqueredirect' || response.ok)) {
			await onpick(String(body.get(name)));
		} else {
			failed = true;
		}
	}

	const labelId = $derived(`${name}-switch-label`);
</script>

<form method="post" {action} aria-labelledby={labelId} onsubmit={pick}>
	<span id={labelId}>{label}</span>
	<input type="hidden" name="redirectTo" value={page.url.pathname + page.url.search} />
	{#each options as option (option.value)}
		<button {name} value={option.value} lang={option.lang} aria-pressed={option.value === current}
			>{option.label}</button
		>
	{/each}
</form>
{#if failed}<p role="alert">{m.switch_failed()}</p>{/if}

<style>
	/* The picked option is shaded. */
	form {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px;
		padding: 3px;
		background: var(--surface);
		border-radius: var(--r-control);
	}
	span {
		padding-inline: var(--s1) var(--s2);
		color: var(--muted);
		font-size: var(--fs-1);
		font-weight: 500;
	}
	button {
		min-height: 32px;
		padding: 0 var(--s3);
		color: var(--muted);
		background: transparent;
		border: 0;
		border-radius: var(--r-mark);
		font-size: var(--fs-3);
		font-weight: 400;
	}
	button:hover {
		color: var(--ink);
	}
	button[aria-pressed='true'] {
		color: var(--ink);
		background: var(--selected);
		font-weight: 500;
	}
	/* Forced colours drop the ground that marks the picked one. */
	@media (forced-colors: active) {
		button[aria-pressed='true'] {
			forced-color-adjust: none;
			color: HighlightText;
			background: Highlight;
			outline-color: CanvasText;
		}
	}
	p {
		color: var(--error);
		font-size: var(--fs-3);
	}
	/* So that the failure is not told by its colour alone. */
	p::before {
		content: '! ' / '';
	}
</style>
