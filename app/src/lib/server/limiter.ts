/** Runs `work` once a slot is free. An abort of `signal` ends the wait, not the work itself. */
export type Limiter = <T>(work: () => Promise<T>, signal?: AbortSignal) => Promise<T>;

/** Lets at most `max` pieces of work run at once; the others wait in order. */
export function createLimiter(max: number): Limiter {
	let active = 0;
	const waiting: (() => void)[] = [];
	return async (work, signal) => {
		signal?.throwIfAborted();
		// A finished piece hands its slot straight to the next waiting one, so a newcomer
		// cannot slip in between and exceed the limit.
		if (active < max) active++;
		else {
			await new Promise<void>((resolve, reject) => {
				waiting.push(resolve);
				signal?.addEventListener(
					'abort',
					() => {
						const position = waiting.indexOf(resolve);
						if (position === -1) return;
						waiting.splice(position, 1);
						reject(signal.reason);
					},
					{ once: true }
				);
			});
		}
		try {
			return await work();
		} finally {
			const next = waiting.shift();
			if (next) next();
			else active--;
		}
	};
}
