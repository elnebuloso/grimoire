<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, fn, userEvent, waitFor } from 'storybook/test';
	import CopyButton from './CopyButton.svelte';

	const { Story } = defineMeta({ title: 'CopyButton', component: CopyButton });

	// The real clipboard needs a permission the test browser does not grant.
	function mockClipboard(writeText: (text: string) => Promise<void>) {
		const clipboard = { writeText: fn(writeText) };
		Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
		return clipboard;
	}

	const LIST = '/manage/missed-queries/list?search=vpn';
	/** Answers every request of a story, and gives the real `fetch` back after it. */
	function mockFetch(answer: () => Promise<Response>) {
		const real = window.fetch;
		const fetched = fn((...request: Parameters<typeof fetch>) => {
			void request;
			return answer();
		});
		window.fetch = fetched;
		return { fetched, restore: () => (window.fetch = real) };
	}
</script>

<Story
	name="Copied"
	args={{ value: 'grimoire_secret', label: 'Copy key' }}
	play={async ({ canvas }) => {
		const clipboard = mockClipboard(async () => {});
		await expect(canvas.getByRole('status')).toHaveTextContent('');

		await userEvent.click(canvas.getByRole('button', { name: 'Copy key' }));

		await expect(clipboard.writeText).toHaveBeenCalledWith('grimoire_secret');
		await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Copied.'));
	}}
/>

<Story
	name="Clipboard refused"
	args={{ value: 'grimoire_secret', label: 'Copy key' }}
	play={async ({ canvas }) => {
		mockClipboard(async () => {
			throw new DOMException('Write permission denied.', 'NotAllowedError');
		});

		await userEvent.click(canvas.getByRole('button', { name: 'Copy key' }));

		await waitFor(() =>
			expect(canvas.getByRole('status')).toHaveTextContent(
				'Could not copy. Select the text and copy it by hand.'
			)
		);
	}}
/>

<Story
	name="Fetched and copied"
	args={{ href: LIST, label: 'Copy list (3)', buttonLabel: 'Copy list (3): Billing docs' }}
	play={async ({ canvas }) => {
		const clipboard = mockClipboard(async () => {});
		let answer: (text: string) => void = () => {};
		const { fetched, restore } = mockFetch(
			() => new Promise((resolve) => (answer = (text) => resolve(new Response(text))))
		);
		try {
			const button = canvas.getByRole('button', { name: 'Copy list (3): Billing docs' });
			await userEvent.click(button);
			await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'true'));
			await userEvent.click(button);
			await expect(fetched).toHaveBeenCalledOnce();
			await expect(fetched).toHaveBeenCalledWith(LIST, { redirect: 'error' });

			answer('- a.md');
			await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Copied.'));
			await expect(clipboard.writeText).toHaveBeenCalledOnce();
			await expect(clipboard.writeText).toHaveBeenCalledWith('- a.md');
			await expect(button).not.toHaveAttribute('aria-busy');
			await expect(button).toHaveFocus();
		} finally {
			restore();
		}
	}}
/>

<Story
	name="List refused, linked instead"
	args={{ href: LIST, label: 'Copy list (3)' }}
	play={async ({ canvas }) => {
		const clipboard = mockClipboard(async () => {});
		const { restore } = mockFetch(async () => new Response('Forbidden', { status: 403 }));
		try {
			await userEvent.click(canvas.getByRole('button', { name: 'Copy list (3)' }));

			await waitFor(() =>
				expect(canvas.getByRole('status')).toHaveTextContent('Could not copy. Open the list')
			);
			await expect(canvas.getByRole('link', { name: 'Open the list' })).toHaveAttribute(
				'href',
				LIST
			);
			await expect(clipboard.writeText).not.toHaveBeenCalled();
		} finally {
			restore();
		}
	}}
/>
