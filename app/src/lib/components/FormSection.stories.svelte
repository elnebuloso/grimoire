<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent } from 'storybook/test';
	import FormSection from './FormSection.svelte';
	import TextField from './TextField.svelte';

	const { Story } = defineMeta({ title: 'FormSection', component: FormSection });
</script>

<Story
	name="Closed, naming its value, then opened"
	play={async ({ canvas }) => {
		await expect(canvas.getByText('docs/handbook')).toBeVisible();
		await expect(canvas.getByLabelText('Path')).not.toBeVisible();
		await userEvent.click(canvas.getByText('Repository'));
		await expect(canvas.getByLabelText('Path')).toBeVisible();
		await expect(canvas.queryByText('docs/handbook')).toBeNull();
	}}
>
	{#snippet template()}
		<FormSection title="Repository" value="docs/handbook">
			<TextField label="Path" name="path" value="docs/handbook" />
		</FormSection>
	{/snippet}
</Story>

<Story
	name="Open, with a lead"
	play={async ({ canvas }) => {
		await expect(canvas.getByText('A read-only token of the Git host.')).toBeVisible();
	}}
>
	{#snippet template()}
		<FormSection title="Access" lead="A read-only token of the Git host." open>
			<TextField label="Username" name="username" />
		</FormSection>
	{/snippet}
</Story>
