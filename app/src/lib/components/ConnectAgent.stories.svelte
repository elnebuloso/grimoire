<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, fn, userEvent, waitFor } from 'storybook/test';
	import ConnectAgent from './ConnectAgent.svelte';

	const { Story } = defineMeta({ title: 'ConnectAgent', component: ConnectAgent });
</script>

<Story
	name="With a key"
	args={{
		origin: 'https://docs.example.com',
		mcpName: 'acme-docs',
		apiKey: 'grimoire_secret',
		oncopied: fn()
	}}
	beforeEach={() => {
		const writeText = fn(async () => {});
		Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
		// The browser's own is on the prototype.
		return () => Reflect.deleteProperty(navigator, 'clipboard');
	}}
	play={async ({ args, canvas, canvasElement }) => {
		const copy = async (button: string, value: string) => {
			await userEvent.click(canvas.getByRole('button', { name: button }));
			await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith(value));
		};
		const pre = canvasElement.querySelector('pre')!;
		const command =
			'claude mcp add --transport http --scope user acme-docs https://docs.example.com/mcp --header "Authorization: Bearer grimoire_secret"';
		await expect(pre.textContent).toBe(command);

		const again = canvas.getByText(/^Already connected/);
		await expect(
			again.compareDocumentPosition(pre) & Node.DOCUMENT_POSITION_FOLLOWING
		).toBeTruthy();
		await userEvent.click(again);
		await copy('Copy remove command', 'claude mcp remove --scope user acme-docs');
		await userEvent.click(canvas.getByText(/^Other clients/));
		await expect(canvas.getByRole('link')).toHaveAttribute('target', '_blank');
		await copy('Copy address', 'https://docs.example.com/mcp');
		// Neither holds the key.
		await expect(args.oncopied).not.toHaveBeenCalled();
		await copy('Copy header', 'Authorization: Bearer grimoire_secret');
		await expect(args.oncopied).toHaveBeenCalledTimes(1);
		await copy('Copy command', command);
		await expect(args.oncopied).toHaveBeenCalledTimes(2);
	}}
/>

<Story
	name="Without a key"
	args={{ origin: 'https://docs.example.com', mcpName: 'acme-docs' }}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvasElement.querySelector('pre')!.textContent).toContain(
			'"Authorization: Bearer <YOUR_API_KEY>"'
		);
		// The command does not work as it stands, and the text says so.
		await expect(canvas.getByText(/in place of <YOUR_API_KEY>/)).toBeVisible();
	}}
/>
