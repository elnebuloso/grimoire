import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PagesTab from './PagesTab.svelte';

vi.mock('$app/navigation', () => ({
	afterNavigate: () => {},
	goto: () => {},
	invalidateAll: () => {},
	snapshot: () => {}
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

	it.each([{ paused: true }, { syncsPaused: true }])(
		'leads to "Sync now", paused by %j',
		(state) => {
			const section = show(state);
			expect(section.textContent).toContain('No pages yet: the automatic sync is paused.');
			expect(section.querySelector('a')?.getAttribute('href')).toBe(
				'/manage/sources/4?search=docs'
			);
		}
	);

	it('says that the first sync has not finished while syncs run', () => {
		expect(show({}).textContent).toContain('No pages yet: the first sync has not finished.');
	});
});

it('keeps the filter of the list while one of its pages is open', () => {
	const pages = ['index.md', 'deploy.md'].map((file) => ({
		file,
		title: file,
		snippets: 1,
		tokens: 1
	}));
	const props = $state({
		data: { source: { id: 4 }, status: { error: null, pages }, preview: undefined as unknown }
	});
	tab = mount(PagesTab, {
		target: document.body,
		props: props as unknown as ComponentProps<typeof PagesTab>
	});
	const filter = () => document.querySelector('input');
	filter()!.value = 'deploy';
	filter()!.dispatchEvent(new Event('input', { bubbles: true }));

	props.data.preview = { file: 'deploy.md', snippets: [] };
	flushSync();
	expect(filter()).toBeNull();
	props.data.preview = undefined;
	flushSync();

	expect(filter()!.value).toBe('deploy');
	expect([...document.querySelectorAll('li a')].map((link) => link.textContent)).toEqual([
		'deploy.md'
	]);
});
