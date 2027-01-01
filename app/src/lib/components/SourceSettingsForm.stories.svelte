<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, userEvent, waitFor, within } from 'storybook/test';
	import type { ComponentProps } from 'svelte';
	import { NEW_SOURCE_FIELDS } from '#lib/source-fields.js';
	import SourceSettingsFooter from './SourceSettingsFooter.svelte';
	import SourceSettingsForm from './SourceSettingsForm.svelte';

	const values = {
		...NEW_SOURCE_FIELDS,
		name: 'Billing docs',
		gitUrl: 'https://gitlab.acme.example/billing/docs.git',
		path: 'docs',
		removeToken: false,
		encryptedToken: ''
	};
	const saved = {
		name: 'Billing docs',
		visibility: 'internal',
		hasToken: true,
		schedule: null,
		path: 'docs'
	};

	const { Story } = defineMeta({
		title: 'SourceSettingsForm',
		component: SourceSettingsForm,
		args: {
			id: 'source',
			values,
			source: saved,
			globalSchedule: '*/15 * * * *',
			timeZone: 'Europe/Berlin',
			instanceTitle: 'Acme Docs'
		}
	});

	/** The submitters of the posts the form sends, in order: Storybook's `enhance` reports them. */
	function recordPosts(): string[] {
		const posts: string[] = [];
		window.addEventListener('storybook:enhance', (event) => {
			const submit = (event as CustomEvent<[SubmitEvent]>).detail[0];
			posts.push(submit.submitter?.getAttribute('formaction') ?? 'save');
		});
		return posts;
	}
</script>

<script lang="ts">
	const overlapping = {
		error: 'This source overlaps with "Billing API". Confirm to save it anyway.',
		field: 'confirmOverlap',
		overlapFixes: [{ source: 'Billing API', exclusions: ['docs/**'] }]
	};
	const taken = { error: 'This name is taken.', field: 'name' };
	let answer = $state.raw<{
		refusal: ComponentProps<typeof SourceSettingsForm>['refusal'];
		path?: string;
	}>({ refusal: overlapping });
</script>

