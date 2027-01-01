<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, waitFor } from 'storybook/test';
	import { readListParams, wholeList, type ListSpec } from '#lib/list.js';
	import DataTable from './DataTable.svelte';

	const { Story } = defineMeta({ title: 'DataTable', component: DataTable });

	interface Source {
		id: number;
		name: string;
		pages: number;
	}
	const rows: Source[] = Array.from({ length: 100 }, (_, index) => ({
		id: index + 1,
		name: `Source ${index + 1}`,
		pages: index * 3
	}));
	const columns = [
		{ label: 'Source', sort: 'name' },
		{ label: 'Pages', sort: 'pages', numeric: true, descending: true },
		{ label: 'Note' }
	];
	// The list as the server reads it, to check that the table writes what the server reads.
	const SPEC: ListSpec<Source> = {
		search: (source) => source.name,
		filters: { status: () => 'synced' },
		sorts: { name: (source) => source.name, pages: (source) => source.pages }
	};

	/** The URLs the table navigates to, in order. */
	function recordNavigation(): URL[] {
		const urls: URL[] = [];
		window.addEventListener('storybook:goto', (event) => {
			urls.push(new URL(String((event as CustomEvent<unknown[]>).detail[0])));
		});
		return urls;
	}

	const filters = [
		{
			name: 'status',
			label: 'Status',
			options: [
				{ value: 'error', label: 'Error' },
				{ value: 'synced', label: 'synced' }
			]
		}
	];
	const twoFilters = [
		...filters,
		{ name: 'visibility', label: 'Visibility', options: [{ value: 'public', label: 'public' }] }
	];
</script>

<Story
	name="Sorted as the server applied it"
	play={async ({ canvas }) => {
		const urls = recordNavigation();
		await expect(canvas.getByRole('columnheader', { name: /Pages/ })).toHaveAttribute(
			'aria-sort',
			'descending'
		);
		await expect(canvas.getByRole('columnheader', { name: /Source/ })).toHaveAttribute(
			'aria-sort',
			'none'
		);
		// Turned round from here, whichever way the column sorts first.
		await userEvent.click(canvas.getByRole('button', { name: /Pages/ }));
		await expect(urls.at(-1)!.search).toBe('?sort=pages');
	}}
