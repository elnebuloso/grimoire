<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import SourceSettingsFooter from './SourceSettingsFooter.svelte';

	const { Story } = defineMeta({
		title: 'SourceSettingsFooter',
		component: SourceSettingsFooter,
		args: { form: 'source', isNew: false, cancelHref: '/manage/sources' }
	});
</script>

<Story
	name="Saved source"
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('button', { name: 'Save' })).toHaveAttribute('form', 'source');
		await expect(canvas.getByRole('link', { name: 'Cancel' })).toHaveAttribute(
			'href',
			'/manage/sources'
		);
		await expect(canvas.queryByRole('alert')).toBeNull();
	}}
/>

<Story
	name="Refused as a whole"
	args={{ isNew: true, refusal: { error: 'The Git server cannot be reached.' } }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('alert')).toHaveTextContent('The Git server cannot be reached.');
		await expect(canvas.getByRole('button', { name: 'Create source' })).toBeVisible();
	}}
/>

<Story
	name="Refused at a field, which says so itself"
	args={{ refusal: { error: 'Enter the branch.', field: 'branch' } }}
	play={async ({ canvas }) => {
		await expect(canvas.queryByRole('alert')).toBeNull();
	}}
/>
