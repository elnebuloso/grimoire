import { mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PagesTab from './PagesTab.svelte';

vi.mock('$app/navigation', () => ({
	afterNavigate: () => {},
	goto: () => {},
	invalidateAll: () => {}
}));
vi.mock('$app/state', () => ({
	navigating: {},
	page: { url: new URL('http://localhost/manage/sources/4/pages?search=docs') }
}));

let tab: ReturnType<typeof mount>;

afterEach(() => unmount(tab));

/** The tab of a source without pages. */
function show({ error = null as string | null, paused = false, syncsPaused = false }) {
	tab = mount(PagesTab, {
		target: document.body,
		props: {
			data: { source: { id: 4, paused }, status: { error, pages: [] }, syncsPaused }
		} as unknown as ComponentProps<typeof PagesTab>
	});
	return document.querySelector('section')!;
}

describe('the pages tab of a source without pages', () => {
	it('names the failing sync first and leads to its error', () => {
		const section = show({ error: 'source path "docs" does not exist', paused: true });
		expect(section.textContent).toContain('The sync fails, so there are no pages.');
		expect(section.querySelector('a')?.getAttribute('href')).toBe('/manage/sources/4?search=docs');
	});

	it.each([{ paused: true }, { syncsPaused: true }])('says that nothing syncs it, %j', (state) => {
		expect(show(state).textContent).toContain('No pages yet: the automatic sync is paused.');
	});

	it('says that none is indexed yet while syncs run', () => {
		expect(show({}).textContent).toContain('No pages indexed yet.');
	});
});
