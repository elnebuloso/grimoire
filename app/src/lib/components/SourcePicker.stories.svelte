<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, within } from 'storybook/test';
	import SourcePicker from './SourcePicker.svelte';

	const { Story } = defineMeta({ title: 'SourcePicker', component: SourcePicker });

	const few = [
		{ slug: 'auth-service', name: 'Auth Service' },
		{ slug: 'billing-docs', name: 'Billing' },
		{ slug: 'platform-docs', name: 'Platform' }
	];
	const many = Array.from({ length: 500 }, (_, index) => {
		const number = String(index + 1).padStart(3, '0');
		return { slug: `team-${number}-docs`, name: `Team ${number}` };
	});

	/** The slugs the form would send. */
	const sent = (canvasElement: HTMLElement) =>
		[...canvasElement.querySelectorAll<HTMLInputElement>('input[type="hidden"]')].map(
			(input) => input.value
		);
</script>

<Story
	name="Nothing chosen"
	args={{ sources: few, label: 'Only these sources' }}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvas.queryByRole('list', { name: /Chosen sources/ })).toBeNull();
		const matches = within(canvas.getByRole('list', { name: 'Matching sources' }));
		await expect(matches.getAllByRole('checkbox')).toHaveLength(3);

		await userEvent.click(matches.getByRole('checkbox', { name: /Billing/ }));
		await expect(sent(canvasElement)).toEqual(['billing-docs']);
		// Its box says it already.
		await expect(canvas.queryByRole('list', { name: /Chosen sources/ })).toBeNull();
	}}
/>

<Story
	name="Chosen"
	args={{
		sources: [...few, ...many.slice(0, 6)],
		selected: ['platform-docs', 'auth-service'],
		label: 'Only these sources'
	}}
	play={async ({ canvas, canvasElement }) => {
		await expect(sent(canvasElement)).toEqual(['platform-docs', 'auth-service']);
		await expect(canvas.getByRole('checkbox', { name: /Platform/ })).toBeChecked();

		await userEvent.click(canvas.getByRole('button', { name: 'Remove Platform' }));
		await expect(sent(canvasElement)).toEqual(['auth-service']);
		await expect(canvas.getByRole('checkbox', { name: /Platform/ })).not.toBeChecked();

		// The focus stays in the picker: on the next one, and on the search after the last.
		await expect(canvas.getByRole('button', { name: 'Remove Auth Service' })).toHaveFocus();
		await userEvent.keyboard('{Enter}');
		await expect(canvas.getByRole('searchbox')).toHaveFocus();
	}}
/>

<Story
	name="A chosen source deleted meanwhile"
	args={{ sources: few, selected: ['payroll', 'auth-service'], label: 'Only these sources' }}
	play={async ({ canvas, canvasElement }) => {
		// No box is left to untick it.
		await userEvent.click(canvas.getByRole('button', { name: 'Remove payroll' }));
		await expect(sent(canvasElement)).toEqual(['auth-service']);
		await expect(canvas.queryByRole('list', { name: /Chosen sources/ })).toBeNull();
		await expect(canvas.getByRole('searchbox')).toHaveFocus();
	}}
/>

<Story
	name="Hundreds of sources"
	args={{ sources: many, label: 'Only these sources' }}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvas.getAllByRole('checkbox')).toHaveLength(8);
		await expect(canvas.getByRole('status')).toHaveTextContent('8 of 500 shown');

		// Three given sources, found by search without scrolling.
		const search = canvas.getByRole('searchbox', { name: 'Filter sources by name or slug' });
		const top = search.getBoundingClientRect().top;
		const results = canvas.getByRole('status').parentElement!;
		const height = results.offsetHeight;
		for (const number of ['042', '137', '404']) {
			await userEvent.clear(search);
			await userEvent.type(search, `team-${number}{Enter}`);
			await userEvent.click(canvas.getByRole('checkbox', { name: new RegExp(`Team ${number}`) }));
			await expect(results.offsetHeight).toBe(height);
		}
		await expect(search.getBoundingClientRect().top).toBe(top);
		await expect(canvas.getByRole('list', { name: 'Chosen sources (3)' })).toBeVisible();
		await expect(sent(canvasElement)).toEqual(['team-042-docs', 'team-137-docs', 'team-404-docs']);
	}}
/>

<Story
	name="Without pages yet"
	args={{
		sources: [...few.map((source) => ({ ...source, empty: source.name === 'Billing' })), ...many],
		selected: ['auth-service'],
		label: 'Only these sources'
	}}
	play={async ({ canvas, canvasElement }) => {
		const box = canvas.getByRole('checkbox', { name: 'Billing billing-docs no pages yet' });
		const heights = canvas.getAllByRole('checkbox').map((each) => each.parentElement!.offsetHeight);
		await expect(new Set(heights).size).toBe(1);
		await userEvent.click(box);
		await expect(sent(canvasElement)).toEqual(['auth-service', 'billing-docs']);
		const chosen = within(canvas.getByRole('list', { name: /Chosen sources/ }));
		await expect(chosen.getAllByText('no pages yet')).toHaveLength(1);
	}}
/>

<Story
	name="No match"
	args={{ sources: few, label: 'Only these sources' }}
	play={async ({ canvas }) => {
		// The same element before and after, or the message would not be announced.
		const status = canvas.getByRole('status');
		await expect(status.textContent).toBe('');
		await userEvent.type(canvas.getByRole('searchbox'), 'payroll');
		await expect(status).toHaveTextContent('No source matches the filter.');
		await expect(status).toBeVisible();
		await expect(canvas.queryByRole('checkbox')).toBeNull();
	}}
/>

<Story
	name="Refused"
	args={{
		sources: few,
		label: 'Only these sources',
		'aria-invalid': true
	}}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('searchbox')).toHaveAttribute('aria-invalid', 'true');
	}}
/>
