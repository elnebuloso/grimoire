<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, fn, userEvent, waitFor } from 'storybook/test';
	import ConfirmAction from './ConfirmAction.svelte';
	import TextField from './TextField.svelte';

	const { Story } = defineMeta({ title: 'ConfirmAction', component: ConfirmAction });

	// Storybook's `enhance` reports a submit that gets through as an event instead of posting it.
	function recordSubmits() {
		const submitted = fn();
		window.addEventListener('storybook:enhance', submitted, { once: true });
		return submitted;
	}

	const revoke = {
		action: '?/revoke',
		label: 'Revoke',
		buttonLabel: 'Revoke laptop',
		title: 'Revoke the key laptop?',
		consequence: 'Agents using it lose access at once.',
		danger: true,
		success: 'Key laptop revoked.'
	};
</script>

<script lang="ts">
	let slug = $state('billing-docs');
	let slugError = $state<string>();
</script>

<Story
	name="Asks before it posts"
	args={revoke}
	play={async ({ canvas }) => {
		const submitted = recordSubmits();
		const trigger = canvas.getByRole('button', { name: 'Revoke laptop' });
		await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
		await expect(canvas.queryByRole('dialog')).toBeNull();
		await userEvent.click(trigger);
		await expect(canvas.getByRole('dialog', { name: 'Revoke the key laptop?' })).toBeVisible();
		await expect(submitted).not.toHaveBeenCalled();
		await userEvent.click(canvas.getByRole('button', { name: 'Revoke' }));
		await expect(submitted).toHaveBeenCalledOnce();
	}}
>
	{#snippet template(args)}
		<ConfirmAction {...args}><input type="hidden" name="id" value="3" /></ConfirmAction>
	{/snippet}
</Story>

<Story
	name="Cancelled"
	args={revoke}
	play={async ({ canvas }) => {
		const submitted = recordSubmits();
		await userEvent.click(canvas.getByRole('button', { name: 'Revoke laptop' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
		await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
		await expect(submitted).not.toHaveBeenCalled();
		window.removeEventListener('storybook:enhance', submitted);
	}}
/>

<Story
	name="With a field on the page and a typed slug"
	args={{
		action: '?/slug',
		label: 'Change the slug',
		title: 'Change the slug of Billing docs?',
		consequence: 'IDs and URLs that agents have stored stop working.',
		typed: { value: 'billing-docs', label: 'Type billing-docs to confirm' },
		success: 'Slug changed.'
	}}
	play={async ({ canvas }) => {
		const submitted = recordSubmits();
		const field = canvas.getByLabelText('New slug');
		await userEvent.clear(field);
		// A wrong field on the page is said there, before the dialog covers it.
		await userEvent.click(canvas.getByRole('button', { name: 'Change the slug' }));
		await expect(canvas.queryByRole('dialog')).toBeNull();
		await waitFor(() => expect(field).toHaveFocus());
		await expect(field).toHaveAccessibleDescription('Enter a slug.');
		await userEvent.type(field, 'billing');
		await userEvent.click(canvas.getByRole('button', { name: 'Change the slug' }));
		const dialog = canvas.getByRole('dialog', { name: 'Change the slug of Billing docs?' });
		const confirm = canvas.getAllByRole('button', { name: 'Change the slug' }).at(-1)!;
		await expect(dialog).toContainElement(confirm);
		await expect(confirm).toBeDisabled();
		await userEvent.type(canvas.getByLabelText('Type billing-docs to confirm'), 'billing-docs');
		await userEvent.click(confirm);
		await expect(submitted).toHaveBeenCalledOnce();
	}}
>
	{#snippet template(args)}
		<ConfirmAction
			{...args}
			check={() => {
				slugError = slug ? undefined : 'Enter a slug.';
				return !slugError;
			}}
		>
			<TextField
				label="New slug"
				name="slug"
				required
				value="billing-docs"
				mono
				error={slugError}
				oninput={(event) => (slug = event.currentTarget.value)}
			/>
		</ConfirmAction>
	{/snippet}
</Story>

<Story
	name="Asks for the current password"
	args={{
		action: '?/promote',
		label: 'Make admin',
		title: 'Make ada@example.com an admin?',
		consequence: 'Admins manage the sources, users, all API keys and the settings.',
		password: true,
		success: 'ada@example.com is an admin now.'
	}}
	play={async ({ canvas }) => {
		const submitted = recordSubmits();
		// The empty password field does not keep the dialog from opening.
		await userEvent.click(canvas.getByRole('button', { name: 'Make admin' }));
		const dialog = canvas.getByRole('dialog', { name: 'Make ada@example.com an admin?' });
		const confirm = canvas.getAllByRole('button', { name: 'Make admin' }).at(-1)!;
		await expect(dialog).toContainElement(confirm);
		await userEvent.type(canvas.getByLabelText('Current password'), 'correct horse battery');
		await userEvent.click(confirm);
		await waitFor(() => expect(submitted).toHaveBeenCalledOnce());
	}}
/>
