<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, waitFor } from 'storybook/test';
	import ActionMenu from './ActionMenu.svelte';
	import ConfirmAction from './ConfirmAction.svelte';

	const { Story } = defineMeta({ title: 'ActionMenu', component: ActionMenu });

	const args = { label: 'Actions for ada@example.com' };
</script>

{#snippet actions()}
	<ConfirmAction
		action="?/passwordLink"
		label="Send password link"
		buttonLabel="Send password link to ada@example.com"
		title="Send ada@example.com a link to set the password?"
		consequence="Whoever has the link can set the password and log in with it."
		success="Link to set the password sent to ada@example.com."
	/>
	<ConfirmAction
		action="?/delete"
		label="Delete"
		buttonLabel="Delete ada@example.com"
		title="Delete ada@example.com?"
		consequence="The account and all its sessions end at once. This cannot be undone."
		danger
		success="ada@example.com deleted."
	/>
{/snippet}

<Story
	name="Closed"
	{args}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('button', { name: 'Actions for ada@example.com' })).toBeVisible();
		await expect(canvas.queryByRole('button', { name: 'Delete ada@example.com' })).toBeNull();
	}}
>
	{#snippet template(args)}<ActionMenu label={args.label}>{@render actions()}</ActionMenu>{/snippet}
</Story>

<Story
	name="Open"
	{args}
	play={async ({ canvas }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Actions for ada@example.com' }));
		await expect(
			canvas.getByRole('button', { name: 'Send password link to ada@example.com' })
		).toBeVisible();
		await expect(canvas.getByRole('button', { name: 'Delete ada@example.com' })).toBeVisible();
	}}
>
	{#snippet template(args)}<ActionMenu label={args.label}>{@render actions()}</ActionMenu>{/snippet}
</Story>

<Story
	name="An action closes the menu, asks first and gives the focus back"
	{args}
	play={async ({ canvas }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Actions for ada@example.com' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Delete ada@example.com' }));
		await expect(canvas.getByRole('dialog', { name: 'Delete ada@example.com?' })).toBeVisible();
		await expect(canvas.queryByRole('button', { name: 'Delete ada@example.com' })).toBeNull();

		await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
		await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
		await expect(canvas.queryByRole('button', { name: 'Delete ada@example.com' })).toBeNull();
		await expect(canvas.getByRole('button', { name: 'Actions for ada@example.com' })).toHaveFocus();
	}}
>
	{#snippet template(args)}<ActionMenu label={args.label}>{@render actions()}</ActionMenu>{/snippet}
</Story>

<Story
	name="An action not available leaves the menu open, and says why"
	{args}
	play={async ({ canvas }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Actions for ada@example.com' }));
		const entry = canvas.getByRole('button', { name: 'Give up admin role' });
		await expect(entry).toHaveAccessibleDescription('You are the last admin.');
		await userEvent.click(entry);
		await userEvent.click(canvas.getByText('You are the last admin.'));
		await expect(entry).toBeVisible();
		await userEvent.click(canvas.getByRole('button', { name: 'Delete ada@example.com' }));
		await expect(canvas.queryByRole('button', { name: 'Give up admin role' })).toBeNull();
	}}
>
	{#snippet template(args)}
		<ActionMenu label={args.label}>
			<button type="button" aria-disabled="true" aria-describedby="reason"
				>Give up admin role</button
			>
			<p id="reason">You are the last admin.</p>
			{@render actions()}
		</ActionMenu>
	{/snippet}
</Story>
