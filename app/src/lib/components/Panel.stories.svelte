<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, waitFor } from 'storybook/test';
	import ActionMenu from './ActionMenu.svelte';
	import Panel from './Panel.svelte';

	const { Story } = defineMeta({ title: 'Panel', component: Panel });

	const args = { title: 'Billing docs', closeHref: '/manage/sources?page=2' };

	/** Where the panel navigates to, in order. */
	function recordNavigation(): string[] {
		const urls: string[] = [];
		window.addEventListener('storybook:goto', (event) => {
			urls.push(String((event as CustomEvent<unknown[]>).detail[0]));
		});
		return urls;
	}
</script>

{#snippet facts()}<code>billing-docs</code>{/snippet}
{#snippet longFacts()}<div style="display: flex; white-space: nowrap">
		<code style="min-width: 0; overflow: hidden">{'long-slug-'.repeat(12)}</code>
	</div>{/snippet}
{#snippet menu()}<ActionMenu label="Actions for Billing docs"><button>Delete</button></ActionMenu
	>{/snippet}
{#snippet outcome()}<p>Sync started.</p>{/snippet}
{#snippet footer()}<button class="primary">Save</button>{/snippet}

<Story
	name="Plain"
	play={async ({ canvas }) => {
		const urls = recordNavigation();
		await expect(canvas.getByRole('region', { name: 'Billing docs' })).toBeVisible();
		await expect(canvas.getByRole('heading', { name: 'Billing docs' })).toHaveFocus();
		await expect(canvas.getByRole('link', { name: 'Pages' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		// An outcome that appears leaves the tabs where they are.
		await expect(canvas.getByText('Sync started.').getBoundingClientRect().top).toBeGreaterThan(
			canvas.getByRole('navigation').getBoundingClientRect().bottom
		);
		await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
		await expect(urls).toEqual(['/manage/sources?page=2']);
		await userEvent.keyboard('{Escape}');
		await expect(urls).toHaveLength(2);
	}}
>
	{#snippet template()}
		<Panel
			{...args}
			{facts}
			{outcome}
			{menu}
			tabsLabel="Source"
			tabs={[
				{ href: '/manage/sources/1', label: 'Status', current: false },
				{ href: '/manage/sources/1/pages', label: 'Pages', current: true }
			]}><p>Three pages.</p></Panel
		>
	{/snippet}
</Story>

<Story
	name="Facts too long for one line"
	play={async ({ canvas }) => {
		const panel = canvas.getByRole('region', { name: 'Billing docs' });
		const close = canvas.getByRole('button', { name: 'Close' });
		await expect(close.getBoundingClientRect().right).toBeLessThanOrEqual(
			panel.getBoundingClientRect().right
		);
	}}
>
	{#snippet template()}
		<Panel {...args} facts={longFacts}><p>Three pages.</p></Panel>
	{/snippet}
</Story>

<Story
	name="Scrolling, the main action in view"
	play={async ({ canvas }) => {
		const body = canvas.getByRole('group', { name: 'Billing docs' });
		await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
		const save = canvas.getByRole('button', { name: 'Save' });
		await waitFor(() =>
			expect(save.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight)
		);
	}}
>
	{#snippet template()}
		<Panel {...args} {footer}>
			{#each { length: 80 }, index (index)}<p>Line {index + 1}</p>{/each}
		</Panel>
	{/snippet}
</Story>

<Story
	name="Unsaved changes are asked about"
	play={async ({ canvas }) => {
		const urls = recordNavigation();
		await userEvent.keyboard('{Escape}');
		const dialog = canvas.getByRole('dialog', { name: 'Discard the changes?' });
		await expect(dialog).toBeVisible();
		await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
		await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
		await expect(urls).toEqual([]);

		await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Discard changes' }));
		await expect(urls).toEqual(['/manage/sources?page=2']);
	}}
>
	{#snippet template()}
		<Panel {...args} {footer} unsaved={() => true}><p>Three pages.</p></Panel>
	{/snippet}
</Story>

<Story
	name="Slides in, but not with reduced motion"
	play={async ({ canvas }) => {
		const panel = canvas.getByRole('region', { name: 'Billing docs' });
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		await expect(getComputedStyle(panel).animationDuration).toBe(reduced ? '0s' : '0.22s');
	}}
>
	{#snippet template()}<Panel {...args}><p>Three pages.</p></Panel>{/snippet}
</Story>
