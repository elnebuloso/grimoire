<script lang="ts" generics="Row">
	import { onDestroy, type Snippet } from 'svelte';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import X from '@lucide/svelte/icons/x';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import TableScroll from './TableScroll.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { pageNumbers, type ListPage } from '#lib/list.js';
	import { placePopover } from '#lib/popover.js';

	/**
	 * A list as a table, its search, filters, sort and page held in the URL: the server applies
	 * them, so a filtered view can be linked. Changes replace the history entry and keep focus.
	 */
	let {
		label,
		list,
		columns,
		key,
		row,
		group,
		search,
		filters = [],
		linked = [],
		current,
		actions,
		empty
	}: {
		/** Names the table and its scroll region. */
		label: string;
		list: ListPage<Row>;
		/**
		 * `sort` names the sort key of a sortable column; `numeric` aligns it to the end; `hint`
		 * explains it below its label; `descending` sorts it that way on the first click, for
		 * numbers and dates whose highest or latest is asked for; `roomy` leaves it out in narrow windows, where the row
		 * has to hide its cell too.
		 */
		columns: {
			label: string;
			sort?: string;
			numeric?: boolean;
			hint?: string;
			descending?: boolean;
			roomy?: boolean;
		}[];
		key: (row: Row) => string | number;
		/** The cells of one row. */
		row: Snippet<[Row]>;
		/**
		 * Rows that follow each other with the same key stand under one head, given their first row.
		 * `label` names a head that holds more than its name, such as a button.
		 */
		group?: {
			key: (row: Row) => string | number;
			head: Snippet<[Row]>;
			label?: (row: Row) => string;
		};
		/** Names the search field, inside it where no select stands beside it; no field without it. */
		search?: string;
		/** One stands beside the search as a select; several open from a button. */
		filters?: { name: string; label: string; options: { value: string; label: string }[] }[];
		/**
		 * Filters that links set, cleared with the others. One with a `label` shows as a chip beside
		 * "Clear filters"; the page shows the others.
		 */
		linked?: { name: string; label?: string }[];
		/** The key of the row open beside the table, empty for none; absent where rows do not open. */
		current?: string;
		/**
		 * What can be done with all that is listed, in the line with the hits; not shown when nothing is.
		 */
		actions?: Snippet;
		/** Shown in place of the table when nothing is listed. */
		empty: Snippet;
	} = $props();

	const params = $derived(page.url.searchParams);
	const searchId = $props.id();

	// Until the list has loaded, `page.url` lacks the change before this one.
	let requested: { search: string } | undefined;
	async function show(changes: Record<string, string>) {
		const { search } = requested ?? page.url;
		const url = new URL(page.url.pathname + search, page.url.href);
		for (const [name, value] of Object.entries(changes)) {
			if (value) url.searchParams.set(name, value);
			else url.searchParams.delete(name);
		}
		if (!('page' in changes)) url.searchParams.delete('page');
		const latest = { search: url.search };
		requested = latest;
		try {
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- this page with another query
			await goto(url, { replace: true, reset: false });
		} finally {
			if (requested === latest) requested = undefined;
		}
	}

	// The buttons stand below the rows: the next page would open at its end.
	let head = $state<HTMLElement>();
	async function showPage(number: number) {
		if (number < 1 || number > list.pageCount) return;
		await show({ page: String(number) });
		head?.scrollIntoView({ block: 'nearest' });
	}

	// Each key typed would load the list again: only a pause of 300 ms does. Leaving the page
	// cancels it, or the search would follow onto the next page.
	let field = $state<HTMLInputElement>();
	let timer: ReturnType<typeof setTimeout> | undefined;
	function searchFor(value: string) {
		clearTimeout(timer);
		timer = setTimeout(() => show({ search: value }), 300);
	}
	onDestroy(() => clearTimeout(timer));

	let chips = $state<Record<string, HTMLButtonElement | null>>({});
	// A link, the back button or the page may drop the search, which a field once typed into goes on
	// showing. Its own searches leave the field alone: more may have been typed meanwhile.
	afterNavigate(({ from, to, type }) => {
		// The link followed may be gone: on to what undoes it.
		if (type === 'link' && from?.url.pathname === to?.url.pathname) {
			const set = linked.find(({ name }) => {
				const value = to?.url.searchParams.get(name);
				return value && value !== from?.url.searchParams.get(name);
			});
			if (set) chips[set.name]?.focus();
		}
		if (type === 'enter' || requested) return;
		clearTimeout(timer);
		if (field) field.value = params.get('search') ?? '';
	});

	const filterNames = $derived(['search', ...[...filters, ...linked].map((filter) => filter.name)]);
	const filtered = $derived(filterNames.some((name) => params.get(name)));

	// A single select fits every width and shows its choice itself; a button would only hide it.
	const gathered = $derived(filters.length > 1);
	const labelled = $derived(filters.length === 1);
	const chosen = $derived(
		filters.flatMap(({ name, label, options }) => {
			const value = params.get(name);
			if (!value) return [];
			const option = options.find((option) => option.value === value);
			return `${label}: ${option?.label ?? value}`;
		})
	);
	const filtersId = `${searchId}-filters`;
	let filterButton = $state<HTMLButtonElement>();
	let filterPopover = $state<HTMLElement>();
	// Escape gives the focus back by itself. A click beside the popover drops it to the page, unless
	// it was on something that takes it.
	function returnFocus(event: ToggleEvent) {
		const focused = document.activeElement;
		if (event.newState === 'closed' && focused instanceof HTMLElement && focused.tabIndex < 0)
			filterButton?.focus();
	}
	// Open, it would cover what the next Tab leads to. A focus that goes nowhere is a click beside it
	// or another window.
	function closeOnLeave({ relatedTarget }: FocusEvent) {
		if (!(relatedTarget instanceof Node) || relatedTarget === filterButton) return;
		if (!filterPopover?.contains(relatedTarget)) filterPopover?.hidePopover();
	}

	function clearFilters() {
		clearTimeout(timer);
		show(Object.fromEntries(filterNames.map((name) => [name, ''])));
		if (!field) return;
		field.value = '';
		// The button goes with the filters.
		field.focus();
	}

	function clearLinked(name: string) {
		show({ [name]: '' });
		// The chip goes with its filter.
		field?.focus();
	}

	// As the server applied it, whatever the URL asked for.
	function sortState(column: { sort?: string }): 'ascending' | 'descending' | 'none' {
		if (!column.sort || column.sort !== list.sort?.key) return 'none';
		return list.sort.descending ? 'descending' : 'ascending';
	}

	function sortBy(column: { sort?: string; descending?: boolean }) {
		const sorted = sortState(column);
		const descending = sorted === 'none' ? column.descending : sorted === 'ascending';
		show({ sort: `${descending ? '-' : ''}${column.sort}` });
	}

	const ARROWS = { ascending: '↑', descending: '↓', none: '↕' };

	// Counted from the end on the last page, the only one that may be shorter than the others.
	const from = $derived(
		list.page === list.pageCount
			? list.total - list.rows.length + 1
			: (list.page - 1) * list.rows.length + 1
	);
	const to = $derived(from + list.rows.length - 1);
	const count = (value: number) => value.toLocaleString(getLocale());
	const range = $derived(
		m.list_range({ from: count(from), to: count(to), total: count(list.total) })
	);
