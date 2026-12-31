<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent } from 'storybook/test';
	import QuestionForm from './QuestionForm.svelte';

	const { Story } = defineMeta({ title: 'QuestionForm', component: QuestionForm });
</script>

<Story
	name="Not asked yet"
	args={{ question: '', sources: 38, publicOnly: false }}
	play={async ({ canvas }) => {
		const field = canvas.getByRole('searchbox', { name: 'Question to the documentation' });
		await expect(field).toHaveAttribute('placeholder', 'e.g. roll back a deployment');
		await expect(field).toHaveAttribute('maxlength', '500');
		await expect(canvas.getByRole('search', { name: 'Search' })).toHaveAttribute('method', 'get');
		await expect(canvas.getByText('Searches all 38 sources')).toBeVisible();
	}}
/>

<Story
	name="Asked by a visitor"
	args={{ question: 'rollback', sources: 3, publicOnly: true }}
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
		publicOnly: true,
		refusal: { error: 'Enter search terms.', field: 'q' }
	}}
	play={async ({ canvas }) => {
		const field = canvas.getByRole('searchbox');
		await expect(field).toHaveFocus();
		await expect(field).toHaveAccessibleDescription('Enter search terms.');
		await expect(canvas.getByText('Searches the one public source')).toBeVisible();
		await userEvent.type(field, 'r');
		await expect(field).not.toHaveAttribute('aria-invalid');
		await expect(canvas.queryByText('Enter search terms.')).toBeNull();
	}}
/>
