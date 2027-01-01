<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent } from 'storybook/test';
	import KeyScope from './KeyScope.svelte';

	const { Story } = defineMeta({ title: 'KeyScope', component: KeyScope });
</script>

<Story
	name="All sources"
	args={{ sources: 'all' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByText('all sources')).toBeVisible();
	}}
/>

<Story
	name="No source left"
	args={{ sources: [] }}
	play={async ({ canvas }) => {
		await expect(canvas.getByText('only public sources')).toBeVisible();
	}}
/>

<Story
	name="No source by name"
	args={{ sources: [], names: true }}
	play={async ({ canvas }) => {
		await expect(canvas.getByText('no sources')).toBeVisible();
	}}
/>

<Story
	name="A few sources"
	args={{ sources: ['billing-docs', 'platform-docs'] }}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvas.getByText('billing-docs')).toBeVisible();
		await expect(canvasElement).toHaveTextContent('billing-docs, platform-docs');
		await expect(canvas.queryByText(/more/)).toBeNull();
	}}
/>

<Story
	name="Many sources, shortened"
	args={{
		sources: ['auth', 'billing-docs', 'cli', 'deploy', 'events', 'platform-docs']
	}}
	play={async ({ canvas }) => {
		const summary = canvas.getByText(/and 3 more/);
		await expect(summary).toBeVisible();
		await expect(summary.textContent).toBe('auth, billing-docs, cli, and 3 more');
		await expect(canvas.getByText('events')).not.toBeVisible();
		await userEvent.click(summary);
		await expect(canvas.getByText('events')).toBeVisible();
	}}
/>

<Story
	name="A label in the line that unfolds the rest"
	args={{ sources: ['a', 'b', 'c', 'd'], names: true, label: 'The key reads:' }}
	play={async ({ canvas }) => {
		const summary = canvas.getByText(/The key reads:/);
		await expect(summary.tagName).toBe('SUMMARY');
		await expect(summary.textContent).toBe('The key reads: a, b, c, and 1 more');
	}}
/>

<Story
	name="Names instead of slugs"
	args={{ sources: ['Billing docs', 'Platform docs'], names: true }}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvas.getByText('Billing docs, Platform docs')).toBeVisible();
		await expect(canvasElement.querySelector('code')).toBeNull();
	}}
/>
