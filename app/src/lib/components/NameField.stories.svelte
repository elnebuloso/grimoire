<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent } from 'storybook/test';
	import NameField from './NameField.svelte';

	const { Story } = defineMeta({ title: 'NameField', component: NameField });
</script>

<Story
	name="Typing a name"
	args={{ label: 'Name', name: 'name' }}
	play={async ({ canvas }) => {
		const input = canvas.getByLabelText('Name');
		await expect(input).toBeRequired();
		await expect(input).toHaveAttribute('maxlength', '80');
		await expect(canvas.getByRole('status')).toHaveTextContent('Slug: –');
		await userEvent.type(input, 'Prüfung & Abnahme');
		await expect(canvas.getByRole('status')).toHaveTextContent('Slug: pruefung-abnahme');
	}}
/>

<Story
	name="With a name"
	args={{ label: 'Name', name: 'name', value: 'Auth Service' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByLabelText('Name')).toHaveValue('Auth Service');
		await expect(canvas.getByRole('status')).toHaveTextContent('Slug: auth-service');
	}}
/>

<Story
	name="Refused, with its hint still read"
	args={{ label: 'Name', name: 'name', error: 'Enter a name.', 'aria-describedby': 'name-hint' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByLabelText('Name')).toHaveAccessibleDescription(
			'Enter a name. At most 80 characters.'
		);
	}}
>
	{#snippet template(args)}
		<NameField {...args} />
		<p id="name-hint">At most 80 characters.</p>
	{/snippet}
</Story>

<Story
	name="Without letters or digits"
	args={{ label: 'Name', name: 'name', value: '!!!' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('status')).toHaveTextContent('Slug: –');
	}}
/>
