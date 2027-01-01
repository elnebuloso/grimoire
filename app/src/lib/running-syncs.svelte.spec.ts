import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearMessage, message, say } from './message.svelte.js';
import { REFRESH_COOKIE } from './refresh-cookie.js';
import type { pollSyncs } from './poll-syncs.js';
import { followSyncs } from './running-syncs.svelte.js';

type Follower = Parameters<typeof pollSyncs>[1];

const app = vi.hoisted(() => ({
	refresh: async () => {},
	follower: undefined as unknown
}));
vi.mock('$app/navigation', () => ({ refreshAll: () => app.refresh() }));
vi.mock('$app/state', () => ({ page: { data: { timeZone: 'UTC' } } }));
vi.mock('./poll-syncs.js', () => ({
	pollSyncs: (_loaded: unknown, follower: unknown) => {
		app.follower = follower;
		return () => {};
	}
}));

let leave = () => {};
function follow() {
	leave = $effect.root(() => {
		followSyncs(() => ({}));
	});
	flushSync();
	return app.follower as Follower;
}

beforeEach(() => {
	document.body.innerHTML = '<h1 tabindex="-1">Sources</h1><a href="#fix">Fix</a><input />';
	app.refresh = async () => {};
});

afterEach(() => {
	leave();
	clearMessage();
});

describe('the focus after a refresh', () => {
	const removeLink = async () => document.querySelector('a')?.remove();

	it('goes to the title of the page when what had it is gone', async () => {
		document.querySelector('a')!.focus();
		app.refresh = removeLink;

		await follow().answered({}, true);

		expect(document.activeElement).toBe(document.querySelector('h1'));
	});

	it('goes to the title of an open panel first', async () => {
		document.body.insertAdjacentHTML('beforeend', '<div data-panel><h2 tabindex="-1">A</h2></div>');
		document.querySelector('a')!.focus();
		app.refresh = removeLink;

		await follow().answered({}, true);

		expect(document.activeElement).toBe(document.querySelector('h2'));
	});

	it('stays where it is otherwise', async () => {
		app.refresh = removeLink;
		await follow().answered({}, true);
		expect(document.activeElement).toBe(document.body);

		document.querySelector('input')!.focus();
		await follow().answered({}, true);
		expect(document.activeElement).toBe(document.querySelector('input'));
	});
});

it('marks its refresh as no activity of the user, also when it fails', async () => {
	let sent = '';
	app.refresh = async () => {
		sent = document.cookie;
		throw new Error('offline');
	};

	await expect(follow().answered({}, true)).rejects.toThrow('offline');

	expect(sent).toContain(`${REFRESH_COOKIE}=1`);
	expect(document.cookie).not.toContain(REFRESH_COOKIE);
});

describe('the message that the server does not answer', () => {
	const since = new Date('2026-10-29T10:00:00Z');

	it('goes before the page refreshes', async () => {
		const follower = follow();
		follower.unanswered(since);
		expect(message.current).toMatchObject({ at: 'page', failed: true });
		expect(message.current!.text).toContain('Oct 29, 2026, 10:00\u00A0AM\u00A0UTC');

		let during: unknown = 'not refreshed';
		app.refresh = async () => {
			during = message.current;
		};
		await follower.answered({}, true);
		expect(during).toBeUndefined();
	});

	it('leaves the message of an action alone', async () => {
		const follower = follow();
		follower.unanswered(since);
		say('Source paused.', { at: 'panel' });
		await follower.answered({}, true);
		expect(message.current?.text).toBe('Source paused.');
	});
});
