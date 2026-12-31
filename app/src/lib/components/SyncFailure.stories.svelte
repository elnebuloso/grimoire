<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, within } from 'storybook/test';
	import SyncFailure from './SyncFailure.svelte';

	const { Story } = defineMeta({
		title: 'SyncFailure',
		component: SyncFailure,
		args: {
			error: 'no page could be indexed, no Markdown file below the source path "docs"',
			kind: 'noPage',
			paused: false
		}
	});
</script>

<Story
	name="Synced before"
	args={{ lastSyncedAt: '2026-11-02T08:00:00.000Z' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('alert')).toHaveTextContent(
			'Agents keep getting the pages of the last successful sync.'
		);
		await expect(canvas.getByRole('alert')).not.toHaveTextContent('Only "Sync now"');
	}}
/>

<Story
	name="Never synced"
	args={{ lastSyncedAt: null }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('alert')).toHaveTextContent(
			'Agents get nothing from this source until a sync succeeds.'
		);
	}}
/>

<Story
	name="Paused"
	args={{ lastSyncedAt: null, paused: true }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('alert')).toHaveTextContent(
			'Agents get nothing from this source until a sync succeeds. Only "Sync now" syncs this source.'
		);
	}}
/>

<Story
	name="With the button that tries again"
	play={async ({ canvas }) => {
		await expect(
			within(canvas.getByRole('alert')).getByRole('button', { name: 'Sync now' })
		).toBeVisible();
	}}
>
	{#snippet template(args)}
		<SyncFailure {...args} lastSyncedAt={null}>
			{#snippet action()}<button>Sync now</button>{/snippet}
		</SyncFailure>
	{/snippet}
</Story>
