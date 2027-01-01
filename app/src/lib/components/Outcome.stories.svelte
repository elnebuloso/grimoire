<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import Outcome from './Outcome.svelte';

	const { Story } = defineMeta({ title: 'Outcome', component: Outcome });
</script>

<Story
	name="Done"
	play={async ({ canvas }) => {
		const outcome = canvas.getByRole('status');
		await expect(outcome).toHaveTextContent('You are logged out.');
		await expect(outcome).toHaveAttribute('autofocus');
		await expect(outcome).toHaveAttribute('tabindex', '-1');
	}}
>
	{#snippet template()}<Outcome>You are logged out.</Outcome>{/snippet}
</Story>

<Story
	name="Refused"
	play={async ({ canvas }) => {
		const outcome = canvas.getByRole('alert');
		// Not told by its colour alone.
		await expect(getComputedStyle(outcome, '::before').content).toContain('!');
	}}
>
	{#snippet template()}<Outcome alert>This link is invalid, used or expired.</Outcome>{/snippet}
</Story>
