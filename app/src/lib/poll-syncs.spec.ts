import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));

const { pollSyncs } = await import('./poll-syncs');

/** Answers each request after `delayMs`. */
function answering(delayMs: number, answer: () => Response | Promise<never>) {
	const fetch = vi.fn(
		() => new Promise<Response>((resolve) => setTimeout(() => resolve(answer()), delayMs))
	);
	vi.stubGlobal('fetch', fetch);
	return fetch;
}

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe('pollSyncs', () => {
	it('hands on each answer and never asks again before one arrived', async () => {
		const syncs = { 1: { done: 1200, total: 4755 } };
		const fetch = answering(5000, () => Response.json(syncs));
		const answered = vi.fn();

		const stop = pollSyncs(answered);
		await vi.advanceTimersByTimeAsync(6900);
		expect(fetch).toHaveBeenCalledTimes(1);
		expect(answered).not.toHaveBeenCalled();
		await vi.advanceTimersByTimeAsync(7100);
		stop();

		expect(answered.mock.calls).toEqual([[syncs], [syncs]]);
	});

	it('reports nothing once stopped, also for a request already out', async () => {
		answering(3000, () => Response.json({}));
		const answered = vi.fn();

		const stop = pollSyncs(answered);
		await vi.advanceTimersByTimeAsync(2500);
		stop();
		await vi.advanceTimersByTimeAsync(30_000);

		expect(answered).not.toHaveBeenCalled();
	});

	it('reads the login page of an ended session as no sync running', async () => {
		answering(0, () => new Response('<!doctype html>'));
		const answered = vi.fn();

		const stop = pollSyncs(answered);
		await vi.advanceTimersByTimeAsync(2100);
		stop();

		expect(answered).toHaveBeenCalledExactlyOnceWith({});
	});

	it('goes on asking after a request that failed', async () => {
		const answers = [() => Promise.reject(new TypeError('offline')), () => Response.json({})];
		answering(0, () => answers.shift()!());
		const answered = vi.fn();

		const stop = pollSyncs(answered);
		await vi.advanceTimersByTimeAsync(4100);
		stop();

		expect(answered).toHaveBeenCalledExactlyOnceWith({});
	});
});
