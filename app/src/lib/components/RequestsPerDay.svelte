<script lang="ts">
	import TableScroll from './TableScroll.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { formatDate } from '#lib/time-zone.js';
	import type { DailyRequests } from '#lib/server/api-keys.js';

	/** The requests of one API key per day, folded behind their total. */
	let { days }: { days: DailyRequests[] } = $props();

	const total = $derived(days.reduce((sum, day) => sum + day.requests, 0));
	const count = (value: number) => value.toLocaleString(getLocale());
</script>

{#if days.length === 0}
	<span class="total muted">{count(0)}</span>
{:else}
	<details>
		<summary class="total">{count(total)}</summary>
		<div class="days">
			<TableScroll label={m.requests_per_day()}>
				<table>
					<caption class="muted">{m.requests_per_day()}</caption>
					<thead>
						<tr>
							<th scope="col">{m.requests_day()}</th>
							<th scope="col" class="num">{m.requests_count()}</th>
						</tr>
					</thead>
					<tbody>
						{#each days as day (day.day)}
							<tr>
								<td>{formatDate(day.day, getLocale())}</td>
								<td class="num">{count(day.requests)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</TableScroll>
		</div>
	</details>
{/if}

<style>
	.total {
		font-variant-numeric: tabular-nums;
	}
	/* As wide as the days it opens to, so no column moves; a narrow window has no room to spare. */
	@media (min-width: 77.5rem) {
		details {
			min-width: 11rem;
		}
	}
	.days {
		margin-top: var(--s2);
	}
	.days > :global(.table-scroll) {
		max-height: 20rem;
		/* Counted into the width, or the scrollbar covers the numbers. */
		scrollbar-gutter: stable;
	}
	table {
		width: auto;
		white-space: nowrap;
	}
	caption {
		text-align: start;
		font-size: var(--fs-3);
	}
</style>
