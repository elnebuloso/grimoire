import { resolve } from '$app/paths';
import type { RunningSyncs } from './source-state.js';

// While a sync runs: often enough to report its end soon, rarely enough to cost nothing.
const RUNNING_MS = 2000;
// Otherwise, and the age at which the page's data is due again.
const IDLE_MS = 60_000;
// A server that hangs has not answered either.
const TIMEOUT_MS = 10_000;
// A restart of the server takes one or two questions.
const FAILURES_TO_REPORT = 3;

interface Follower {
	/** Takes the running syncs; `stale` when the page's data is due to load again. */
	answered: (syncs: RunningSyncs, stale: boolean) => void | Promise<void>;
	/** The server left several questions unanswered; the last answer came at `since`. */
	unanswered: (since: Date) => void;
}

interface Answer {
	syncs: RunningSyncs;
	/** The session is over: the question was redirected to the login. */
	loggedOut: boolean;
}

/** The answer of the server; undefined when there is none, also from a proxy in front of it. */
async function ask(): Promise<Answer | undefined> {
	try {
		const response = await fetch(resolve('/manage/syncs'), {
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		if (response.status >= 500) return undefined;
		// The login page or a refusal is no list of syncs; the page finds out when it refreshes.
		const syncs = response.ok && !response.redirected ? await readSyncs(response) : {};
		return { syncs, loggedOut: response.redirected };
	} catch {
		return undefined;
	}
}

async function readSyncs(response: Response): Promise<RunningSyncs> {
	const text = await response.text();
	try {
		return JSON.parse(text);
	} catch {
		return {};
	}
}

/**
 * Asks which syncs are running, for a page whose data was just loaded with those in `loaded`: every
 * two seconds while there are any, else once a minute, and at once when the tab comes back into
 * view. A hidden tab asks nothing. The data is stale once a sync ended, after a minute, when the tab
 * comes back and when the server answers again. Returns the function that stops asking. The question
 * does not keep an idle session alive.
 */
export function pollSyncs(loaded: RunningSyncs, { answered, unanswered }: Follower): () => void {
	let known = loaded;
	let loadedAt = Date.now();
	let lastAnswer = new Date();
	let failures = 0;
	let asking = false;
	let cameBack = false;
	let loggedOut = false;
	let stopped = false;
	let timer: ReturnType<typeof setTimeout>;

	const running = () => Object.keys(known).length > 0;

	// The next question only after the answer: a slow answer would otherwise overlap the next one.
	const askNext = () => {
		if (stopped || loggedOut || document.hidden) return;
		timer = setTimeout(question, running() || failures > 0 ? RUNNING_MS : IDLE_MS);
	};

	const question = async () => {
		asking = true;
		const answer = await ask();
		if (stopped) return;
		if (answer) {
			const { syncs } = answer;
			const ended = Object.keys(known).some((id) => !(id in syncs));
			const due = !running() || Date.now() - loadedAt >= IDLE_MS;
			const stale = ended || due || cameBack || failures > 0 || answer.loggedOut;
			// Asked again only once the tab comes back: a page kept open by its unsaved input would
			// otherwise ask with every answer whether to discard it.
			loggedOut = answer.loggedOut;
			known = syncs;
			lastAnswer = new Date();
			failures = 0;
			cameBack = false;
			if (stale) loadedAt = Date.now();
			await answered(syncs, stale);
		} else if (++failures === FAILURES_TO_REPORT) unanswered(lastAnswer);
		asking = false;
		askNext();
	};

	const visibilityChanged = () => {
		clearTimeout(timer);
		if (document.hidden) return;
		cameBack = true;
		loggedOut = false;
		if (!asking) void question();
	};

	document.addEventListener('visibilitychange', visibilityChanged);
	askNext();
	return () => {
		stopped = true;
		clearTimeout(timer);
		document.removeEventListener('visibilitychange', visibilityChanged);
	};
}
