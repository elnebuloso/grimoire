<script module lang="ts">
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
					{ label: m.last_check_in_zone({ zone: timeZone }), sort: 'checked' },
					status,
					{ label: m.users_actions() }
				]
	);

	const OVERLAP_LABELS: Record<(typeof SOURCE_FILTERS.overlaps)[number], () => string> = {
		yes: m.source_filter_overlaps_yes,
		no: m.source_filter_overlaps_no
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
		<td
			><StatusBadge
				state={sourceState(source, source.id in syncs)}
				progress={syncs[source.id]}
			/></td
		>
		{#if !beside}<td class="actions">{@render actions(source)}</td>{/if}
	{/snippet}
</DataTable>

<style>
	.actions {
		width: 1%;
	}
	/* The menu button is taller than a line of text; the row is not to grow by it. */
	.actions :global(> button) {
		margin-block: -6px;
	}
	.when {
		color: var(--muted);
		white-space: nowrap;
	}
</style>
