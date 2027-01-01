<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import { m } from '#lib/paraglide/messages.js';
	import ProviderButtons from './ProviderButtons.svelte';

	const { Story } = defineMeta({ title: 'ProviderButtons', component: ProviderButtons });
</script>

<Story
	name="Two providers"
	args={{
		providers: [
			{ key: 'gitlab', label: 'GitLab' },
			{ key: 'entra', label: 'Microsoft' }
		],
		fields: { next: '/account' },
		lead: 'Or without a password:'
	}}
	play={async ({ canvas, canvasElement }) => {
		const gitlab = canvas.getByRole('button', { name: 'Log in with GitLab' });
		await expect(canvas.getByRole('button', { name: 'Log in with Microsoft' })).toBeVisible();
		const form = gitlab.closest('form')!;
		await expect(form.getAttribute('action')).toMatch(/\/auth\/oidc\/gitlab$/);
		await expect(form.getAttribute('method')).toBe('post');
		const next = canvasElement.querySelector<HTMLInputElement>('input[name="next"]');
		await expect(next?.value).toBe('/account');
	}}
/>

<Story
	name="More than a login"
	args={{
		providers: [{ key: 'gitlab', label: 'GitLab' }],
		lead: 'Or create the account without a password:',
		label: m.login_continue_with
	}}
	play={async ({ canvas }) => {
		const lead = canvas.getByText('Or create the account without a password:');
		const button = canvas.getByRole('button', { name: 'Continue with GitLab' });
		await expect(lead.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			button.getBoundingClientRect().top
		);
	}}
/>

<Story
	name="Without providers"
	args={{ providers: [] }}
	play={async ({ canvas }) => {
		await expect(canvas.queryByRole('button')).toBeNull();
	}}
/>
