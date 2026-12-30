<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import Logo from './Logo.svelte';

	const { Story } = defineMeta({ title: 'Logo', component: Logo });
</script>

<Story
	name="Beside the name"
	args={{ size: 34 }}
	play={async ({ canvasElement }) => {
		const logo = canvasElement.querySelector('svg')!;
		await expect(logo).toBeVisible();
		await expect(logo).toHaveAttribute('aria-hidden', 'true');
	}}
/>
