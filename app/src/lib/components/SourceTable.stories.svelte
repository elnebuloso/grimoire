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
			paused: false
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
			paused: false
		}
	];
	const list: ListPage<Source> = { rows, total: rows.length, page: 1, pageCount: 1 };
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
		await expect(canvas.getAllByRole('columnheader')).toHaveLength(6);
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
