import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, expect, it } from 'vitest';
import Settings from './+page.svelte';

let settings: ReturnType<typeof mount>;

function show(data: object) {
	settings = mount(Settings, {
		target: document.body,
		props: {
			data: {
				settings: { syncsPaused: false },
				operator: { schedule: '0 6 * * *', now: '2026-11-04T10:00:00Z', mail: true, providers: [] },
				minPassphraseLength: 12,
				hasPassword: true,
				exportProblems: [],
				timeZone: 'UTC',
				...data
			}
		} as unknown as ComponentProps<typeof Settings>
	});
	flushSync();
}

const button = (name: string) =>
	[...document.querySelectorAll('button')].find((element) => element.textContent.trim() === name);

afterEach(() => unmount(settings));

it('names no next runs while all syncs are paused', () => {
	show({ settings: { syncsPaused: true } });
	expect(document.body.textContent).not.toContain('Next runs');
	expect(button('Resume all syncs')).toBeDefined();
	expect(new FormData(button('Resume all syncs')!.form!).has('syncsPaused')).toBe(false);
});

it('asks for the pause while the syncs run', () => {
	show({});
	expect(document.body.textContent).toContain('Next runs');
	expect(new FormData(button('Pause all syncs')!.form!).get('syncsPaused')).toBe('on');
});

it('offers an admin without a password the way to one instead of the export', () => {
	show({ hasPassword: false });
	expect(document.querySelector('input[name="current"]')).toBeNull();
	expect(document.querySelector('a[href$="/account"]')).not.toBeNull();
	expect(button('Download export')!.disabled).toBe(true);
});

it('leads to the token of each source that keeps the export from being made', () => {
	show({ exportProblems: [{ error: 'Unreadable:', sources: [{ id: 4, slug: 'billing-docs' }] }] });
	const link = document.querySelector('[role="alert"] a');
	expect(link?.getAttribute('href')).toBe('/manage/sources/4/settings#token');
});
