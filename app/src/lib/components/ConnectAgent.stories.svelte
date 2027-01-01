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
		await expect(canvas.getByText('Authorization: Bearer <key>')).toBeVisible();
		await expect(canvas.getByRole('link')).toHaveAttribute('target', '_blank');
	}}
/>