</script>

{#snippet select(filter: (typeof filters)[number])}
	<div class="field">
		<label for="{searchId}-{filter.name}">{filter.label}</label>
		<select
			id="{searchId}-{filter.name}"
			value={params.get(filter.name) ?? ''}
			onchange={(event) => show({ [filter.name]: event.currentTarget.value })}
		>
			<option value="">{m.list_filter_all()}</option>
			{#each filter.options as option (option.value)}
				<option value={option.value}>{option.label}</option>
			{/each}
		</select>
	</div>
{/snippet}

{#snippet clear()}
	{#each linked as { name, label } (name)}
		{@const value = params.get(name)}
		{#if label && value}
			<span class="linked">
				<span class="muted">{label}:</span>
				<button
					bind:this={chips[name]}
					type="button"
					class="chip"
					title={value}
					aria-label={m.list_filter_remove({ filter: value })}
					onclick={() => clearLinked(name)}
					><span>{value}</span><X size={16} aria-hidden="true" /></button
				>
			</span>
		{/if}
	{/each}
	{#if filtered}
		<button type="button" onclick={clearFilters}>{m.list_filters_clear()}</button>
	{/if}
{/snippet}

{#if search || filters.length > 0}
	<form
		class="tools"
		class:gathered
		class:alone={filters.length === 0}
		class:labelled
		role="search"
		aria-label={search ?? m.list_filters()}
		onsubmit={(event) => event.preventDefault()}
	>
		{#if search}
			<div class="field search">
				{#if labelled}<label for={searchId}>{search}</label>{/if}
				<input
					bind:this={field}
					id={searchId}
					type="search"
					aria-label={labelled ? undefined : search}
					placeholder={labelled ? undefined : search}
					defaultValue={params.get('search') ?? ''}
					oninput={(event) => searchFor(event.currentTarget.value)}
				/>
			</div>
		{/if}
		{#if gathered}
			<button bind:this={filterButton} type="button" class="open" popovertarget={filtersId}>
				{chosen.length > 0 ? m.list_filters_set({ count: chosen.length }) : m.list_filters()}
				<ChevronDown size={18} aria-hidden="true" />
			</button>
			<div
				bind:this={filterPopover}
				id={filtersId}
				class="filters"
				popover="auto"
				role="group"
				aria-label={m.list_filters()}
				onbeforetoggle={(event) => placePopover(event, filterButton, filterPopover, 4)}
				ontoggle={returnFocus}
				onfocusout={closeOnLeave}
			>
				{#each filters as filter (filter.name)}{@render select(filter)}{/each}
			</div>
		{:else}
			{#each filters as filter (filter.name)}{@render select(filter)}{/each}
			{@render clear()}
		{/if}
	</form>
{/if}
{#if search || filters.length > 0 || (actions && list.total > 0)}
	<!-- The number is said after each change, but seen only where the empty text does not tell it, and
	without filters not where the range does either. Above a table with filters or actions the line always
	stands, so the table keeps its place. -->
	<div
		class="hits"
		class:acting={actions && list.total > 0}
		class:sr-only={list.total === 0
			? !(gathered && filtered)
			: filters.length === 0 && list.pageCount > 1 && !actions}
	>
		<p class="muted" class:sr-only={list.total === 0} role="status">
			{list.pageCount > 1 ? range : m.list_count({ count: list.total })}
		</p>
		{#if gathered}
			{#if chosen.length > 0}<p class="chosen" title={chosen.join(' · ')}>
					{chosen.join(' · ')}
				</p>{/if}
			{@render clear()}
		{/if}
		{#if actions && list.total > 0}<div class="actions">{@render actions()}</div>{/if}
	</div>
{/if}

{#if list.total === 0}
	<div class="empty">{@render empty()}</div>
{:else}
	<TableScroll {label}>
		<table class:opens={current !== undefined}>
			<thead bind:this={head}>
				<tr>
					{#each columns as column (column.label)}
						<th
							scope="col"
							class:num={column.numeric}
							class:roomy={column.roomy}
							aria-sort={column.sort ? sortState(column) : undefined}
						>
							{#if column.sort}
								<button class="sort" onclick={() => sortBy(column)}
									>{column.label}<span class="arrow" aria-hidden="true"
										>&nbsp;<span>{ARROWS[sortState(column)]}</span></span
									></button
								>
							{:else}{column.label}{/if}
							{#if column.hint}<span class="hint">{column.hint}</span>{/if}
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each list.rows as item, index (key(item))}
					{#if group && (index === 0 || group.key(list.rows[index - 1]) !== group.key(item))}
						<tr class="group"
							><th scope="colgroup" colspan={columns.length} aria-label={group.label?.(item)}
								>{@render group.head(item)}</th
							></tr
						>
					{/if}
					<tr data-key={key(item)} class:current={String(key(item)) === current}
						>{@render row(item)}</tr
					>
				{/each}
			</tbody>
		</table>
	</TableScroll>
	{#if list.pageCount > 1}
		<nav class="pages" aria-label={m.list_pages({ label })}>
			<span class="range">{range}</span>
			<!-- Not `disabled`, which would drop the focus of who pages by key to the end. -->
			<button aria-disabled={list.page === 1} onclick={() => showPage(list.page - 1)}
				>{m.list_previous()}</button
			>
			{#each pageNumbers(list.page, list.pageCount) as number, index (number ?? `gap-${index}`)}
				{#if number === null}
					<span aria-hidden="true">…</span>
				{:else}
					<button
						aria-label={m.list_page({ page: count(number) })}
						aria-current={number === list.page ? 'page' : undefined}
						onclick={() => showPage(number)}>{count(number)}</button
					>
				{/if}
			{/each}
			<button aria-disabled={list.page === list.pageCount} onclick={() => showPage(list.page + 1)}
				>{m.list_next()}</button
			>
		</nav>
	{/if}
{/if}

<style>
	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--s4);
	}
	/* One height: the text in an input makes it half a pixel higher than a select. */
	.tools :is(input, select, button) {
		height: 42px;
	}
	/* Beside an open source too: one row, the name of the search readable in its field. */
	.gathered {
		--search-width: 22rem;
		flex-wrap: nowrap;
	}
	/* The search makes room for "Clear filters", so the table keeps its place. */
	.alone {
		flex-wrap: nowrap;
	}
	.alone .search {
		min-width: 0;
	}
	/* The chip names whose entries are listed: the search makes room for that first. */
	.alone:has(.chip) .search {
		flex: 1 1000 var(--search-width, 20rem);
		min-width: 10rem;
		max-width: var(--search-width, 20rem);
	}
	.alone button {
		flex: none;
	}
	/* The search gives way first, so "Clear filters" stays in the row beside a long choice. */
	.labelled .search {
		flex: 1 1 12rem;
		max-width: var(--search-width, 20rem);
	}
	.field {
		display: grid;
		gap: var(--s1);
	}
	.field label {
		font-size: var(--fs-3);
		font-weight: 600;
	}
	/* As high as the search field, and as wide with a number as without: the filters below it, in line
	with its end, would lose it when the first one is set. */
	.open {
		justify-content: space-between;
		align-self: stretch;
		min-width: 7.5rem;
	}
	.linked {
		display: flex;
		align-items: center;
		gap: var(--s2);
		min-width: 0;
	}
	.linked .chip {
		flex: 0 1 auto;
		gap: var(--s1);
		min-width: 0;
		max-width: 20rem;
		padding-inline: var(--s2);
		background: var(--selected);
		border-color: transparent;
		font-weight: 400;
	}
	.chip span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.chip :global(svg) {
		flex: none;
	}
	.filters {
		position: absolute;
		inset: auto;
		margin: 0;
		display: none;
		gap: var(--s4);
		width: 16rem;
		padding: var(--s4);
		color: var(--ink);
		background: var(--panel);
		border: 1px solid var(--edge);
		border-radius: var(--r-menu);
		box-shadow: var(--lift);
	}
	.filters:popover-open {
		display: grid;
	}
	.hits {
		display: flex;
		align-items: center;
		gap: var(--s4);
		min-width: 0;
	}
	.hits p {
		white-space: nowrap;
	}
	/* As high as the buttons, which may come only once the page runs. */
	.acting {
		min-height: 40px;
	}
	.chosen {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	/* Taller than the line, which it leaves as high as it is without it. */
	.hits button {
		flex: none;
		min-height: 34px;
		margin-block: -6px;
	}
	/* A name of any length, as in the list of sources. */
	.tools select {
		max-width: 20rem;
	}
	.actions {
		flex: 1;
		display: flex;
		min-width: 0;
		align-items: center;
		gap: var(--s3);
	}
	/* Beside its button, in room kept for it: a message must not move the next one, nor the table when
	it takes two lines. */
	.actions > :global([role='status']) {
		flex: 1;
		margin-block: -1px;
	}
	/* A page may set the width, such as that of the table below. */
	.search {
		width: var(--search-width, 20rem);
	}
	.empty {
		max-width: 60ch;
		overflow-wrap: anywhere;
	}
	.sort {
		display: inline-block;
		padding: 0;
		text-align: inherit;
		color: inherit;
		background: none;
		border: 0;
		font: inherit;
		min-height: 0;
	}
	.sort:hover,
	[aria-sort='ascending'] .sort,
	[aria-sort='descending'] .sort {
		color: var(--ink);
	}
	thead th {
		vertical-align: top;
	}
	.hint {
		display: block;
		font-size: var(--fs-3);
		font-weight: 400;
		white-space: normal;
	}
	@media (max-width: 77.5rem) {
		.roomy {
			display: none;
		}
	}
	/* With the last word of a label that wraps. */
	.arrow {
		white-space: nowrap;
	}
	.arrow span {
		display: inline-block;
		min-width: 1ch;
	}
	/* The rows come from the page that uses the table, out of reach of scoped styles. The space
	beside the first and last cell keeps the shade of a row off its text. Only its own rows: a cell
	may hold a table too. */
	tr > :global(:is(th, td):first-child) {
		min-width: 12rem;
		padding-inline-start: var(--s3);
	}
	tr > :global(:is(th, td):last-child) {
		padding-inline-end: var(--s3);
	}
	/* Holds the bookmark, and lets a page stretch the link of a row over all of it. */
	table.opens tr {
		position: relative;
	}
	/* Kept free while no row is open too, so nothing moves when one is. */
	table.opens tr > :global(:is(th, td):first-child) {
		padding-inline-start: 34px;
	}
	/* The open row, marked where the others have their space. */
	tr.current > :global(:first-child)::before {
		content: '';
		position: absolute;
		inset-block-start: calc(var(--s3) + 5px);
		inset-inline-start: 0;
		width: 24px;
		height: 14px;
		background: var(--bookmark);
		clip-path: polygon(0 0, 100% 0, 70% 50%, 100% 100%, 0 100%);
	}
	.group th {
		padding-top: var(--s5);
	}
	tbody tr:not(.group, .current):hover {
		background: var(--hover);
	}
	tbody tr.current {
		background: var(--selected);
	}
	.pages {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--s1);
	}
	.pages button {
		min-width: 34px;
		min-height: 34px;
		padding: 0 var(--s2);
		border-color: transparent;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}
	.pages button:hover,
	.pages button[aria-disabled='true'] {
		border-color: var(--edge);
	}
	.pages [aria-current] {
		background: var(--selected);
		font-weight: 600;
	}
	.range {
		margin-inline-end: auto;
		color: var(--muted);
	}
</style>
