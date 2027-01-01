import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../../../../../app.css';
import SourcePage from './+page.svelte';

const running = vi.hoisted(() => ({
	syncs: {} as Record<number, { done: number; total: number }>
}));
vi.mock('#lib/running-syncs.svelte.js', () => ({ getRunningSyncs: () => () => running.syncs }));
vi.mock('$app/forms', () => ({ enhance: () => {} }));
vi.mock('$app/navigation', () => ({
	afterNavigate: () => {},
	beforeNavigate: () => {},
	goto: () => {},
	invalidateAll: () => {},
	snapshot: () => {}
}));
vi.mock('$app/state', () => ({
	navigating: {},
	page: { url: new URL('http://localhost/manage/sources/4') }
}));

let source: ReturnType<typeof mount>;

afterEach(() => unmount(source));

function open(
	tab: string,
	{
		paused = false,
		syncing = false,
		lastSyncedAt = null as string | null,
		overlaps = [] as string[],
		warnings = [] as string[],
		error = null as string | null,
		slug = 'billing-docs',
		docsUrl = null as string | null
	}
) {
	running.syncs = syncing ? { 4: { done: 1040, total: 1200 } } : {};
	source = mount(SourcePage, {
		target: document.body,
		props: {
			data: {
				source: {
					id: 4,
					name: 'Billing docs',
					slug,
					docsUrl,
					visibility: 'internal',
					gitUrl: 'https://git.example.com/billing.git',
					path: 'docs',
					exclusions: [],
					paused
				},
				tab,
				status: {
					error,
					errorKind: error && 'unknown',
					lastSyncedAt,
					pages: [],
					history: [],
					warnings,
					deadLinks: 0,
					totals: {}
				},
				unmatchedExclusions: [],
				overlaps: overlaps.map((overlap, index) => ({
					overlap,
					other: { sourceId: 10 + index, source: 'other', name: 'Other' }
				})),
				globalSchedule: '*/15 * * * *',
				timeZone: 'UTC',
				instanceTitle: 'Acme Docs'
			},
			form: null
		} as unknown as ComponentProps<typeof SourcePage>
	});
	flushSync();
}

const texts = (selector: string) =>
	[...document.querySelectorAll(selector)].map((element) => element.textContent.trim());

/** Those of the whole page. */
const syncButtons = () => texts('button').filter((text) => /sync|pause|resume/i.test(text));

describe('the buttons for the syncs of a source', () => {
	const error = 'fatal: early EOF';
	it.each([
		[{}, ['Sync now', 'Pause']],
		[{ paused: true }, ['Sync now', 'Resume']],
		[{ syncing: true }, ['Sync now', 'Cancel sync']],
		[{ error }, ['Sync now', 'Pause']]
	])('stand on Status, with %j', (state, expected) => {
		open('status', state);
		expect(texts('section[aria-label="Status"] form button')).toEqual(expected);
		expect(syncButtons()).toEqual(expected);
	});

	it.each([
		['settings', {}, []],
		['settings', { syncing: true }, []],
		['settings', { error }, ['Sync now']],
		['settings', { error, syncing: true }, ['Sync now']],
		['pages', { error }, []],
		['history', { error }, []]
	])('elsewhere are only in the notice of a failed sync, on %s with %j', (tab, state, expected) => {
		open(tab, state);
		expect(syncButtons()).toEqual(expected);
		expect(texts('.notice button')).toEqual(expected);
	});
});

describe('the state in the head of a source', () => {
	const lastSyncedAt = '2026-11-06T09:00:00Z';
	it.each([
		[{ lastSyncedAt }, ['ok']],
		[{ lastSyncedAt, overlaps: ['overlap', 'duplicate'] }, ['Duplicate']],
		[{ lastSyncedAt, warnings: ['a', 'b'] }, ['2 warnings']],
		[{ paused: true, overlaps: ['overlap'] }, ['Paused']]
	])('is "ok" only where nothing is wrong, with %j', (state, expected) => {
		open('settings', state);
		expect(texts('.facts .badge')).toEqual(expected);
	});
});

it.each(['billing-docs', 'a-slug-as-long-as-they-may-be-in-grimoire'])(
	'keeps the tabs where they are when a sync starts, with a link and the slug %s',
	(slug) => {
		const state = { slug, docsUrl: 'https://example.com' };
		const top = () => document.querySelector('[data-panel] nav')!.getBoundingClientRect().top;
		open('pages', state);
		const before = top();
		unmount(source);
		open('pages', { ...state, syncing: true });
		expect(top()).toBe(before);
		const facts = document.querySelector('.facts')!;
		expect(facts.scrollWidth).toBeLessThanOrEqual(facts.clientWidth);
	}
);
