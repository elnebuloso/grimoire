<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import type { RootContent } from 'mdast';
	import Markdown from './Markdown.svelte';

	const { Story } = defineMeta({ title: 'Markdown', component: Markdown });

	const text = (value: string) => ({ type: 'text' as const, value });
	const paragraph = (...children: object[]) => ({ type: 'paragraph', children });

	const nodes = [
		{ type: 'heading', depth: 3, children: [text('Before you start')] },
		paragraph(
			text('Read '),
			{ type: 'link', url: 'https://docs.example.com/', children: [text('the site')] },
			text(' and '),
			{ type: 'link', url: 'platform-docs/index', children: [text('the overview')] },
			text(', not '),
			{ type: 'link', url: 'javascript:alert(1)', children: [text('this')] },
			text('.')
		),
		{
			type: 'list',
			ordered: true,
			start: 1,
			children: [
				{ type: 'listItem', children: [paragraph(text('Stop the service'))] },
				{ type: 'listItem', children: [paragraph(text('Roll back'))] }
			]
		},
		{ type: 'code', lang: 'sh', value: 'deployctl rollback\n  --to previous' },
		{ type: 'html', value: '<img src=x onerror=alert(1)>' },
		{
			type: 'table',
			children: ['Name', 'auth'].map((name) => ({
				type: 'tableRow',
				children: [{ type: 'tableCell', children: [text(name)] }]
			}))
		}
	] as RootContent[];
</script>

<Story
	name="What a snippet may hold"
	args={{ nodes }}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
		await expect(canvasElement.querySelector('pre')).toHaveTextContent('deployctl rollback');
		await expect(canvas.getByRole('columnheader', { name: 'Name' })).toBeVisible();
		// Only the web address is a link, and HTML stays text.
		await expect(canvas.getAllByRole('link')).toHaveLength(1);
		await expect(canvas.getByRole('link', { name: 'the site' })).toBeVisible();
		await expect(canvasElement.querySelector('img')).toBeNull();
		await expect(canvas.getByText(/onerror/)).toBeVisible();
	}}
/>
