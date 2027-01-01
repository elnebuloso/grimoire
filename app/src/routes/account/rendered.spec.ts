import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { expect, it, vi } from 'vitest';
import Account from './+page.svelte';

vi.mock('$app/forms', () => ({ enhance: () => {} }));
vi.mock('$app/state', () => ({ page: { data: {} } }));
vi.mock('$app/navigation', () => ({ goto: () => {}, invalidateAll: () => {} }));

/** The page as the server sends it, on the way back from a provider. */
const rendered = (data: object) =>
	render(Account, {
		props: {
			data: {
				email: 'ada@example.com',
				hasPassword: true,
				links: [],
				linkable: [{ key: 'gitlab', label: 'GitLab' }],
				...data
			},
			form: null
		} as unknown as ComponentProps<typeof Account>
	}).body;
const times = (body: string, text: string) => body.split(text).length - 1;

it('comes with the outcome of linking a provider, said once', () => {
	expect(times(rendered({ linked: 'GitLab' }), 'GitLab is linked to your account.')).toBe(1);
	const cancelled = rendered({ cancelled: 'GitLab: Cancelled.' });
	expect(times(cancelled, 'GitLab: Cancelled.')).toBe(1);
	expect(cancelled).not.toContain('role="alert"');
	expect(times(rendered({ problem: { error: 'Not completed.' } }), 'Not completed.')).toBe(1);
	const withoutPassword = { hasPassword: false, problem: { error: 'Not completed.' } };
	expect(times(rendered(withoutPassword), 'Not completed.')).toBe(1);
});
