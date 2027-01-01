<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, fn, userEvent, waitFor } from 'storybook/test';
	import ConfirmDialog from './ConfirmDialog.svelte';

	const { Story } = defineMeta({
		title: 'ConfirmDialog',
		component: ConfirmDialog,
		args: { open: true, onconfirm: fn() }
	});
</script>

<script lang="ts">
	let reopened = $state(true);
</script>

<Story
	name="Level 1"
	args={{
		title: 'Revoke the key laptop?',
		consequence: 'Agents using it lose access at once.',
		confirmLabel: 'Revoke',
		danger: true
	}}
	play={async ({ args, canvas }) => {
		const dialog = canvas.getByRole('dialog', { name: 'Revoke the key laptop?' });
		await expect(dialog).toHaveTextContent('Agents using it lose access at once.');
		// The safe choice has the focus.
		await waitFor(() => expect(canvas.getByRole('button', { name: 'Cancel' })).toHaveFocus());
		await userEvent.click(canvas.getByRole('button', { name: 'Revoke' }));
		await expect(args.onconfirm).toHaveBeenCalledOnce();
	}}
/>

<Story
	name="Several consequences"
	args={{
		title: 'Delete anna@example.com?',
		consequence: [
			'The account and all its sessions end at once. This cannot be undone.',
			'2 API keys are deleted too: agents using them lose access at once.',
			'Their 1 open admin invitation loses the admin role until another admin sends it again.'
		],
		confirmLabel: 'Delete',
		danger: true
	}}
	play={async ({ canvas }) => {
		// What matters most stands before the list.
		await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
		await expect(canvas.getByRole('list')).not.toHaveTextContent('This cannot be undone.');
	}}
/>

<Story
	name="Asks for the current password"
	args={{
		title: 'Make anna@example.com an admin?',
		consequence:
			'Admins manage the sources, users, all API keys and the settings of this instance.',
		confirmLabel: 'Make admin',
		password: true
	}}
	play={async ({ canvas }) => {
		const field = canvas.getByLabelText('Your current password');
		await expect(field).toBeRequired();
		await expect(field).toHaveAttribute('type', 'password');
		await expect(field).toHaveAttribute('name', 'current');
		// The field to type into has the focus, not the safe choice.
		await waitFor(() => expect(field).toHaveFocus());
	}}
/>

<Story
	name="Asks for a password the account does not have"
	args={{
		title: 'Make anna@example.com an admin?',
		consequence:
			'Admins manage the sources, users, all API keys and the settings of this instance.',
		confirmLabel: 'Make admin',
		password: true,
		hasPassword: false
	}}
	play={async ({ canvas }) => {
		await expect(canvas.queryByLabelText('Your current password')).toBeNull();
		await expect(canvas.getByRole('link', { name: 'Set one under Account' })).toHaveAttribute(
			'href',
			expect.stringMatching(/\/account$/)
		);
		await expect(canvas.getByRole('button', { name: 'Make admin' })).toBeDisabled();
		await waitFor(() => expect(canvas.getByRole('button', { name: 'Cancel' })).toHaveFocus());
	}}
/>

<Story
	name="Cancelled"
	args={{
		title: 'Make anna@example.com an admin?',
		consequence:
			'Admins manage the sources, users, all API keys and the settings of this instance.',
		confirmLabel: 'Make admin'
	}}
	play={async ({ args, canvas }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
		await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
		await expect(args.onconfirm).not.toHaveBeenCalled();
	}}
/>

<Story
	name="Names the way back"
	args={{
		title: 'Close without copying?',
		consequence: 'You have not copied the link yet, and it is not shown again.',
		cancelLabel: 'Back to the link',
		confirmLabel: 'Close anyway',
		danger: true
	}}
	play={async ({ args, canvas }) => {
		const back = canvas.getByRole('button', { name: 'Back to the link' });
		await waitFor(() => expect(back).toHaveFocus());
		await expect(canvas.queryByRole('button', { name: 'Cancel' })).toBeNull();
		await userEvent.click(back);
		await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
		await expect(args.onconfirm).not.toHaveBeenCalled();
	}}
/>

<Story
	name="Level 2, locked until the slug is typed"
	args={{
		title: 'Delete the source Billing docs?',
		consequence: 'Its index is deleted too. This cannot be undone.',
		confirmLabel: 'Delete source',
		danger: true,
		typed: { value: 'billing-docs', label: 'Type billing-docs to confirm' }
	}}
	play={async ({ args, canvas }) => {
		const confirm = canvas.getByRole('button', { name: 'Delete source' });
		const field = canvas.getByLabelText('Type billing-docs to confirm');
		await waitFor(() => expect(field).toHaveFocus());
		await expect(confirm).toBeDisabled();
		// Exact: the server refuses anything else.
		await userEvent.type(field, 'Billing-docs');
		await expect(confirm).toBeDisabled();
		await userEvent.clear(field);
		await userEvent.type(field, 'billing-doc');
		await expect(confirm).toBeDisabled();
		await userEvent.type(field, 's');
		await expect(confirm).toBeEnabled();
		await userEvent.click(confirm);
		await expect(args.onconfirm).toHaveBeenCalledOnce();
	}}
