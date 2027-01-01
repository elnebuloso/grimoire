<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, waitFor } from 'storybook/test';
	import ShownOnce from './ShownOnce.svelte';

	const { Story } = defineMeta({ title: 'ShownOnce', component: ShownOnce });
</script>

<Story
	name="Invitation link"
	args={{
		value: 'https://grimoire.example.com/invite/Jb3q9V6mXo2kR8tW1yZp4sLc7nHd0fGa5eUi',
		copyLabel: 'Copy link'
	}}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvasElement.querySelector('output')).toHaveTextContent(
			'https://grimoire.example.com/invite/Jb3q9V6mXo2kR8tW1yZp4sLc7nHd0fGa5eUi'
		);
		await expect(canvas.getByRole('button', { name: 'Copy link' })).toBeVisible();
	}}
/>

<Story
	name="As the main action"
	args={{ value: 'grimoire_secret', copyLabel: 'Copy key', main: true, describedBy: 'once' }}
	play={async ({ canvas }) => {
		const button = canvas.getByRole('button', { name: 'Copy key' });
		await waitFor(() => expect(button).toHaveFocus());
		await expect(button).toHaveAccessibleDescription('It is not shown again.');
	}}
>
	{#snippet template(args)}
		<p id="once">It is not shown again.</p>
		<ShownOnce {...args} />
	{/snippet}
</Story>

<Story
	name="Without a clipboard"
	args={{ value: 'grimoire_secret', copyLabel: 'Copy key', main: true }}
	beforeEach={() => {
		Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
		// The browser's own is on the prototype.
		return () => Reflect.deleteProperty(navigator, 'clipboard');
	}}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvas.queryByRole('button')).toBeNull();
		await expect(canvasElement.querySelector('output')).toHaveFocus();
	}}
/>
