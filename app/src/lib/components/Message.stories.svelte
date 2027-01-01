<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, waitFor } from 'storybook/test';
	import { clearMessage, say } from '#lib/message.svelte.js';
	import Message from './Message.svelte';

	const { Story } = defineMeta({
		title: 'Message',
		component: Message,
		beforeEach: () => clearMessage
	});
</script>

<Story
	name="Below the title"
	play={async ({ canvas }) => {
		const region = canvas.getByRole('status');
		await expect(region).toHaveTextContent(/^$/);
		say('Key laptop revoked.');
		await waitFor(() => expect(region).toHaveTextContent('Key laptop revoked.'));
	}}
/>

<Story
	name="A failure"
	play={async ({ canvas }) => {
		say('Sync of Billing docs failed.', { failed: true });
		await waitFor(() =>
			expect(canvas.getByRole('status')).toHaveTextContent('Sync of Billing docs failed.')
		);
	}}
/>

<Story
	name="With a link"
	play={async ({ canvas }) => {
		say('Key laptop created.', { link: { href: '?search=laptop', label: 'Show it in the list' } });
		await waitFor(() =>
			expect(canvas.getByRole('link', { name: 'Show it in the list' })).toHaveAttribute(
				'href',
				'?search=laptop'
			)
		);
	}}
/>

<Story
	name="Beside its button"
	play={async ({ canvas }) => {
		say('Settings saved.', { at: 'save' });
		const [beside, elsewhere] = canvas.getAllByRole('status');
		await waitFor(() => expect(beside).toHaveTextContent('Settings saved.'));
		await expect(elsewhere).toHaveTextContent('');
	}}
>
	{#snippet template()}
		<Message at="save"><button class="primary">Save</button></Message>
		<Message at="other"><button>Send link</button></Message>
	{/snippet}
</Story>
