<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import SourceActions from './SourceActions.svelte';

	const { Story } = defineMeta({
		title: 'SourceActions',
		component: SourceActions,
		args: { source: { id: 3, name: 'Billing docs', slug: 'billing-docs' } }
	});

	/** The forms sent, by the action they post to: Storybook's `enhance` reports them. */
	function recordPosts(): (string | null)[] {
		const posts: (string | null)[] = [];
		window.addEventListener('storybook:enhance', (event) => {
			const submit = (event as CustomEvent<[SubmitEvent]>).detail[0];
			posts.push((submit.target as HTMLFormElement).getAttribute('action'));
		});
		return posts;
	}
</script>

<Story
	name="The new slug is checked before anything is confirmed"
	play={async ({ canvas }) => {
		const posts = recordPosts();
		await userEvent.click(canvas.getByRole('button', { name: 'Actions for Billing docs' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Change the slug of Billing docs' }));
		const field = canvas.getByLabelText('New slug');
		await waitFor(() => expect(field).toHaveFocus());
		await expect(field).toHaveValue('billing-docs');
		await expect(
			within(canvas.getByRole('dialog')).queryByLabelText('Type billing-docs to confirm')
		).toBeNull();
		await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
		await expect(posts).toEqual(['/manage/sources/3?/checkSlug']);
	}}
/>

<Story
	name="Deleting asks for the slug"
	play={async ({ canvas }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Actions for Billing docs' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Delete Billing docs' }));
		await expect(
			canvas.getByRole('dialog', { name: 'Delete the source Billing docs?' })
		).toBeVisible();
		await expect(canvas.getByRole('button', { name: 'Delete source' })).toBeDisabled();
		await userEvent.type(canvas.getByLabelText('Type billing-docs to confirm'), 'billing-docs');
		await expect(canvas.getByRole('button', { name: 'Delete source' })).toBeEnabled();
	}}
/>
