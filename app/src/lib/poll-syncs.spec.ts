import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));

const { pollSyncs } = await import('./poll-syncs');

const RUNNING = { 1: { done: 1200, total: 4755 } };
const noAnswer = () => Promise.reject(new TypeError('offline'));
const badGateway = () => new Response('<h1>502 Bad Gateway</h1>', { status: 502 });

/** Answers each request after `delayMs`, with the last of `answers` from then on. */
function answering(delayMs: number, ...answers: (() => Response | Promise<never>)[]) {
	const fetch = vi.fn((_url: string, { signal }: RequestInit) => {
		const answer = answers.length > 1 ? answers.shift()! : answers[0];
		return new Promise<Response>((resolve, reject) => {
			setTimeout(() => resolve(answer()), delayMs);
			signal!.addEventListener('abort', () => reject(signal!.reason));
		});
	});
	vi.stubGlobal('fetch', fetch);
	return fetch;
}

/** The login page, as `fetch` returns it after the redirect of an ended session. */
function loginPage() {
	const response = new Response('<!doctype html>');
	Object.defineProperty(response, 'redirected', { value: true });
	return response;
}

let stop = () => {};
function poll(loaded = {}) {
	const answered = vi.fn();
	const unanswered = vi.fn();
	stop = pollSyncs(loaded, { answered, unanswered });
	return { answered, unanswered };
}

const tab = Object.assign(new EventTarget(), { hidden: false });
function show(visible: boolean) {
	tab.hidden = !visible;
	tab.dispatchEvent(new Event('visibilitychange'));
}

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
	vi.useFakeTimers();
	tab.hidden = false;
	vi.stubGlobal('document', tab);
	// Node's own runs on a timer the fake ones do not reach.
	vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
		const controller = new AbortController();
		setTimeout(() => controller.abort(new DOMException('', 'TimeoutError')), ms);
		return controller.signal;
	});
});

afterEach(() => {
	stop();
	vi.useRealTimers();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('pollSyncs', () => {
	it('hands on each answer and never asks again before one arrived', async () => {
		const fetch = answering(5000, () => Response.json(RUNNING));
		const { answered } = poll(RUNNING);

		await wait(6900);
		expect(fetch).toHaveBeenCalledTimes(1);
		expect(answered).not.toHaveBeenCalled();
		await wait(7100);

		expect(answered.mock.calls).toEqual([
			[RUNNING, false],
			[RUNNING, false]
		]);
	});

	it('asks once a minute while no sync runs, and finds the data stale by then', async () => {
		const fetch = answering(0, () => Response.json(RUNNING));
		const { answered } = poll();

		await wait(59_900);
		expect(fetch).not.toHaveBeenCalled();
		await wait(200);
		expect(answered.mock.calls).toEqual([[RUNNING, true]]);
		// Now one runs.
		await wait(2100);
		expect(fetch).toHaveBeenCalledTimes(2);
	});

	it('finds the data stale once a sync ended, and a minute after it loaded', async () => {
		answering(0, () => Response.json(RUNNING));
		const { answered } = poll({ ...RUNNING, 2: null });

		await wait(2100);
		expect(answered).toHaveBeenLastCalledWith(RUNNING, true);
		await wait(59_000);
		expect(answered).toHaveBeenLastCalledWith(RUNNING, false);
		await wait(2000);
		expect(answered).toHaveBeenLastCalledWith(RUNNING, true);
	});

	it('reports nothing once stopped, also for a request already out', async () => {
		const fetch = answering(3000, () => Response.json({}));
		const { answered } = poll(RUNNING);

		await wait(2500);
		stop();
		show(false);
		show(true);
		await wait(130_000);

		expect(answered).not.toHaveBeenCalled();
		expect(fetch).toHaveBeenCalledTimes(1);
	});

	it('asks nothing while the tab is hidden, and at once when it comes back', async () => {
		const fetch = answering(500, () => Response.json(RUNNING));
		const { answered } = poll(RUNNING);

		show(false);
		await wait(300_000);
		expect(fetch).not.toHaveBeenCalled();

		show(true);
		// Again while the question is out.
		show(false);
		show(true);
		await wait(500);
		expect(fetch).toHaveBeenCalledTimes(1);
		expect(answered.mock.calls).toEqual([[RUNNING, true]]);
	});

	it('waits for the tab to show when the page was opened in the background', async () => {
		tab.hidden = true;
		const fetch = answering(0, () => Response.json({}));
		poll(RUNNING);

		await wait(300_000);
		expect(fetch).not.toHaveBeenCalled();
	});

	it('stops asking once the session is over, until the tab comes back', async () => {
		const fetch = answering(0, loginPage);
		const { answered } = poll(RUNNING);

		await wait(300_000);
		expect(answered.mock.calls).toEqual([[{}, true]]);

		show(false);
		show(true);
		await wait(300_000);
		expect(fetch).toHaveBeenCalledTimes(2);
	});

	it.each([
		['a refusal', () => Response.json({ message: 'Forbidden' }, { status: 403 })],
		['a page instead of JSON', () => new Response('<!doctype html>')]
	])('reads %s as no sync running, so the page refreshes', async (_, answer) => {
		answering(0, answer);
		const { answered } = poll(RUNNING);

		await wait(2100);

		expect(answered.mock.calls).toEqual([[{}, true]]);
	});

	it.each([
		['a failed request', 0, noAnswer],
		['a proxy without its server', 0, badGateway],
		['a server that hangs', 60_000, () => Response.json({})]
	])('reports %s after three questions, once', async (_, delayMs, answer) => {
		vi.setSystemTime('2026-10-29T10:00:00Z');
		answering(delayMs, answer);
		const { answered, unanswered } = poll(RUNNING);

		await wait(delayMs ? 35_000 : 5900);
		expect(unanswered).not.toHaveBeenCalled();
		await wait(60_000);

		expect(unanswered).toHaveBeenCalledExactlyOnceWith(new Date('2026-10-29T10:00:00Z'));
		expect(answered).not.toHaveBeenCalled();
	});

	it('finds the data stale when the server answers again', async () => {
		answering(0, noAnswer, badGateway, () => Response.json(RUNNING));
		const { answered, unanswered } = poll(RUNNING);

		await wait(6100);
		expect(answered.mock.calls).toEqual([[RUNNING, true]]);
		await wait(2000);
		expect(answered).toHaveBeenLastCalledWith(RUNNING, false);
		expect(unanswered).not.toHaveBeenCalled();
	});
});
