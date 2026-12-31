<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent } from 'storybook/test';
	import type { QueryFormHit } from '#lib/server/query-form.js';
	import QueryAnswer from './QueryAnswer.svelte';

	const { Story } = defineMeta({
		title: 'QueryAnswer',
		component: QueryAnswer,
		args: { question: 'invoice', showAllHref: '/' }
	});

	const text = (value: string): QueryFormHit['content'] => [
		{ type: 'paragraph', children: [{ type: 'text', value }] }
	];
	const cancel: QueryFormHit = {
		titlePath: ['Invoices', 'Cancel an invoice'],
		source: 'Billing docs',
		content: [
			...text('An invoice is never changed.'),
			{ type: 'code', value: 'billing cancel <no>' }
		],
		href: 'https://docs.example.com/billing/invoices/#cancel',
		onSite: true
	};
	const raw = '### billing-docs › Invoices\nSource: billing-docs/invoices#cancel';
</script>

<Story
	name="Answered"
	args={{
		answer: {
			hits: [
				cancel,
				{
					titlePath: ['Refunds'],
					source: 'Shop docs',
					content: text('Refunds take three days.'),
					href: 'https://github.com/acme/shop/blob/main/refunds.md',
					onSite: false
				}
			],
			skipped: 2,
			unknown: ['kubernetes'],
			raw
		}
	}}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('heading', { name: 'Answer: 2 hits' })).toHaveFocus();
		await expect(
			canvas.getByRole('heading', { name: 'Invoices › Cancel an invoice' })
		).toBeVisible();
		await expect(canvas.getByText('Billing docs')).toBeVisible();
		await expect(canvas.getByText('billing cancel <no>')).toBeVisible();
		await expect(canvas.getByRole('link', { name: 'Read in the documentation' })).toHaveAttribute(
			'href',
			'https://docs.example.com/billing/invoices/#cancel'
		);
		await expect(
			canvas.getByRole('link', { name: 'Open the file in the repository' })
		).toHaveAttribute('href', 'https://github.com/acme/shop/blob/main/refunds.md');
		await expect(
			canvas.getByRole('link', { name: 'Open the file in the repository' })
		).toHaveAccessibleDescription('Refunds');
		await expect(canvas.getByText(/Not in any source:/)).toHaveTextContent('kubernetes');
		await expect(canvas.getByText('2 more hits did not fit into the answer.')).toBeVisible();

		await expect(canvas.getByText(/^### billing-docs/)).not.toBeVisible();
		await userEvent.click(canvas.getByText('Raw answer, as an agent gets it'));
		await expect(canvas.getByText(/^### billing-docs/)).toBeVisible();
	}}
/>

<Story
	name="Parts of a split section"
	args={{
		answer: {
			hits: [1, 2].map((part) => ({
				...cancel,
				titlePath: ['Invoices', `Cancel an invoice (${part}/2)`]
			})),
			skipped: 0,
			unknown: [],
			raw
		}
	}}
	play={async ({ canvas }) => {
		await expect(canvas.getAllByRole('article')).toHaveLength(2);
	}}
/>

<Story
	name="Nothing found by a visitor"
	args={{
		question: 'kubernetes ',
		answer: { hits: [], skipped: 0, unknown: [], raw: '' },
		publicOnly: { loginHref: '/login?next=%2F%3Fq%3Dkubernetes' }
	}}
	play={async ({ canvas }) => {
		await expect(canvas.getByText(/Only public sources were searched/)).toBeVisible();
		await expect(canvas.getByRole('link', { name: 'Log in and search all' })).toHaveAttribute(
			'href',
			'/login?next=%2F%3Fq%3Dkubernetes'
		);
		await expect(canvas.getByRole('heading', { name: 'Nothing found' })).toHaveFocus();
		await expect(canvas.getByText(/No section matches "kubernetes"/)).toBeVisible();
		await expect(canvas.queryByText('Raw answer, as an agent gets it')).toBeNull();
	}}
/>

<Story
	name="A word wider than the page"
	args={{
		question: 'w'.repeat(300),
		answer: { hits: [], skipped: 0, unknown: ['w'.repeat(300)], raw: '' }
	}}
	play={async ({ canvas }) => {
		await expect(canvas.getByText(/Not in any source:/)).toBeVisible();
		const { scrollWidth, clientWidth } = document.documentElement;
		await expect(scrollWidth).toBe(clientWidth);
	}}
/>

<Story
	name="Every hit too long"
	args={{ answer: { hits: [], skipped: 3, unknown: [], raw } }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('heading', { name: 'Answer' })).toHaveFocus();
		await expect(
			canvas.getByText('3 hits found, but each is longer than an answer may be.')
		).toBeVisible();
	}}
/>
