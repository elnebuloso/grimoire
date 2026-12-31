<script module lang="ts">
	import type { Overlap } from '#lib/server/admin/duplicates.js';
	import type { Visibility } from '#lib/source-fields.js';

	/** What the table shows of a source. */
	export interface SourceRow {
		id: number;
		visibility: Visibility;
		pages: number;
		lastSync: string | null;
		lastCheck: string | null;
		error: boolean;
		paused: boolean;
		/** How many warnings its last sync left. */
		warnings: number;
		/** Whether another source holds the same documentation, or some of it. */
		overlap?: Overlap;
	}
</script>

<script lang="ts" generics="Row extends SourceRow">
	import type { Snippet } from 'svelte';
	import DataTable from './DataTable.svelte';
	import DateTime from './DateTime.svelte';
	import StatusBadge, { WORDS } from './StatusBadge.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { ListPage } from '#lib/list.js';
	import { VISIBILITIES } from '#lib/source-fields.js';
	import { SOURCE_FILTERS, sourceState, type RunningSyncs } from '#lib/source-state.js';
	import { VISIBILITY_LABEL } from '#lib/visibility-label.js';

	/** The sources as a table, one line each, filtered and sorted by the server. */
	let {
		list,
		syncs = {},
		timeZone,
		beside,
		name,
		actions,
		empty
	}: {
		list: ListPage<Row>;
		syncs?: RunningSyncs;
		timeZone: string;
		/**
		 * The ID of the source open in the panel beside the table, which then shows the least; empty
		 * while none is.
		 */
		beside: string;
		/** The first cell of a row: the source's name. */
		name: Snippet<[Row]>;
		/** The menu at the end of a row. */
		actions: Snippet<[Row]>;
		/** Shown in place of the table when nothing is listed. */
		empty: Snippet;
	} = $props();

	const status = { label: m.source_status(), sort: 'status' };
	const columns = $derived(
		beside
			? [{ label: m.source(), sort: 'name' }, status]
			: [
					{ label: m.source(), sort: 'name' },
					{ label: m.visibility() },
					{ label: m.pages(), numeric: true },
					{ label: m.last_check_in_zone({ zone: timeZone }), sort: 'checked', roomy: true },
					status,
					{ label: m.users_actions() }
				]
	);

	const OVERLAP_LABELS: Record<(typeof SOURCE_FILTERS.overlaps)[number], () => string> = {
		yes: m.source_filter_overlaps_yes,
		no: m.source_filter_overlaps_no
	};
	const OVERLAP_MARKS: Record<Overlap, () => string> = {
		duplicate: m.source_mark_duplicate,
		overlap: m.source_mark_overlap
	};
	const WARNING_LABELS: Record<(typeof SOURCE_FILTERS.warnings)[number], () => string> = {
		yes: m.source_filter_warnings_yes,
		no: m.source_filter_warnings_no
	};
</script>

<DataTable
	label={m.sources_table()}
	{list}
	key={(source) => source.id}
	search={m.list_search_sources()}
	filters={[
		{
			name: 'status',
			label: m.source_status(),
			options: SOURCE_FILTERS.status.map((value) => ({ value, label: WORDS[value]() }))
		},
		{
			name: 'visibility',
			label: m.visibility(),
			options: VISIBILITIES.map((value) => ({ value, label: VISIBILITY_LABEL[value]() }))
		},
		{
			name: 'warnings',
			label: m.source_warnings(),
			options: SOURCE_FILTERS.warnings.map((value) => ({
				value,
				label: WARNING_LABELS[value]()
			}))
		},
		{
			name: 'overlaps',
			label: m.source_filter_overlaps(),
			options: SOURCE_FILTERS.overlaps.map((value) => ({
				value,
				label: OVERLAP_LABELS[value]()
			}))
		}
	]}
	current={beside}
	{columns}
	{empty}
>
	{#snippet row(source)}
		<th scope="row">{@render name(source)}</th>
		{#if !beside}
			<td>{VISIBILITY_LABEL[source.visibility]()}</td>
			<td class="num">{source.pages.toLocaleString(getLocale())}</td>
			<td class="when">
				{#if source.lastCheck}
					<DateTime value={source.lastCheck} {timeZone} short />
				{:else}
					{m.never()}
				{/if}
			</td>
		{/if}
		{@const state = sourceState(source, source.id in syncs)}
		{@const flawed = source.overlap !== undefined || source.warnings > 0}
		<td>
			<div class="state">
				{#if state !== 'synced' || !flawed}
					<StatusBadge {state} progress={syncs[source.id]} short />
				{/if}
				{#if source.overlap}<span class="mark">{OVERLAP_MARKS[source.overlap]()}</span>{/if}
				{#if source.warnings > 0}
					<span class="mark">{m.source_mark_warnings({ count: source.warnings })}</span>
				{/if}
			</div>
		</td>
		{#if !beside}<td class="actions">{@render actions(source)}</td>{/if}
	{/snippet}
</DataTable>

<style>
	/* Above the link of the row, where the page stretches it over all cells. */
	.actions {
		position: relative;
		z-index: 1;
		width: 1%;
	}
	.when {
		color: var(--muted);
		white-space: nowrap;
	}
	@media (max-width: 77.5rem) {
		.when {
			display: none;
		}
	}
	/* One line for each source, whatever its name: it takes the room the other columns leave. */
	th {
		width: 100%;
		max-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	/* Of one width, so that no column moves when a sync starts, counts or ends. What has no room
	wraps to a second line, which is cut off: the number of warnings first, the state never. */
	.state {
		display: flex;
		flex-wrap: wrap;
		gap: 1lh var(--s2);
		width: 12.25rem;
		height: 1lh;
		/* The smaller text stands on the line of the name. */
		padding-top: 0.15em;
		overflow: hidden;
	}
	@media (min-width: 90rem) {
		.state {
			width: 17.25rem;
		}
	}
	.mark {
		color: var(--attention);
		font-size: var(--fs-3);
		font-weight: 500;
		white-space: nowrap;
	}
</style>
