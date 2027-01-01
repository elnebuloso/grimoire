<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import KeyLastUse from './KeyLastUse.svelte';

	const { Story } = defineMeta({
		title: 'KeyLastUse',
		component: KeyLastUse,
		args: { createdAt: '2026-10-29T23:30:00.000Z', timeZone: 'Europe/Berlin' }
	});
</script>

<Story
	name="Never used"
	args={{ lastUsedAt: null }}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvasElement).toHaveTextContent('never used');
		// The day in the time zone of the instance.
		await expect(canvas.getByText('created Oct 30, 2026')).toBeVisible();
	}}
/>

<Story
	name="Used"
	args={{ lastUsedAt: '2026-10-30T12:00:00.000Z' }}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvasElement.querySelector('time')).toBeVisible();
		await expect(canvas.queryByText(/created/)).toBeNull();
	}}
/>
