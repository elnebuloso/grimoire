<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { expiryStatus } from '#lib/key-status.js';
	import { formatDate } from '#lib/time-zone.js';

	/** The last day of a key, and whether it has passed or is near. */
	let {
		validUntil,
		today
	}: {
		/** `YYYY-MM-DD`, like `today`; null for a key without an end. */
		validUntil: string | null;
		today: string;
	} = $props();

	const status = $derived(expiryStatus(validUntil, today));
</script>

{#if validUntil === null}
	{m.apikeys_no_expiry()}
{:else}
	<span>{formatDate(validUntil, getLocale())}</span>
	{#if status === 'expired'}
		<div class="expired">{m.apikeys_expired_short()}</div>
	{:else if status === 'soon'}
		<div class="soon">{validUntil === today ? m.apikeys_last_day() : m.apikeys_expires_soon()}</div>
	{/if}
{/if}

<style>
	span,
	div {
		white-space: nowrap;
	}
	div {
		font-weight: 500;
	}
	.expired {
		color: var(--error);
	}
	/* So that the error is not told by its colour alone. */
	.expired::before {
		content: '! ' / '';
	}
	.soon {
		color: var(--attention);
	}
</style>