{#snippet withButtons(args: ComponentProps<typeof SourceSettingsForm>)}
	<SourceSettingsForm {...args} />
	<SourceSettingsFooter
		form={args.id}
		step={args.source ? undefined : (args.step ?? 1)}
		refusal={args.refusal}
		cancelHref="/manage/sources"
	/>
{/snippet}

<Story
	name="Tests the connection, then saves"
	play={async ({ canvas, canvasElement }) => {
		const posts = recordPosts();
		// In the page before the answer, or that would not be announced.
		await expect(canvasElement.querySelector('details [role="status"]')).toBeEmptyDOMElement();
		await expect(canvas.getByText('with a token')).toBeVisible();
		await userEvent.click(canvas.getByText('Access'));
		await expect(canvas.getByRole('link', { name: /new tab/ })).toHaveAttribute('target', '_blank');
		await expect(
			canvas.getByLabelText('Access token (stored; leave empty to keep it)')
		).toHaveValue('');
		await userEvent.click(canvas.getByRole('button', { name: 'Test connection' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
		await waitFor(() => expect(posts).toEqual(['?/test', 'save']));
		await expect(canvas.queryByRole('dialog')).toBeNull();
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="Enter in a field saves with the visible button"
	play={async ({ canvas }) => {
		const submitters: (HTMLElement | null)[] = [];
		window.addEventListener('storybook:enhance', (event) => {
			submitters.push((event as CustomEvent<[SubmitEvent]>).detail[0].submitter);
		});
		await userEvent.click(canvas.getByText('Name and description'));
		await userEvent.type(canvas.getByRole('textbox', { name: 'Name' }), '{Enter}');
		await waitFor(() => expect(submitters).toEqual([canvas.getByRole('button', { name: 'Save' })]));
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="The connection works"
	args={{ access: { message: 'Connection works. 42 pages found.' } }}
	play={async ({ canvas }) => {
		await userEvent.click(canvas.getByText('Access'));
		await expect(canvas.getByText('Connection works. 42 pages found.')).toBeVisible();
		await expect(
			canvas.getAllByRole('status').filter((status) => status.textContent?.includes('42 pages'))
		).toHaveLength(1);
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="Asks before making a source public"
	play={async ({ canvasElement, canvas }) => {
		const posts = recordPosts();
		const page = within(canvasElement.ownerDocument.body);
		await userEvent.click(canvas.getByText('Schedule and visibility'));
		await userEvent.click(canvas.getByRole('radio', { name: /public/i }));

		// Closed again, the section names what is entered now.
		await userEvent.click(canvas.getByText('Schedule and visibility'));
		await expect(canvas.getByText('public', { exact: true })).toBeVisible();
		await userEvent.click(canvas.getByText('Access'));

		// A connection test of the public source asks nothing.
		await userEvent.click(canvas.getByRole('button', { name: 'Test connection' }));
		await waitFor(() => expect(posts).toEqual(['?/test']));

		await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
		const dialog = await page.findByRole('dialog');
		await expect(posts).toEqual(['?/test']);
		await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
		await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
		await expect(posts).toEqual(['?/test']);

		await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
		await userEvent.click(
			within(await page.findByRole('dialog')).getByRole('button', { name: 'Save as public' })
		);
		await waitFor(() => expect(posts).toEqual(['?/test', 'save']));
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="Asks before making a new source public, once the overlap is confirmed"
	args={{
		source: undefined,
		step: 2,
		found: { pages: 42, wholeRepository: false, name: 'Billing docs' },
		refusal: {
			error: 'This source overlaps with "Billing API". Confirm to save it anyway.',
			field: 'confirmOverlap',
			overlapFixes: [{ exclusions: ['docs/api/**'] }]
		}
	}}
	play={async ({ canvasElement, canvas }) => {
		const posts = recordPosts();
		const page = within(canvasElement.ownerDocument.body);
		const name = canvas.getByLabelText('Name');
		await userEvent.clear(name);
		await userEvent.type(name, 'Invoices');
		await userEvent.click(canvas.getByRole('radio', { name: /public/i }));

		// The server refuses this one, so nothing is asked yet.
		await userEvent.click(canvas.getByRole('button', { name: 'Create source' }));
		await waitFor(() => expect(posts).toEqual(['save']));
		await expect(page.queryByRole('dialog')).toBeNull();

		await userEvent.click(canvas.getByRole('checkbox', { name: /indexed twice/ }));
		await userEvent.click(canvas.getByRole('button', { name: 'Create source' }));
		await expect(await page.findByRole('dialog')).toHaveAccessibleName(/Invoices/);
		await expect(posts).toEqual(['save']);
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="Refused on a field, with the overlap to confirm"
	args={{
		refusal: {
			error: 'This source overlaps with "Billing API". Confirm to save it anyway.',
			field: 'confirmOverlap',
			overlapFixes: [
				{ exclusions: ['docs/api/**', 'docs/drafts/**'] },
				{ source: 'Billing API', exclusions: ['docs/**'] }
			]
		}
	}}
	play={async ({ canvas }) => {
		const warning = canvas.getByRole('alert');
		await expect(warning).toHaveTextContent('overlaps with "Billing API"');
		await expect(warning).toHaveTextContent(
			/exclusions of this source.*docs\/api\/\*\*\s+docs\/drafts\/\*\*.*exclusions of "Billing API".*docs\/\*\*/
		);
		await expect(within(warning).getAllByRole('button', { name: 'Copy exclusions' })).toHaveLength(
			2
		);
		await expect(canvas.getByRole('checkbox', { name: /indexed twice/ })).toBeVisible();
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="Refused, as no page would be left"
	args={{
		values: { ...values, exclusions: '**' },
		refusal: { error: 'No page is left.', field: 'confirmEmpty' }
	}}
	play={async ({ canvas }) => {
		const box = canvas.getByRole('checkbox', { name: /no page is left/ });
		await expect(box).toBeVisible();
		await expect(box).toHaveAccessibleDescription(/the exclusions leave none/);
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="Checks a new source again with the exclusions that end the overlap"
	args={{
		source: undefined,
		step: 2,
		found: { pages: 42, wholeRepository: false, name: 'Billing docs' },
		values: { ...values, exclusions: 'docs/drafts/**' },
		refusal: {
			error: 'This source overlaps with "Billing API". Confirm to save it anyway.',
			field: 'confirmOverlap',
			overlapFixes: [{ exclusions: ['docs/api/**', 'docs/drafts/**'] }]
		}
	}}
	play={async ({ canvas, canvasElement }) => {
		const posts = recordPosts();
		// Asked when it is saved, not by the check.
		await userEvent.click(canvas.getByRole('radio', { name: /public/i }));
		const add = canvas.getByRole<HTMLButtonElement>('button', { name: 'Add these exclusions' });
		await userEvent.click(add);
		await waitFor(() => expect(posts).toEqual(['?/check']));
		const form = canvasElement.querySelector('form')!;
		await expect(new FormData(form, add).get('addExclusions')).toBe('docs/api/**\ndocs/drafts/**');
		// Until the answer has the new count, the overlap stays to be confirmed.
		await expect(new FormData(form).get('exclusions')).toBe('docs/drafts/**');
		await expect(canvas.getByRole('checkbox', { name: /indexed twice/ })).toBeVisible();
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="Takes the exclusions over, another source still overlaps"
	args={{
		refusal: {
			error: 'This source overlaps with "Billing API". Confirm to save it anyway.',
			field: 'confirmOverlap',
			overlapFixes: [
				{ exclusions: ['docs/api/**'] },
				{ source: 'Billing API', exclusions: ['docs/**'] }
			]
		}
	}}
	play={async ({ canvas }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Add these exclusions' }));
		await expect(canvas.getByLabelText(/^Exclusions/)).toHaveValue('docs/api/**');
		await expect(canvas.getByText('Added to the exclusions of this source.')).toBeVisible();
		await expect(canvas.getByRole('button', { name: 'Copy exclusions' })).toBeVisible();
		await expect(canvas.getByRole('checkbox', { name: /indexed twice/ })).toBeVisible();
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="Keeps the confirmed overlap until the location changes"
	play={async ({ canvas }) => {
		const box = () => canvas.queryByRole('checkbox', { name: /indexed twice/ });
		await userEvent.click(box()!);
		await userEvent.click(canvas.getByRole('button', { name: 'Refuse the name' }));
		await expect(canvas.getByText('This name is taken.')).toBeVisible();
		await expect(box()).toBeChecked();
		await userEvent.click(canvas.getByRole('button', { name: 'Refuse the name at another path' }));
		await expect(box()).toBeNull();
		await userEvent.click(canvas.getByRole('button', { name: 'Refuse the overlap' }));
		await expect(box()).not.toBeChecked();
		await userEvent.click(canvas.getByRole('button', { name: 'Accept' }));
		await expect(box()).toBeNull();
	}}
>
	{#snippet template(args)}
		{@render withButtons({
			...args,
			refusal: answer.refusal,
			values: { ...values, path: answer.path ?? values.path }
		})}
		<button onclick={() => (answer = { refusal: taken })}>Refuse the name</button>
		<button onclick={() => (answer = { refusal: taken, path: 'other' })}
			>Refuse the name at another path</button
		>
		<button onclick={() => (answer = { refusal: overlapping })}>Refuse the overlap</button>
		<button onclick={() => (answer = { refusal: undefined })}>Accept</button>
	{/snippet}
</Story>

<Story
	name="Another path, which changes snippet IDs"
	args={{ synced: true }}
	play={async ({ canvas }) => {
		await userEvent.click(canvas.getByText('Repository'));
		const path = canvas.getByRole('textbox', { name: /^Path in the repository/ });
		await expect(path).not.toHaveAccessibleDescription(/snippet ID/);
		await userEvent.clear(path);
		await expect(path).toHaveAccessibleDescription(/Every snippet ID .* stop working/);
		await expect(canvas.getByText(/^Every snippet ID/)).toBeVisible();
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="A public source made internal"
	args={{
		source: { ...saved, visibility: 'public' },
		values: { ...values, visibility: 'public' },
		keysWithout: 3
	}}
	play={async ({ canvas }) => {
		await userEvent.click(canvas.getByText('Schedule and visibility'));
		const internal = canvas.getByRole('radio', { name: /^Internal/ });
		await userEvent.click(internal);
		await expect(internal).toHaveAccessibleDescription(
			/without an API key any more\.\s+3 API keys that read only certain sources lose access too\./
		);
		await expect(canvas.getByText(/^Then nobody can read/)).toBeVisible();
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="The Git URL refused, with its hint"
	args={{ refusal: { error: 'Enter a URL that starts with https://.', field: 'gitUrl' } }}
	play={async ({ canvas }) => {
		await expect(canvas.getByLabelText('Git URL (HTTPS)')).toHaveAccessibleDescription(
			/^Enter a URL that starts with https:\/\/\.\s+The clone URL/
		);
		const hint = canvas.getByText(/^The clone URL/);
		await expect(hint).toBeVisible();
		await expect(hint.getBoundingClientRect().top).toBeGreaterThan(
			canvas.getByText(/^Enter a URL that starts/).getBoundingClientRect().top
		);
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="The path refused by the Git server"
	args={{ refusal: { error: 'The path docs does not exist on branch main.', field: 'path' } }}
	play={async ({ canvas }) => {
		const path = canvas.getByRole('textbox', { name: /^Path in the repository/ });
		// Its section opened by itself.
		await expect(path).toBeVisible();
		await expect(path).toHaveAttribute('aria-invalid', 'true');
		await expect(path).toHaveAccessibleDescription(
			/^The path docs does not exist on branch main\./
		);
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="After a failed sync, open where it is corrected"
	args={{ syncError: 'access' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByLabelText('Username')).toBeVisible();
		await expect(canvas.getByLabelText('Branch')).not.toBeVisible();
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="The next check, only of what is stored"
	args={{ nextCheck: '2026-11-06T09:00:00Z' }}
	play={async ({ canvas }) => {
		await userEvent.click(canvas.getByText('Schedule and visibility'));
		await expect(canvas.getByText(/Next check:/)).toBeVisible();
		await userEvent.type(canvas.getByRole('textbox', { name: /^Schedule/ }), 'every day');
		await expect(canvas.queryByText(/Next check:/)).toBeNull();
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="A new source, first its repository"
	args={{
		source: undefined,
		values: { ...NEW_SOURCE_FIELDS, removeToken: false, encryptedToken: '' }
	}}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvas.getByRole('button', { name: 'Next' })).toBeVisible();
		await expect(canvas.queryByRole('button', { name: 'Test connection' })).toBeNull();
		await expect(canvas.getByLabelText('Access token (none stored)')).toBeVisible();
		await expect(canvas.getByText('* Required field')).toBeVisible();
		for (const label of ['Git URL (HTTPS)', 'Branch']) {
			await expect(canvas.getByLabelText(label)).toBeRequired();
		}
		await expect(canvas.getByLabelText('Path in the repository')).not.toBeRequired();
		await expect(canvas.getByLabelText('Name')).not.toBeVisible();
		// Ready to announce what the check finds, outside of the hidden second step.
		const found = canvasElement.querySelector('form > [role="status"]');
		await expect(found).toBeEmptyDOMElement();
		await expect(found).not.toHaveAttribute('hidden');
		await expect(canvasElement.querySelector('form')).toHaveAttribute('action', '?/check');
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="A new source, then its name"
	args={{
		source: undefined,
		step: 2,
		found: { pages: 42, wholeRepository: false, name: 'Billing docs' },
		nextCheck: '2026-11-06T09:00:00Z'
	}}
	play={async ({ canvas, canvasElement }) => {
		await expect(canvas.getByRole('button', { name: 'Create source' })).toBeVisible();
		await expect(canvas.getByRole('button', { name: 'Back' })).toBeVisible();
		await expect(canvas.getByText('Connection works. 42 pages found.')).toBeVisible();
		await expect(canvasElement.querySelector('form > [role="status"]')).toHaveTextContent(
			'42 pages found.'
		);
		await expect(canvas.queryByText(/whole repository will be indexed/)).toBeNull();
		await expect(canvas.getByLabelText('Name')).toHaveValue('Billing docs');
		// Nothing checks a source that does not exist yet.
		await expect(canvas.queryByText(/Next check:/)).toBeNull();
		// Out of sight, but sent along.
		await expect(canvas.getByLabelText('Branch')).not.toBeVisible();
		const form = canvasElement.querySelector('form')!;
		await expect(form).toHaveAttribute('action', '?/save');
		await expect(new FormData(form).get('path')).toBe('docs');
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="A new source without a page left"
	args={{
		source: undefined,
		step: 2,
		found: { pages: 0, wholeRepository: false, name: 'Billing docs' }
	}}
	play={async ({ canvas }) => {
		await expect(canvas.getByText(/0 pages found/)).toBeVisible();
		await expect(canvas.getByText(/the exclusions leave none/)).toBeVisible();
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>

<Story
	name="A new source of a whole repository with very many pages"
	args={{
		source: undefined,
		step: 2,
		found: { pages: 4755, wholeRepository: true, name: 'Billing docs' }
	}}
	play={async ({ canvas }) => {
		await expect(canvas.getByText(/whole repository will be indexed/)).toBeVisible();
		await expect(canvas.getByText(/a great many pages\. If not all/)).toBeVisible();
	}}
>
	{#snippet template(args)}{@render withButtons(args)}{/snippet}
</Story>
