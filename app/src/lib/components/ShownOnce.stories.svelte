<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, waitFor } from 'storybook/test';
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
		// Whether the browser allows it or not, the line that says so moves nothing.
		const block = button.parentElement!;
		const height = block.offsetHeight;
		await userEvent.click(button);
		await waitFor(() => expect(block.querySelector('[role="status"]')).not.toBeEmptyDOMElement());
		await expect(block.offsetHeight).toBe(height);
	}}
>
	{#snippet template(args)}
		<!-- As wide as in a dialog. -->
		<div style:width="460px">
			<p id="once">It is not shown again.</p>
			<ShownOnce {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Beside another button, not the main action"
	args={{ value: 'grimoire_secret', copyLabel: 'Copy link', focused: true }}
	play={async ({ canvas }) => {
		const copy = canvas.getByRole('button', { name: 'Copy link' });
		const done = canvas.getByRole('button', { name: 'Done' });
		await waitFor(() => expect(copy).toHaveFocus());
		await expect(copy).not.toHaveClass('primary');
		const place = () => [copy, done].map((button) => button.getBoundingClientRect().top);
		const [top] = place();
		await expect(place()).toEqual([top, top]);
		await userEvent.click(copy);
		await waitFor(() =>
			expect(copy.parentElement!.querySelector('[role="status"]')).not.toBeEmptyDOMElement()
		);
		await expect(place()).toEqual([top, top]);
	}}
>
	{#snippet template(args)}
		<ShownOnce {...args}><button type="button">Done</button></ShownOnce>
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
