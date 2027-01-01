import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, expect, it, vi } from 'vitest';
import Overview from './+page.svelte';

vi.mock('#lib/running-syncs.svelte.js', () => ({ followSyncs: () => () => ({}) }));

let overview: ReturnType<typeof mount>;

function show(data: object) {
	overview = mount(Overview, {
		target: document.body,
		props: {
			data: {
				attention: [],
				totals: { sources: 1, pages: 0, snippets: 0, tokens: 0, deadLinks: 0, apiKeys: 0 },
				missedQueries: 0,
				neverSynced: 0,
				lastCheck: null,
				syncsPaused: false,
				syncs: {},
				timeZone: 'UTC',
				...data
			}
		} as unknown as ComponentProps<typeof Overview>
	});
	flushSync();
}

afterEach(() => unmount(overview));

it.each([
	['every source is synced', 3, 0, 'No source has a sync error.'],
	['one is not', 3, 1, 'No synced source has a sync error. 1 source was not synced yet.'],
	['none is', 3, 3, '3 sources were not synced yet.']
])('gives no all-clear for sources never synced: %s', (_, sources, neverSynced, text) => {
	show({
		attention: [{ kind: 'paused', total: 1, shown: [] }],
		totals: { sources, pages: 0, snippets: 0, tokens: 0, deadLinks: 0, apiKeys: 0 },
		neverSynced
	});
	const shown = (selector: string) =>
		[...document.querySelectorAll(selector)].map((element) => element.textContent.trim());
	expect(shown('section[aria-labelledby="attention"] p')).toEqual([text]);
	expect(shown('[role="status"]')).toContain(text);
});

it('leads from the number of queries without results to their list', () => {
	show({ missedQueries: 1234 });
	const link = document.querySelector('a[href="/manage/missed-queries"]');
	expect(link?.getAttribute('aria-label')).toBe('Queries without results: 1,234');
});
