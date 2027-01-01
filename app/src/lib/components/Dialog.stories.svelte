<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { tick } from 'svelte';
	import { expect, userEvent, waitFor } from 'storybook/test';
	import Dialog from './Dialog.svelte';

	const { Story } = defineMeta({ title: 'Dialog', component: Dialog });
</script>

<script lang="ts">
	let open = $state(true);
	let asked = 0;
	let more = $state(false);
</script>

<Story
	name="Open"
	play={async ({ canvas }) => {
		const dialog = canvas.getByRole('dialog', { name: 'Invite a user' });
		await expect(dialog).toBeVisible();
		await expect(dialog).toHaveTextContent('They get a link by mail.');
	}}
>
	{#snippet template()}
		<Dialog open title="Invite a user">
			<p>They get a link by mail.</p>
		</Dialog>
	{/snippet}
</Story>

<Story
	name="A long name without a break"
	play={async ({ canvas }) => {
		const dialog = canvas.getByRole('dialog');
		await waitFor(() => expect(dialog).toBeVisible());
		await expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth);
	}}
>
	{#snippet template()}
		<Dialog open title={`Revoke the key ${'x'.repeat(80)}?`}>
			<p>{'y'.repeat(200)}</p>
		</Dialog>
	{/snippet}
</Story>

<Story
	name="Higher than the window"
	play={async ({ canvas }) => {
		const dialog = canvas.getByRole('dialog');
		await waitFor(() => expect(dialog).toBeVisible());
		const button = canvas.getByRole('button', { name: 'Create key' });
		const edge = () => dialog.getBoundingClientRect().bottom;
		await expect(dialog.scrollHeight).toBeGreaterThan(dialog.clientHeight);
		await expect(button.getBoundingClientRect().bottom).toBeLessThan(edge());
		// A field reached by key stops above the buttons, its focus ring included.
		const last = canvas.getByRole('textbox', { name: 'Field 40' });
		last.focus();
		await expect(last.getBoundingClientRect().bottom + 4).toBeLessThan(
			button.parentElement!.getBoundingClientRect().top + 1
		);
	}}
>
	{#snippet template()}
		<Dialog open title="New key">
			{#each Array.from({ length: 40 }, (_, index) => index + 1) as number (number)}
				<label>Field {number} <input /></label>
			{/each}
			{#snippet actions()}<button class="primary">Create key</button>{/snippet}
		</Dialog>
	{/snippet}
</Story>

<Story
	name="Grows downwards"
	play={async ({ canvas }) => {
		more = false;
		const dialog = canvas.getByRole('dialog');
		await waitFor(() => expect(dialog).toBeVisible());
		const before = dialog.getBoundingClientRect();
		await userEvent.click(canvas.getByRole('checkbox', { name: 'Admin' }));
		const after = dialog.getBoundingClientRect();
		await expect(after.height).toBeGreaterThan(before.height);
		await expect(after.top).toBe(before.top);
	}}
>
	{#snippet template()}
		<Dialog open title="Invite a user">
			<label><input type="checkbox" bind:checked={more} /> Admin</label>
			{#if more}<label>Your current password <input type="password" /></label>{/if}
			{#snippet actions()}<button class="primary">Send invitation</button>{/snippet}
		</Dialog>
	{/snippet}
</Story>

<Story
	name="Asked before it closes"
	play={async ({ canvas }) => {
		open = true;
		const dialog = canvas.getByRole('dialog') as HTMLDialogElement;
		await waitFor(() => expect(dialog).toBeVisible());
		asked = 0;
		// Prevented, the key press never reaches the browser's own closing.
		const press = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
		dialog.dispatchEvent(press);
		await expect(press.defaultPrevented).toBe(true);
		const cancel = new Event('cancel', { cancelable: true });
		dialog.dispatchEvent(cancel);
		await expect(cancel.defaultPrevented).toBe(true);
		await userEvent.pointer({ keys: '[MouseLeft]', target: dialog });
		await expect(asked).toBe(3);
		await expect(dialog).toBeVisible();
	}}
>
	{#snippet template()}
		<Dialog
			bind:open
			title="A new key"
			mayClose={() => {
				asked++;
				return false;
			}}
		>
			<button>Copy key</button>
		</Dialog>
	{/snippet}
</Story>

<Story
	name="Closed by the browser or beside the box"
	play={async ({ canvas }) => {
		const dialog = canvas.getByRole('dialog') as HTMLDialogElement;
		// What Escape does in the browser: the dialog closes and `open` follows.
		dialog.close();
		await waitFor(() => expect(open).toBe(false));
		open = true;
		await waitFor(() => expect(canvas.getByRole('dialog')).toBeVisible());
		// Pressed and released on the backdrop, which is the dialog element itself, not its box.
		await userEvent.pointer({ keys: '[MouseLeft]', target: dialog });
		await waitFor(() => expect(open).toBe(false));
	}}
>
	{#snippet template()}
		<Dialog bind:open title="Invite a user">
			<button>Send invitation</button>
		</Dialog>
	{/snippet}
</Story>

<Story
	name="Opened again right after it closed"
	play={async ({ canvas }) => {
		open = true;
		await waitFor(() => expect(canvas.getByRole('dialog')).toBeVisible());
		open = false;
		await tick();
		open = true;
		await tick();
		// The browser reports the first closing only now.
		await new Promise((done) => setTimeout(done, 50));
		await expect(open).toBe(true);
		await expect(canvas.getByRole('dialog')).toBeVisible();
	}}
>
	{#snippet template()}
		<Dialog bind:open title="Invite a user"><button>Send invitation</button></Dialog>
	{/snippet}
</Story>

<Story
	name="Kept when a press inside is released beside the box"
	play={async ({ canvas }) => {
		open = true;
		const dialog = canvas.getByRole('dialog') as HTMLDialogElement;
		const field = canvas.getByRole('textbox', { name: 'Email address' });
		await userEvent.type(field, 'anna@example.com');
		// Selecting the text and letting go over the backdrop: the browser clicks the dialog.
		await userEvent.pointer([
			{ keys: '[MouseLeft>]', target: field },
			{ target: dialog },
			{ keys: '[/MouseLeft]' }
		]);
		await expect(open).toBe(true);
		await expect(field).toHaveValue('anna@example.com');
	}}
>
	{#snippet template()}
		<Dialog bind:open title="Invite a user">
			<label>Email address <input name="email" /></label>
		</Dialog>
	{/snippet}
</Story>

<Story
	name="Closed"
	play={async ({ canvas }) => {
		await expect(canvas.queryByRole('dialog')).toBeNull();
	}}
>
	{#snippet template()}
		<Dialog title="Invite a user"><p>They get a link by mail.</p></Dialog>
	{/snippet}
</Story>
