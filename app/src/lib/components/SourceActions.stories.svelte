<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import SourceActions from './SourceActions.svelte';

	const { Story } = defineMeta({
		title: 'SourceActions',
		component: SourceActions,
		args: { source: { id: 3, name: 'Billing docs', slug: 'billing-docs' } }
	});

	const OPEN = 'Actions for Billing docs';
	const idle = { paused: false, running: false };

	/** The entries of the open menu, in their order. */
	const entries = (menu: HTMLElement) =>
		[...menu.querySelectorAll('[popover] button')]
			.filter((button) => button.checkVisibility())
			.map((button) => button.textContent.trim());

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
	name="In the panel, without the actions for its syncs"
	play={async ({ canvas, canvasElement }) => {
		await userEvent.click(canvas.getByRole('button', { name: OPEN }));
		await expect(entries(canvasElement)).toEqual(['Change the slug', 'Delete']);
	}}
/>

<Story
	name="In the list, the actions for its syncs first"
	args={{ sync: idle }}
	play={async ({ canvas, canvasElement }) => {
		const posts = recordPosts();
		await userEvent.click(canvas.getByRole('button', { name: OPEN }));
		await expect(entries(canvasElement)).toEqual([
			'Sync now',
			'Pause',
			'Change the slug',
			'Delete'
		]);
		await userEvent.click(canvas.getByRole('button', { name: 'Sync now: Billing docs' }));
		await userEvent.click(canvas.getByRole('button', { name: OPEN }));
		await userEvent.click(canvas.getByRole('button', { name: 'Pause Billing docs' }));
		await expect(posts).toEqual(['/manage/sources/3?/sync', '/manage/sources/3?/pause']);
	}}
/>

<Story
	name="Paused, it can be synced and resumed"
	args={{ sync: { ...idle, paused: true } }}
	play={async ({ canvas, canvasElement }) => {
		await userEvent.click(canvas.getByRole('button', { name: OPEN }));
		await expect(entries(canvasElement)).toEqual([
			'Sync now',
			'Resume',
			'Change the slug',
			'Delete'
		]);
	}}
/>

<Story
	name="While it syncs, that can be cancelled"
	args={{ sync: { ...idle, running: true } }}
	play={async ({ canvas, canvasElement }) => {
		const posts = recordPosts();
		await userEvent.click(canvas.getByRole('button', { name: OPEN }));
		await expect(entries(canvasElement)).toEqual(['Cancel sync', 'Change the slug', 'Delete']);
		await userEvent.click(canvas.getByRole('button', { name: 'Cancel sync of Billing docs' }));
		await expect(posts).toEqual(['/manage/sources/3?/cancel']);
	}}
/>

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
