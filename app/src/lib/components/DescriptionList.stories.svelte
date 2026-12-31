<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import DescriptionList from './DescriptionList.svelte';

	const { Story } = defineMeta({ title: 'DescriptionList', component: DescriptionList });
</script>

{#snippet snippetValue()}<em>rendered by a snippet</em>{/snippet}

<Story
	name="Terms and values"
	args={{
		items: [
			['Last sync', 'never'],
			['Pages', 12]
		]
	}}
	play={async ({ canvas }) => {
		const terms = canvas.getAllByRole('term');
		const values = canvas.getAllByRole('definition');
		await expect(terms.map((term) => term.textContent)).toEqual(['Last sync', 'Pages']);
		await expect(values.map((value) => value.textContent)).toEqual(['never', '12']);
	}}
/>

<Story
	name="Snippet as value"
	args={{ items: [['Last sync', snippetValue]] }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('definition')).toHaveTextContent('rendered by a snippet');
	}}
/>

<Story
	name="Empty"
	args={{ items: [] }}
	play={async ({ canvas }) => {
		await expect(canvas.queryAllByRole('term')).toHaveLength(0);
	}}
/>

<Story
	name="Numbers"
	args={{
		numbers: true,
		items: [
			['Sources', 4],
			['Tokens', 3222]
		]
	}}
	play={async ({ canvas }) => {
		const values = canvas.getAllByRole('definition');
		await expect(values.map((value) => value.textContent?.trim())).toEqual(['4', '3,222']);
		await expect(getComputedStyle(values[1]).textAlign).toBe('end');
	}}
/>

<Story
	name="Numbers that lead somewhere"
	args={{
		numbers: true,
		items: [
			['Sources', 1234, '/manage/sources'],
			['Pages', 12]
		]
	}}
	play={async ({ canvas }) => {
		const link = canvas.getByRole('link', { name: 'Sources: 1,234' });
		await expect(link).toHaveAttribute('href', '/manage/sources');
		await expect(canvas.getAllByRole('link')).toHaveLength(1);
		// The cell with its padding, not the figure alone.
		const cell = canvas.getAllByRole('definition')[0];
		await expect(link.getBoundingClientRect().width).toBe(cell.getBoundingClientRect().width);
		await expect(link.getBoundingClientRect().height).toBeGreaterThan(36);
	}}
/>
