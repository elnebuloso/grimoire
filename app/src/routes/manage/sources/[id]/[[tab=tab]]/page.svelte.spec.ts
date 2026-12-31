import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SourcePage from './+page.svelte';

const running = vi.hoisted(() => ({ syncs: {} as Record<number, null> }));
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
		warnings = [] as string[]
	}
) {
	running.syncs = syncing ? { 4: null } : {};
	source = mount(SourcePage, {
		target: document.body,
		props: {
			data: {
				source: {
					id: 4,
					name: 'Billing docs',
					slug: 'billing-docs',
					visibility: 'internal',
					gitUrl: 'https://git.example.com/billing.git',
					exclusions: [],
					paused
				},
				tab,
				status: {
					error: null,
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

/** The buttons in the head of the panel, in their order. */
function buttons(tab: string, state: { paused?: boolean; syncing?: boolean }) {
	open(tab, state);
	return [...document.querySelectorAll('.facts button')].map((button) => button.textContent.trim());
}

describe('the buttons in the head of a source', () => {
	it.each([
		['settings', {}, ['Sync now']],
		['status', {}, ['Sync now', 'Pause']],
		['status', { paused: true }, ['Sync now', 'Resume']],
		['status', { syncing: true }, ['Sync now', 'Cancel sync']],
		['settings', { syncing: true }, ['Sync now', 'Cancel sync']]
	])('start with "Sync now", on %s with %j', (tab, state, expected) => {
		expect(buttons(tab, state)).toEqual(expected);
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
		const marks = [...document.querySelectorAll('.facts .badge')];
		expect(marks.map((mark) => mark.textContent.trim())).toEqual(expected);
	});
});
