<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, within } from 'storybook/test';
	import type { ListPage } from '#lib/list.js';
	import SourceTable, { type SourceRow } from './SourceTable.svelte';

	const { Story } = defineMeta({ title: 'SourceTable', component: SourceTable });

	type Source = SourceRow & { name: string; slug: string };

	const rows: Source[] = [
		{
			id: 1,
			name: 'Billing docs',
			slug: 'billing-docs',
			visibility: 'public',
			pages: 42,
			lastSync: '2026-11-06T09:00:00Z',
			lastCheck: '2026-11-06T09:00:00Z',
			error: false,
			paused: false,
			warnings: 0
		},
		{
			id: 2,
			name: 'Platform archive',
			slug: 'platform-archive',
			visibility: 'internal',
			pages: 0,
			lastSync: null,
			lastCheck: '2026-11-06T09:05:00Z',
			error: true,
			paused: false,
			warnings: 0
		}
	];
	const list: ListPage<Source> = { rows, total: rows.length, page: 1, pageCount: 1 };
	const flawed: ListPage<Source> = {
		...list,
		rows: [
			{ ...rows[0], id: 1, name: 'Twice', overlap: 'duplicate', warnings: 2 },
			{ ...rows[0], id: 2, name: 'Inside', paused: true, overlap: 'overlap', warnings: 1 },
			{ ...rows[0], id: 3, name: 'Running', overlap: 'overlap', warnings: 12 },
			{ ...rows[0], id: 4, name: `Fine ${'and long '.repeat(20)}` }
		],
		total: 4
	};
	const noSources: ListPage<Source> = { rows: [], total: 0, page: 1, pageCount: 1 };
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- a story has no base path -->
{#snippet name(source: Source)}<a href="/manage/sources/{source.id}/settings">{source.name}</a
	>{/snippet}
<!-- eslint-enable svelte/no-navigation-without-resolve -->
{#snippet actions(source: Source)}<button aria-label="Actions for {source.name}">…</button
	>{/snippet}
{#snippet empty()}<p>No sources yet.</p>{/snippet}

<Story
	name="No source open"
	play={async ({ canvas }) => {
		// The last check has no room in the narrow window of the tests.
		await expect(canvas.getAllByRole('columnheader', { hidden: true })).toHaveLength(6);
		await expect(canvas.queryByRole('columnheader', { name: /^Last check/ })).toBeNull();
		await expect(canvas.getByRole('link', { name: 'Billing docs' })).toBeVisible();
		await expect(canvas.getByRole('button', { name: 'Actions for Billing docs' })).toBeVisible();
		const archive = canvas.getByRole('row', { name: /Platform archive/ });
		await expect(within(archive).getByText('Error')).toBeVisible();
		await expect(within(archive).getByText('internal')).toBeVisible();
	}}
>
	{#snippet template()}
		<SourceTable {list} timeZone="UTC" beside="" {name} {actions} {empty} />
	{/snippet}
</Story>

<Story
	name="Beside an open source, only name and state"
	play={async ({ canvas }) => {
		await expect(canvas.getAllByRole('columnheader')).toHaveLength(2);
		await expect(canvas.queryByRole('button', { name: /^Actions/ })).toBeNull();
		await expect(canvas.getByRole('row', { name: /Billing docs/ })).toHaveClass('current');
		await expect(canvas.getByRole('row', { name: /Platform archive/ })).not.toHaveClass('current');
	}}
>
	{#snippet template()}
		<SourceTable {list} timeZone="UTC" beside="1" {name} {actions} {empty} />
	{/snippet}
</Story>

<Story
	name="What is wrong beside the state"
	play={async ({ canvas, canvasElement }) => {
		const state = (name: string) =>
			within(canvas.getByRole('row', { name: new RegExp(name) }))
				.getAllByRole('cell')
				.at(-2)!;
		// As if nothing were wrong, "ok" would stand beside it.
		await expect(state('Twice')).toHaveTextContent(/^Duplicate 2 warnings$/);
		await expect(state('Inside')).toHaveTextContent(/^Paused Overlap 1 warning$/);
		await expect(state('Running')).toHaveTextContent(/^syncing, 25% Overlap 12 warnings$/);
		await expect(state('Fine')).toHaveTextContent(/^ok$/);

		const rows = [...canvasElement.querySelectorAll<HTMLElement>('tbody tr')];
		const heights = rows.map((row) => Math.round(row.getBoundingClientRect().height));
		await expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
	}}
>
	{#snippet template()}
		<SourceTable
			list={flawed}
			syncs={{ 3: { done: 1200, total: 4755 } }}
			timeZone="UTC"
			beside=""
			{name}
			{actions}
			{empty}
		/>
	{/snippet}
</Story>

<Story
	name="Empty"
	play={async ({ canvas }) => {
		await expect(canvas.getByText('No sources yet.')).toBeVisible();
		await expect(canvas.queryByRole('table')).toBeNull();
	}}
>
	{#snippet template()}
		<SourceTable list={noSources} timeZone="UTC" beside="" {name} {actions} {empty} />
	{/snippet}
</Story>