/>

<Story
	name="Locked until the address is typed, in any case"
	args={{
		title: 'Delete anna@example.com?',
		consequence: 'The account and all its sessions end at once. This cannot be undone.',
		confirmLabel: 'Delete',
		danger: true,
		typed: {
			value: 'anna@example.com',
			label: 'Type anna@example.com to confirm',
			email: true
		}
	}}
	play={async ({ canvas }) => {
		const confirm = canvas.getByRole('button', { name: 'Delete' });
		const field = canvas.getByLabelText('Type anna@example.com to confirm');
		await waitFor(() => expect(field).toHaveFocus());
		await userEvent.type(field, ' Anna@Example.co');
		await expect(confirm).toBeDisabled();
		await userEvent.type(field, 'm ');
		await expect(confirm).toBeEnabled();
	}}
/>

<Story
	name="Reopened after cancel, empty and locked"
	play={async ({ canvas }) => {
		reopened = true;
		const field = canvas.getByLabelText('Type billing-docs to confirm');
		await userEvent.type(field, 'billing-docs');
		await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
		await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());

		reopened = true;
		await waitFor(() => expect(canvas.getByRole('dialog')).toBeVisible());
		await expect(canvas.getByLabelText('Type billing-docs to confirm')).toHaveValue('');
		await expect(canvas.getByRole('button', { name: 'Delete source' })).toBeDisabled();
	}}
>
	{#snippet template()}
		<ConfirmDialog
			bind:open={reopened}
			title="Delete the source Billing docs?"
			consequence="Its index is deleted too. This cannot be undone."
			confirmLabel="Delete source"
			danger
			typed={{ value: 'billing-docs', label: 'Type billing-docs to confirm' }}
		/>
	{/snippet}
</Story>

<Story
	name="Refused"
	args={{
		title: 'Remove the admin role of agent@example.com?',
		consequence:
			'They lose access to Management at once. They keep their account and their API keys.',
		confirmLabel: 'Remove admin role',
		danger: true,
		refusal: { error: 'The last admin has to keep the role. Make another user an admin first.' }
	}}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('alert')).toHaveTextContent(
			'The last admin has to keep the role'
		);
	}}
/>

<Story
	name="Refused for the password"
	args={{
		title: 'Make anna@example.com an admin?',
		consequence: 'Admins manage the sources and users of this instance.',
		confirmLabel: 'Make admin',
		password: true,
		refusal: { error: 'Wrong current password.', field: 'current' }
	}}
	play={async ({ canvas }) => {
		const field = canvas.getByLabelText('Your current password');
		await expect(field).toHaveAttribute('aria-invalid', 'true');
		await expect(field).toHaveAccessibleDescription('Wrong current password.');
		await expect(canvas.getAllByRole('alert')).toHaveLength(1);
		// It goes with the first change of the field.
		await userEvent.type(field, 'x');
		await expect(field).not.toHaveAttribute('aria-invalid');
		await expect(canvas.queryByRole('alert')).toBeNull();
	}}
/>

<Story
	name="Running"
	args={{
		title: 'Revoke the key laptop?',
		consequence: 'Agents using it lose access at once.',
		confirmLabel: 'Revoke',
		danger: true,
		busy: true
	}}
	play={async ({ args, canvas }) => {
		const confirm = canvas.getByRole('button', { name: 'Revoke' });
		await expect(confirm).toHaveAttribute('aria-busy', 'true');
		// It looks like a button at work, not like one that is not available.
		await expect(getComputedStyle(confirm).borderStyle).toBe('solid');
		await expect(getComputedStyle(confirm).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
		// It keeps the focus, but takes no second click.
		await userEvent.click(confirm);
		await expect(confirm).toHaveFocus();
		await expect(args.onconfirm).not.toHaveBeenCalled();
		// Nothing closes the dialog before the answer.
		await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeDisabled();
		const dialog = canvas.getByRole('dialog');
		await userEvent.click(dialog);
		await expect(dialog).toBeVisible();
	}}
/>

<Story
	name="Running without an answer"
	args={{
		title: 'Revoke the key laptop?',
		consequence: 'Agents using it lose access at once.',
		confirmLabel: 'Revoke',
		danger: true,
		busy: true
	}}
	beforeEach={() => {
		// The long wait passes at once; the other timers stay as they are.
		const real = window.setTimeout;
		window.setTimeout = ((run: () => void, delay?: number, ...rest: unknown[]) =>
			real(run, delay === 20_000 ? 0 : delay, ...rest)) as typeof window.setTimeout;
		return () => (window.setTimeout = real);
	}}
	play={async ({ canvas }) => {
		const cancel = canvas.getByRole('button', { name: 'Cancel' });
		await waitFor(() => expect(cancel).toBeEnabled());
		await expect(canvas.getByRole('button', { name: 'Revoke' })).toHaveAttribute(
			'aria-busy',
			'true'
		);
		await userEvent.click(cancel);
		await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
	}}
/>
