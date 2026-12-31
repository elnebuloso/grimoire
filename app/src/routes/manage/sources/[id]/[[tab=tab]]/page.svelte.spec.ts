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

/** The buttons in the head of the panel, in their order. */
function buttons(tab: string, { paused = false, syncing = false }) {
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
				status: { error: null, pages: [], history: [], warnings: [], deadLinks: 0, totals: {} },
				unmatchedExclusions: [],
				overlaps: [],
				globalSchedule: '*/15 * * * *',
				timeZone: 'UTC',
				instanceTitle: 'Acme Docs'
			},
			form: null
		} as unknown as ComponentProps<typeof SourcePage>
	});
	flushSync();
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
