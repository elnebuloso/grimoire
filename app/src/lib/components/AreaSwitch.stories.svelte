<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import AreaSwitch from './AreaSwitch.svelte';

	const { Story } = defineMeta({ title: 'AreaSwitch', component: AreaSwitch });
</script>

<Story
	name="User without a role"
	args={{ current: 'start', loggedIn: true, mayManage: false }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('link', { name: 'Start' })).toHaveAttribute(
			'aria-current',
			'true'
		);
		await expect(canvas.getByRole('link', { name: 'API keys' })).toHaveAttribute(
			'href',
			'/account/api-keys'
		);
		await expect(canvas.getByRole('link', { name: 'API keys' })).not.toHaveAttribute(
			'aria-current'
		);
		await expect(canvas.queryByRole('link', { name: 'Management' })).toBeNull();
	}}
/>

<Story
	name="Admin"
	args={{ current: 'manage', loggedIn: true, mayManage: true }}
	play={async ({ canvas }) => {
		const manage = canvas.getByRole('link', { name: 'Management' });
		await expect(manage).toHaveAttribute('href', '/manage');
		await expect(manage).toHaveAttribute('aria-current', 'true');
		await expect(canvas.getByRole('link', { name: 'Start' })).not.toHaveAttribute('aria-current');
	}}
/>

<Story
	name="Visitor"
	args={{ current: 'start', loggedIn: false, mayManage: false }}
	play={async ({ canvas }) => {
		await expect(canvas.getAllByRole('link')).toHaveLength(1);
		await expect(canvas.getByRole('link', { name: 'Start' })).toBeVisible();
	}}
/>

<Story
	name="On the account page, none marked"
	args={{ current: 'account', loggedIn: true, mayManage: true }}
	play={async ({ canvas }) => {
		for (const link of canvas.getAllByRole('link')) {
			await expect(link).not.toHaveAttribute('aria-current');
		}
	}}
/>
