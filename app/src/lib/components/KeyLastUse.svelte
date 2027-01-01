<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { dateIn, formatDate } from '#lib/time-zone.js';
	import DateTime from './DateTime.svelte';

	/** When a key was last used; for one never used, since when it could have been. */
	let {
		lastUsedAt,
		createdAt,
		timeZone
	}: {
		lastUsedAt: string | null;
		createdAt: string;
		timeZone: string;
	} = $props();
</script>

<div class="use">
	{#if lastUsedAt}
		<DateTime value={lastUsedAt} {timeZone} short />
	{:else}
		{m.apikeys_never_used()}
		<div class="created">
			{m.apikeys_created_on({
				date: formatDate(dateIn(timeZone, new Date(createdAt)), getLocale())
			})}
		</div>
	{/if}
</div>

<style>
	.use {
		white-space: nowrap;
	}
	.created {
		color: var(--muted);
		font-size: var(--fs-3);
		/* Where the columns are short of room. */
		white-space: normal;
	}
</style>
