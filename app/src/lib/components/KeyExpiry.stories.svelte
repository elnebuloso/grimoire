<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import KeyExpiry from './KeyExpiry.svelte';

	const { Story } = defineMeta({
		title: 'KeyExpiry',
		component: KeyExpiry,
		args: { today: '2026-10-30' }
	});
</script>

<Story
	name="No end"
	args={{ validUntil: null }}
	play={async ({ canvasElement }) => {
		await expect(canvasElement).toHaveTextContent(/^no end$/);
	}}
/>

<Story
	name="Far away"
	args={{ validUntil: '2026-11-14' }}
	play={async ({ canvasElement }) => {
		await expect(canvasElement).toHaveTextContent(/^Nov 14, 2026$/);
	}}
/>

<Story
	name="Expires soon"
	args={{ validUntil: '2026-11-13' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByText('expires soon')).toBeVisible();
	}}
/>

<Story
	name="Last day"
	args={{ validUntil: '2026-10-30' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByText('expires soon')).toBeVisible();
	}}
/>

<Story
	name="Expired"
	args={{ validUntil: '2026-10-29' }}
	play={async ({ canvas }) => {
		const mark = canvas.getByText('expired');
		await expect(mark).toBeVisible();
		await expect(getComputedStyle(mark, '::before').content).toContain('! ');
	}}
/>
