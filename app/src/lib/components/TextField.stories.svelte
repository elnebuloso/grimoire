<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent } from 'storybook/test';
	import TextField from './TextField.svelte';

	const { Story } = defineMeta({ title: 'TextField', component: TextField });

	const hidden = (input: HTMLInputElement) =>
		input.type === 'password' ||
		getComputedStyle(input).getPropertyValue('-webkit-text-security') === 'disc';

	/** Types, shows it and sends the form: the field keeps focus and caret, and hides it again. */
	async function showAndHide(
		canvas: { getByRole: (role: string, options: { name: string }) => HTMLElement },
		input: HTMLInputElement
	) {
		const button = canvas.getByRole('button', { name: 'Show what is typed' });
		await expect(button).toHaveAccessibleDescription(
			input.labels![0].querySelector('span')!.textContent!
		);
		await userEvent.type(input, 'harbour lantern');
		input.setSelectionRange(3, 7);
		await expect(hidden(input)).toBe(true);
		await userEvent.click(button);
		await expect(button).toHaveAttribute('aria-pressed', 'true');
		await expect(button).toHaveAttribute('title', 'Hide what is typed');
		await expect(button).toHaveAccessibleName('Show what is typed');
		await expect(hidden(input)).toBe(false);
		await expect(input).toHaveFocus();
		await expect([input.selectionStart, input.selectionEnd]).toEqual([3, 7]);
		await userEvent.click(button);
		await expect(button).toHaveAttribute('aria-pressed', 'false');
		await expect(hidden(input)).toBe(true);

		await userEvent.click(button);
		const form = document.createElement('form');
		const field = input.closest('.entry')!;
		field.replaceWith(form);
		form.append(field);
		form.addEventListener('submit', (event) => event.preventDefault());
		form.requestSubmit();
		await expect(button).toHaveAttribute('title', 'Show what is typed');
		await expect(hidden(input)).toBe(true);
		await expect(button).toHaveAttribute('aria-pressed', 'false');
		form.replaceWith(field);
	}
</script>

<Story
	name="Text"
	args={{ label: 'Slug', name: 'slug', required: true, value: 'platform' }}
	play={async ({ canvas }) => {
		const input = canvas.getByLabelText('Slug');
		await expect(input).toHaveValue('platform');
		await expect(input).toBeRequired();
		await userEvent.clear(input);
		await userEvent.type(input, 'billing');
		await expect(input).toHaveValue('billing');
	}}
/>

<Story
	name="Password"
	args={{
		label: 'Password (at least 12 characters)',
		name: 'password',
		secret: 'password',
		minlength: 12
	}}
	play={async ({ canvas }) => {
		const input = canvas.getByLabelText('Password (at least 12 characters)');
		await expect(input).toHaveAttribute('type', 'password');
		await expect(input).toHaveAttribute('minlength', '12');
		await expect(input).toHaveAttribute('autocomplete', 'new-password');
		await showAndHide(canvas, input as HTMLInputElement);
	}}
/>

<Story
	name="Passphrase"
	args={{ label: 'Passphrase', name: 'passphrase', secret: 'passphrase' }}
	play={async ({ canvas }) => {
		const input = canvas.getByLabelText('Passphrase');
		// No password field: a browser would offer to save it as the password of the account.
		await expect(input).toHaveAttribute('type', 'text');
		await expect(input).toHaveAttribute('autocomplete', 'off');
		await showAndHide(canvas, input as HTMLInputElement);
	}}
/>

<Story
	name="Password refused"
	args={{
		label: 'Password',
		name: 'password',
		secret: 'password',
		error: 'The password needs at least 12 characters.'
	}}
	play={async ({ canvas }) => {
		await expect(canvas.getByLabelText('Password')).toHaveAccessibleDescription(
			'The password needs at least 12 characters.'
		);
	}}
/>

<Story
	name="Read-only"
	args={{ label: 'Username', name: 'username', readonly: true, value: 'admin' }}
	play={async ({ canvas }) => {
		const input = canvas.getByLabelText('Username');
		await userEvent.type(input, 'x');
		await expect(input).toHaveValue('admin');
	}}
/>

<Story
	name="Machine string"
	args={{ label: 'Branch', name: 'branch', value: 'main', mono: true }}
	play={async ({ canvas }) => {
		const input = canvas.getByLabelText('Branch');
		await expect(input).toHaveValue('main');
		await expect(getComputedStyle(input).fontFamily).toContain('IBM Plex Mono');
	}}
/>
