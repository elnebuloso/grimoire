<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent } from 'storybook/test';
	import QuestionForm from './QuestionForm.svelte';

	const { Story } = defineMeta({ title: 'QuestionForm', component: QuestionForm });
</script>

<Story
	name="Not asked yet"
	args={{ question: '', sources: 1038, total: 1038, publicOnly: false }}
	play={async ({ canvas }) => {
		const field = canvas.getByRole('searchbox', { name: 'Question to the documentation' });
		await expect(field).toHaveAttribute('placeholder', 'A question or a few words');
		await expect(field).toHaveAttribute('maxlength', '500');
		await expect(canvas.getByRole('search', { name: 'Search' })).toHaveAttribute('method', 'get');
		await expect(canvas.getByText('Searches all 1,038 sources')).toBeVisible();
	}}
/>

<Story
	name="Asked by a visitor"
	args={{ question: 'rollback', sources: 3, total: 3, publicOnly: true }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('searchbox')).toHaveValue('rollback');
		await expect(canvas.getByText('Searches 3 public sources')).toBeVisible();
	}}
/>

<Story
	name="Empty question"
	args={{
		question: '',
		sources: 1,
		total: 1,
		publicOnly: true,
		refusal: { error: 'Enter a question or a few words.', field: 'q' }
	}}
	play={async ({ canvas }) => {
		const field = canvas.getByRole('searchbox');
		await expect(field).toHaveFocus();
		await expect(field).toHaveAccessibleDescription('Enter a question or a few words.');
		await expect(canvas.getByText('Searches the one public source')).toBeVisible();
		await userEvent.type(field, 'r');
		await expect(field).not.toHaveAttribute('aria-invalid');
		await expect(canvas.queryByText('Enter a question or a few words.')).toBeNull();
	}}
/>

<Story
	name="Some sources without pages"
	args={{ question: '', sources: 2, total: 4, publicOnly: false }}
	play={async ({ canvas }) => {
		await expect(
			canvas.getByText('Searches 2 of 4 sources; the others have no pages')
		).toBeVisible();
	}}
/>

<Story
	name="One public source without pages"
	args={{ question: '', sources: 1, total: 2, publicOnly: true }}
	play={async ({ canvas }) => {
		await expect(
			canvas.getByText('Searches 1 of 2 public sources; the other has no pages')
		).toBeVisible();
	}}
/>
