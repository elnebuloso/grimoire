<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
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

	const SOON_DAYS = 14;
	const daysLeft = $derived(
		validUntil === null ? Infinity : (Date.parse(validUntil) - Date.parse(today)) / 86_400_000
	);
</script>

{#if validUntil === null}
	{m.apikeys_no_expiry()}
{:else}
	<span>{formatDate(validUntil, getLocale())}</span>
	{#if daysLeft < 0}
		<div class="expired">{m.apikeys_expired_short()}</div>
	{:else if daysLeft <= SOON_DAYS}
		<div class="soon">{daysLeft === 0 ? m.apikeys_last_day() : m.apikeys_expires_soon()}</div>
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
