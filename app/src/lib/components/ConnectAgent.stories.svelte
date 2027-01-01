<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import ConnectAgent from './ConnectAgent.svelte';

	const { Story } = defineMeta({ title: 'ConnectAgent', component: ConnectAgent });
</script>

<Story
	name="With a key"
	args={{ origin: 'https://docs.example.com', mcpName: 'acme-docs', apiKey: 'grimoire_secret' }}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvasElement.querySelector('pre')!.textContent).toBe(
			'claude mcp add --transport http --scope user acme-docs https://docs.example.com/mcp --header "Authorization: Bearer grimoire_secret"'
		);
		await expect(canvas.getByText('claude mcp remove --scope user acme-docs')).toBeVisible();
		await expect(canvas.getByText('https://docs.example.com/mcp')).toBeVisible();
		// The key stands in the command alone.
		await expect(canvas.getByText('Authorization: Bearer <YOUR_API_KEY>')).toBeVisible();
		await expect(canvas.getByRole('link')).toHaveAttribute('target', '_blank');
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
