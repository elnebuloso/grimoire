<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import FieldError from './FieldError.svelte';

	const { Story } = defineMeta({ title: 'FieldError', component: FieldError });
</script>

<Story
	name="With a message"
	args={{ id: 'branch-error', message: 'Enter the branch.' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('alert')).toHaveTextContent('Enter the branch.');
	}}
/>

<Story
	name="Without a message"
	args={{ id: 'branch-error' }}
	play={async ({ canvas }) => {
		await expect(canvas.queryByRole('alert')).toBeNull();
	}}
/>