>
	{#snippet template()}
		<DataTable
			label="Sources"
			list={{
				rows: rows.slice(0, 3),
				total: 3,
				page: 1,
				pageCount: 1,
				sort: { key: 'pages', descending: true }
			}}
			{columns}
			key={(source) => source.id}
		>
			{#snippet row(source)}<td>{source.name}</td><td class="num">{source.pages}</td><td
				></td>{/snippet}
			{#snippet empty()}<p>No sources.</p>{/snippet}
		</DataTable>
	{/snippet}
</Story>

<Story
	name="Searched, filtered, sorted and paged by the reader"
	play={async ({ canvas }) => {
		const urls = recordNavigation();
		const read = () => readListParams(urls.at(-1)!, SPEC);
		await expect(canvas.queryByRole('button', { name: 'Clear filters' })).toBeNull();
		await expect(canvas.getByRole('search', { name: 'Filter by name' })).toBeVisible();

		await userEvent.type(canvas.getByRole('searchbox', { name: 'Filter by name' }), 'Source 4');
		await waitFor(() => expect(urls).toHaveLength(1));
		await expect(read()).toMatchObject({ search: 'Source 4', page: 1 });

		await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Status' }), 'synced');
		await expect(read().filters).toEqual({ status: 'synced' });

		await userEvent.click(canvas.getByRole('button', { name: /Pages/ }));
		await expect(read()).toMatchObject({ sort: 'pages', descending: true });
		await userEvent.click(canvas.getByRole('button', { name: /Source/ }));
		await expect(read()).toMatchObject({ sort: 'name', descending: true });

		await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
		await expect(read().page).toBe(2);
		await userEvent.click(canvas.getByRole('button', { name: 'Page 6' }));
		await expect(read().page).toBe(6);
		// There is no page before the first one, but the button keeps the focus.
		const previous = canvas.getByRole('button', { name: 'Previous' });
		const before = urls.length;
		await userEvent.click(previous);
		await expect(previous).toHaveFocus();
		await expect(urls).toHaveLength(before);
	}}
>
	{#snippet template()}
		<DataTable
			label="Sources"
			list={{ rows, total: 512, page: 1, pageCount: 6, sort: { key: 'name', descending: false } }}
			{columns}
			key={(source) => source.id}
			search="Filter by name"
			{filters}
		>
			{#snippet row(source)}<td>{source.name}</td><td class="num">{source.pages}</td><td
				></td>{/snippet}
			{#snippet empty()}<p>No sources.</p>{/snippet}
		</DataTable>
	{/snippet}
</Story>

<Story
	name="Two changes before the list has loaded"
	play={async ({ canvas }) => {
		const urls = recordNavigation();
		const status = canvas.getByRole<HTMLSelectElement>('combobox', { name: 'Status' });
		const pages = canvas.getByRole('button', { name: /Pages/ });
		// Without a wait between them.
		status.value = 'synced';
		status.dispatchEvent(new Event('change', { bubbles: true }));
		pages.click();
		await expect(urls.map((url) => url.search)).toEqual([
			'?status=synced',
			'?status=synced&sort=-pages'
		]);
	}}
>
	{#snippet template()}
		<DataTable
			label="Sources"
			list={{ rows: rows.slice(0, 3), total: 3, page: 1, pageCount: 1 }}
			{columns}
			key={(source) => source.id}
			{filters}
		>
			{#snippet row(source)}<td>{source.name}</td><td class="num">{source.pages}</td><td
				></td>{/snippet}
			{#snippet empty()}<p>No sources.</p>{/snippet}
		</DataTable>
	{/snippet}
</Story>

<Story
	name="Several filters behind a button"
	play={async ({ canvas }) => {
		const urls = recordNavigation();
		await expect(canvas.queryByRole('combobox')).toBeNull();
		await expect(canvas.queryByRole('button', { name: 'Clear filters' })).toBeNull();
		const button = canvas.getByRole('button', { name: 'Filter' });

		await userEvent.click(button);
		await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Status' }), 'synced');
		await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Visibility' }), 'public');
		await expect(urls.map((url) => url.search)).toContain('?status=synced');
		await expect(canvas.getByRole('combobox', { name: 'Status' })).toBeVisible();
	}}
>
	{#snippet template()}
		<DataTable
			label="Sources"
			list={{ rows: rows.slice(0, 3), total: 3, page: 1, pageCount: 1 }}
			{columns}
			key={(source) => source.id}
			search="Filter by name"
			filters={twoFilters}
		>
			{#snippet row(source)}<td>{source.name}</td><td class="num">{source.pages}</td><td
				></td>{/snippet}
			{#snippet empty()}<p>No sources.</p>{/snippet}
		</DataTable>
	{/snippet}
</Story>

<Story
	name="Several filters set, in a narrow list without hits"
	parameters={{
		sveltekit_experimental: {
			state: { page: { url: new URL('http://localhost/?status=gone&visibility=public') } }
		}
	}}
	play={async ({ canvas }) => {
		const urls = recordNavigation();
		await expect(canvas.getByRole('button', { name: 'Filter (2)' })).toBeVisible();
		await expect(canvas.getByRole('status')).toHaveTextContent(/^0 entries$/);
		// The text below says it: seen twice it would only repeat.
		await expect(canvas.getByRole('status')).toHaveClass('sr-only');
		// A value the list does not know is applied too, so it is named as it stands.
		const chosen = canvas.getByText('Status: gone · Visibility: public');
		await expect(chosen.scrollWidth).toBeGreaterThan(chosen.clientWidth);
		const clear = canvas.getByRole('button', { name: 'Clear filters' });
		const line = chosen.parentElement!;
		await expect(line.scrollWidth).toBeLessThanOrEqual(line.clientWidth);
		await expect(line.clientHeight).toBeLessThan(clear.clientHeight);

		// Leaving the open filters by key closes them: they would cover the button that follows.
		await userEvent.click(canvas.getByRole('button', { name: 'Filter (2)' }));
		await userEvent.tab();
		await userEvent.tab();
		await expect(canvas.getByRole('combobox', { name: 'Visibility' })).toHaveFocus();
		await userEvent.tab();
		await expect(canvas.queryByRole('combobox')).toBeNull();
		await expect(clear).toHaveFocus();

		await userEvent.click(clear);
		await expect(urls.at(-1)!.search).toBe('');
		await expect(canvas.getByRole('searchbox', { name: 'Filter by name' })).toHaveFocus();
	}}
>
	{#snippet template()}
		<div style="width: 18rem">
			<DataTable
				label="Sources"
				list={{ rows: [], total: 0, page: 1, pageCount: 1 }}
				{columns}
				key={(source: Source) => source.id}
				search="Filter by name"
				filters={twoFilters}
			>
				{#snippet row(source)}<td>{source.name}</td>{/snippet}
				{#snippet empty()}<p>Nothing matches.</p>{/snippet}
			</DataTable>
		</div>
	{/snippet}
</Story>

<Story
	name="Filters cleared, the sort kept"
	parameters={{
		sveltekit_experimental: {
			state: {
				page: {
					url: new URL('http://localhost/?search=Source&status=synced&word=helm&sort=pages&page=2')
				}
			}
		}
	}}
	play={async ({ canvas }) => {
		const urls = recordNavigation();
		const field = canvas.getByRole('searchbox', { name: 'Filter by name' });
		await expect(field).toHaveValue('Source');
		const heights = [
			field,
			canvas.getByRole('combobox', { name: 'Status' }),
			canvas.getByRole('button', { name: 'Clear filters' })
		].map((control) => control.getBoundingClientRect().height);
		await expect(new Set(heights).size).toBe(1);

		await userEvent.click(canvas.getByRole('button', { name: 'Clear filters' }));
		await expect(urls.at(-1)!.search).toBe('?sort=pages');
		await expect(field).toHaveValue('');
		await expect(field).toHaveFocus();
	}}
>
	{#snippet template()}
		<DataTable
			label="Sources"
			list={{ rows: rows.slice(0, 3), total: 3, page: 1, pageCount: 1 }}
			{columns}
			key={(source) => source.id}
			search="Filter by name"
			{filters}
			linked={[{ name: 'word' }]}
		>
			{#snippet row(source)}<td>{source.name}</td><td class="num">{source.pages}</td><td
				></td>{/snippet}
			{#snippet empty()}<p>No sources.</p>{/snippet}
		</DataTable>
	{/snippet}
</Story>

<Story
	name="A filter set by a link, as a chip"
	parameters={{
		sveltekit_experimental: {
			state: {
				page: {
					url: new URL(
						'http://localhost/?search=Source&status=synced&owner=anna@example.com&page=2'
					)
				}
			}
		}
	}}
	play={async ({ canvas }) => {
		const urls = recordNavigation();
		const chip = canvas.getByRole('button', { name: 'Clear the filter "anna@example.com"' });
		await expect(chip.parentElement).toHaveTextContent('Owner: anna@example.com');
		// In the line with the hits: beside the select a narrow window has no room for it.
		await expect(canvas.getByRole('search')).not.toContainElement(chip);
		await userEvent.click(chip);
		// The other filters stay, and the search takes the focus of the chip, which goes.
		await expect(urls.at(-1)!.search).toBe('?search=Source&status=synced');
		await expect(canvas.getByRole('searchbox')).toHaveFocus();
	}}
>
	{#snippet template()}
		<DataTable
			label="Keys"
			list={{ rows: rows.slice(0, 3), total: 3, page: 1, pageCount: 1 }}
			{columns}
			key={(source) => source.id}
			search="Filter by name"
			{filters}
			linked={[{ name: 'owner', label: 'Owner' }]}
		>
			{#snippet row(source)}<td>{source.name}</td><td class="num">{source.pages}</td><td
				></td>{/snippet}
			{#snippet empty()}<p>No keys.</p>{/snippet}
		</DataTable>
	{/snippet}
</Story>

<Story
	name="A page of many"
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('searchbox', { name: 'Filter by name' })).toBeVisible();
		await expect(canvas.getByRole('combobox', { name: 'Status' })).toHaveValue('');
		await expect(canvas.getByRole('columnheader', { name: /Source/ })).toHaveAttribute(
			'aria-sort',
			'ascending'
		);
		await expect(canvas.getByRole('columnheader', { name: /Pages/ })).toHaveAttribute(
			'aria-sort',
			'none'
		);
		await expect(canvas.getByRole('columnheader', { name: 'Note' })).not.toHaveAttribute(
			'aria-sort'
		);
		await expect(canvas.getAllByRole('row')).toHaveLength(101);
		const pages = canvas.getByRole('navigation', { name: 'Pages of Sources' });
		await expect(pages).toHaveTextContent('1 to 100 of 512');
		// Says which rows came after paging, too.
		await expect(canvas.getByRole('status')).toHaveTextContent('1 to 100 of 512');
		// Seen beside filters, so setting one that leaves a single page moves nothing.
		await expect(canvas.getByRole('status').closest('.sr-only')).toBeNull();
		await expect(canvas.getByRole('button', { name: 'Previous' })).toHaveAttribute(
			'aria-disabled',
			'true'
		);
		await expect(canvas.getByRole('button', { name: 'Next' })).toHaveAttribute(
			'aria-disabled',
			'false'
		);
		await expect(canvas.getByRole('button', { name: 'Page 1' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		await expect(canvas.getByRole('button', { name: 'Page 2' })).not.toHaveAttribute(
			'aria-current'
		);
	}}
>
	{#snippet template()}
		<DataTable
			label="Sources"
			list={{ rows, total: 512, page: 1, pageCount: 6, sort: { key: 'name', descending: false } }}
			{columns}
			key={(source) => source.id}
			search="Filter by name"
			{filters}
		>
			{#snippet row(source)}
				<th scope="row">{source.name}</th>
				<td class="num">{source.pages}</td>
				<td></td>
			{/snippet}
			{#snippet empty()}<p class="muted">No sources yet.</p>{/snippet}
		</DataTable>
	{/snippet}
</Story>

<Story
	name="The last page, shorter than the others"
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('navigation')).toHaveTextContent('511 to 512 of 512');
		await expect(canvas.getByRole('button', { name: 'Next' })).toHaveAttribute(
			'aria-disabled',
			'true'
		);
	}}
>
	{#snippet template()}
		<DataTable
			label="Sources"
			list={{ rows: rows.slice(0, 2), total: 512, page: 52, pageCount: 52 }}
			{columns}
			key={(source) => source.id}
		>
			{#snippet row(source)}<td>{source.name}</td><td class="num">{source.pages}</td><td
				></td>{/snippet}
			{#snippet empty()}<p>No sources.</p>{/snippet}
		</DataTable>
	{/snippet}
</Story>

<Story
	name="Fits one page"
	play={async ({ canvas }) => {
		await expect(canvas.getAllByRole('row')).toHaveLength(4);
		await expect(canvas.queryByRole('navigation')).toBeNull();
		await expect(canvas.queryByRole('search')).toBeNull();
		await expect(canvas.queryByRole('status')).toBeNull();
	}}
>
	{#snippet template()}
		<DataTable
			label="Sources"
			list={{ rows: rows.slice(0, 3), total: 3, page: 1, pageCount: 1 }}
			{columns}
			key={(source) => source.id}
		>
			{#snippet row(source)}
				<th scope="row">{source.name}</th>
				<td class="num">{source.pages}</td>
				<td></td>
			{/snippet}
			{#snippet empty()}<p class="muted">No sources yet.</p>{/snippet}
		</DataTable>
	{/snippet}
</Story>

<Story
	name="Empty"
	play={async ({ canvas }) => {
		await expect(canvas.queryByRole('table')).toBeNull();
		await expect(canvas.getByText('Nothing matches.')).toBeVisible();
		await expect(canvas.getByRole('status')).toHaveTextContent('0 entries');
		await expect(canvas.getByRole('status').closest('.sr-only')).not.toBeNull();
		await expect(canvas.getByRole('searchbox', { name: 'Filter by name' })).toBeVisible();
	}}
>
	{#snippet template()}
		<DataTable
			label="Sources"
			list={{ rows: [], total: 0, page: 1, pageCount: 1 }}
			{columns}
			key={(source: Source) => source.id}
			search="Filter by name"
		>
			{#snippet row(source)}
				<th scope="row">{source.name}</th>
			{/snippet}
			{#snippet empty()}<p class="muted">Nothing matches.</p>{/snippet}
		</DataTable>
	{/snippet}
</Story>

<Story
	name="Grouped rows"
	play={async ({ canvas }) => {
		await expect(
			canvas.getAllByRole('row').map((row) => row.textContent?.replace(/\s+/g, ' ').trim())
		).toEqual(['Name', 'Team A Copy', 'a1', 'a2', 'Team B Copy', 'b1']);
		await expect(canvas.getByRole('columnheader', { name: 'Team A' })).toBeVisible();
	}}
>
	{#snippet template()}
		<DataTable
			label="Members"
			list={wholeList(['a1', 'a2', 'b1'])}
			columns={[{ label: 'Name' }]}
			key={(name) => name}
			group={{
				key: (name) => name[0],
				head: teamHead,
				label: (name) => `Team ${name[0].toUpperCase()}`
			}}
			row={member}
			empty={nobody}
		/>
	{/snippet}
</Story>

<Story
	name="Actions for all that is listed"
	play={async ({ canvas }) => {
		const action = canvas.getByRole('button', { name: 'Copy all' });
		const table = canvas.getByRole('table');
		await expect(
			action.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING
		).toBeTruthy();
	}}
>
	{#snippet template()}
		<DataTable
			label="Members"
			list={wholeList(['a1'])}
			columns={[{ label: 'Name' }]}
			key={(name) => name}
			row={member}
			actions={copyAll}
			empty={nobody}
		/>
	{/snippet}
</Story>

<Story
	name="The line with the hits stays beside actions on several pages"
	play={async ({ canvas }) => {
		const hits = canvas.getByRole('status');
		await expect(hits).toHaveTextContent('1 to 1 of 2');
		await expect(hits.closest('.sr-only')).toBeNull();
		await expect(hits.parentElement).toContainElement(
			canvas.getByRole('button', { name: 'Copy all' })
		);
	}}
>
	{#snippet template()}
		<DataTable
			label="Members"
			list={{ rows: ['a1'], total: 2, page: 1, pageCount: 2 }}
			columns={[{ label: 'Name' }]}
			key={(name) => name}
			row={member}
			search="Filter by name"
			actions={copyAll}
			empty={nobody}
		/>
	{/snippet}
</Story>

<Story
	name="What an action reports moves no other"
	play={async ({ canvas }) => {
		const last = canvas.getByRole('button', { name: 'Remove all' });
		const report = canvas.getAllByRole('status')[1];
		const before = last.getBoundingClientRect();
		report.textContent = 'Could not copy. Open the list';
		await expect(last.getBoundingClientRect()).toEqual(before);
		const copy = canvas.getByRole('button', { name: 'Copy all' }).getBoundingClientRect();
		await expect(report.getBoundingClientRect().left - copy.right).toBe(12);
	}}
>
	{#snippet template()}
		<DataTable
			label="Members"
			list={wholeList(['a1'])}
			columns={[{ label: 'Name' }]}
			key={(name) => name}
			row={member}
			actions={copyAndRemove}
			empty={nobody}
		/>
	{/snippet}
</Story>

<Story
	name="No actions for an empty list"
	play={async ({ canvas }) => {
		await expect(canvas.getByText('Nobody')).toBeVisible();
		await expect(canvas.queryByRole('button', { name: 'Copy all' })).toBeNull();
	}}
>
	{#snippet template()}
		<DataTable
			label="Members"
			list={wholeList<string>([])}
			columns={[{ label: 'Name' }]}
			key={(name) => name}
			row={member}
			actions={copyAll}
			empty={nobody}
		/>
	{/snippet}
</Story>

<Story
	name="A table in a cell"
	play={async ({ canvas }) => {
		const padding = (name: string) =>
			getComputedStyle(canvas.getByRole('cell', { name })).paddingInlineStart;
		await expect(padding('a1')).toBe('12px');
		await expect(padding('Monday')).toBe('0px');
		await expect(getComputedStyle(canvas.getByRole('cell', { name: 'Monday' })).minWidth).not.toBe(
			'192px'
		);
	}}
>
	{#snippet template()}
		<DataTable
			label="Members"
			list={wholeList(['a1'])}
			columns={[{ label: 'Name' }, { label: 'Days' }]}
			key={(name) => name}
			row={memberWithDays}
			empty={nobody}
		/>
	{/snippet}
</Story>

{#snippet memberWithDays(name: string)}
	<td>{name}</td>
	<td aria-label="Days">
		<table>
			<thead><tr><th scope="col">Day</th><th scope="col">Hours</th></tr></thead>
			<tbody><tr><td>Monday</td><td>8</td></tr></tbody>
		</table>
	</td>
{/snippet}
{#snippet teamHead(name: string)}Team {name[0].toUpperCase()}
	<button>Copy</button>{/snippet}
{#snippet copyAndRemove()}<button>Copy all</button><span role="status"></span>
	<button>Remove all</button>{/snippet}
{#snippet copyAll()}<button>Copy all</button>{/snippet}
{#snippet member(name: string)}<td>{name}</td>{/snippet}
{#snippet nobody()}<p>Nobody</p>{/snippet}
