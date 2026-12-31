import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import {
	checkConnection,
	ConnectionRefused,
	type CheckedRemote,
	type ConnectionPolicy
} from './connection-policy.ts';
import { SyncFailure, UNRESOLVABLE, type SyncErrorKind } from './failure.ts';
import { killGroup } from './kill-group.ts';
import { redactUrl } from '../redact-url.ts';

// A clone of a large repository over a slow link takes long; a hung server must not block forever.
const GIT_TIMEOUT_MS = 5 * 60 * 1000;
// A check only exchanges a few lines; with many sources one silent server must not hold up the rest.
export const CHECK_TIMEOUT_MS = 30 * 1000;

export interface GitRemote {
	url: string;
	username?: string | null;
	token?: string | null;
	/** Where the server may connect; checked before every call that reaches the remote. */
	policy: ConnectionPolicy;
}

export type RemoteCheck =
	| { status: 'ok'; commit: string }
	| { status: 'no-branch' }
	| { status: 'refused' | 'unreachable'; detail: string }
	/** The Git server answered with a redirect, which Git does not follow. */
	| { status: 'redirected'; httpStatus: number; detail: string }
	/** The server may not connect to `host` at all. */
	| { status: 'forbidden'; host: string; detail: string };

// Git hosts answer a missing repository and missing access alike, so both count as refused.
const REFUSED =
	/authentication failed|refused the username|asks for a username|\b40[134]\b|not found|does not appear to be a git repository/i;
// Git names the URL in its messages, quoted or not, and a path like `/web/404-pages.git` must not
// read as an answer of the server.
const URLS = /'[^']*'|\b[a-z][a-z0-9+.-]*:\/\/\S+/gi;

/** Whether Git's output says the server refused the repository or the credentials. */
export function saysRefused(output: string): boolean {
	return REFUSED.test(output.replace(URLS, ''));
}
// Git wanted to ask for other credentials, which grimoire never lets it do: the server refused
// the ones it got, or wants some.
const CREDENTIALS_ASKED = /could not read (username|password) for/i;
// What Git says when it refuses a redirect; it does not name the target.
const REDIRECT_REFUSED = /returned error: (30[1278])\b/;
const REDIRECT_REASON = /redirects this URL elsewhere \(HTTP (\d{3})\)/;

/** Whether the remote answers and has `branch`; nothing is downloaded. */
export async function checkRemote(
	remote: GitRemote,
	branch: string,
	timeoutMs = CHECK_TIMEOUT_MS,
	signal?: AbortSignal
): Promise<RemoteCheck> {
	let output: string;
	try {
		const connection = await connect(remote);
		// `--` keeps a URL that starts with `-` from being read as an option such as `--upload-pack`.
		output = await git(
			['ls-remote', '--', connection.url, `refs/heads/${branch}`],
			connection,
			timeoutMs,
			signal
		);
	} catch (error) {
		const detail = (error as Error).message;
		if (error instanceof ConnectionRefused) {
			return { status: 'forbidden', host: error.host, detail };
		}
		const redirect = REDIRECT_REASON.exec(detail);
		if (redirect) return { status: 'redirected', httpStatus: Number(redirect[1]), detail };
		// The kind git() found, so a check and a sync name the same cause.
		const refused = error instanceof SyncFailure ? error.kind === 'access' : saysRefused(detail);
		return { status: refused ? 'refused' : 'unreachable', detail };
	}
	const commit = output.split('\t')[0].trim();
	return commit ? { status: 'ok', commit } : { status: 'no-branch' };
}

/** Hash of the latest commit of `branch` on the remote; nothing is downloaded. */
export async function remoteCommit(
	remote: GitRemote,
	branch: string,
	timeoutMs = CHECK_TIMEOUT_MS,
	signal?: AbortSignal
): Promise<string> {
	const check = await checkRemote(remote, branch, timeoutMs, signal);
	if (check.status === 'ok') return check.commit;
	if (check.status === 'no-branch') {
		throw new SyncFailure('branch', `branch "${branch}" not found in ${redactUrl(remote.url)}`);
	}
	throw new SyncFailure(checkFailureKind(check), check.detail);
}

function checkFailureKind(check: Exclude<RemoteCheck, { status: 'ok' | 'no-branch' }>) {
	switch (check.status) {
		case 'refused':
			return 'access';
		case 'redirected':
			return 'redirect';
		case 'forbidden':
			return 'forbidden';
		case 'unreachable':
			return UNRESOLVABLE.test(check.detail) ? 'noAddress' : 'unreachable';
	}
}

/**
 * Whether `path` is a directory on `branch`; an empty path is the whole repository. Downloads the
 * tree of the latest commit, no file contents.
 */
export async function remotePathExists(
	remote: GitRemote,
	branch: string,
	path: string,
	timeoutMs: number
): Promise<boolean> {
	const directory = treePath(path);
	if (directory === '') return true;
	return withTree(remote, branch, timeoutMs, (dir) => isDirectory(dir, directory));
}

/**
 * The Markdown files below `path` on `branch`, relative to the repository root; undefined when
 * `path` is no directory there. Downloads the tree of the latest commit, no file contents.
 */
// shortcut: directories linked by a symlink are not followed, as the sync does; count from a
// checkout once a source with linked directories needs the exact number.
export async function remoteMarkdownFiles(
	remote: GitRemote,
	branch: string,
	path: string,
	timeoutMs: number
): Promise<string[] | undefined> {
	const directory = treePath(path);
	return withTree(remote, branch, timeoutMs, async (dir) => {
		if (!(await isDirectory(dir, directory))) return undefined;
		const files = await git(['-C', dir, 'ls-tree', '-r', '-z', '--name-only', `HEAD:${directory}`]);
		return files
			.split('\0')
			.filter((file) => file.endsWith('.md'))
			.map((file) => posix.join(directory, file));
	});
}

/** `path` as Git names it in a tree; empty for the whole repository. */
function treePath(path: string): string {
	const directory = posix.normalize(path.trim() || '.').replace(/\/+$/, '');
	return directory === '.' ? '' : directory;
}

async function isDirectory(dir: string, directory: string): Promise<boolean> {
	const type = await git(['-C', dir, 'cat-file', '-t', `HEAD:${directory}`]).catch(() => '');
	return type.trim() === 'tree';
}

/** Runs `read` on a clone of the latest commit of `branch` that holds its tree only. */
async function withTree<Result>(
	remote: GitRemote,
	branch: string,
	timeoutMs: number,
	read: (dir: string) => Promise<Result>
): Promise<Result> {
	const dir = mkdtempSync(join(tmpdir(), 'grimoire-path-'));
	try {
		const connection = await connect(remote);
		await git(
			[
				'clone',
				'--depth',
				'1',
				'--filter=blob:none',
				'--no-checkout',
				'--branch',
				branch,
				'--',
				connection.url,
				dir
			],
			connection,
			timeoutMs
		);
		return await read(dir);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

/**
 * Shallow, blob-less clone of `branch` into `dir` with only `path` checked out.
 * A path of `.` or empty checks out the whole repository.
 */
export async function sparseClone(
	remote: GitRemote,
	branch: string,
	path: string,
	dir: string,
	signal?: AbortSignal
) {
	const wholeRepository = path === '' || path === '.';
	const sparse = wholeRepository ? [] : ['--sparse'];
	const connection = await connect(remote);
	await git(
		[
			'clone',
			'--depth',
			'1',
			'--filter=blob:none',
			...sparse,
			'--branch',
			branch,
			'--',
			connection.url,
			dir
		],
		connection,
		GIT_TIMEOUT_MS,
		signal
	);
	// Fetches the blobs of `path` lazily, from the URL the clone stored. `--skip-checks` here and
	// below: cone mode refuses a directory named with `*?[]\` otherwise, and escapes them itself.
	if (!wholeRepository) {
		await git(
			['-C', dir, 'sparse-checkout', 'set', '--skip-checks', '--', path],
			await connect(remote),
			GIT_TIMEOUT_MS,
			signal
		);
	}
}

/** Checks out further directories of a sparse clone, fetching their files from the remote. */
export async function addSparseDirectories(remote: GitRemote, dir: string, directories: string[]) {
	await git(
		['-C', dir, 'sparse-checkout', 'add', '--skip-checks', '--', ...directories],
		await connect(remote)
	);
}

export async function headCommit(dir: string): Promise<string> {
	return (await git(['-C', dir, 'rev-parse', 'HEAD'])).trim();
}

/** A remote checked against its policy, with the environment that holds Git to that check. */
interface Connection {
	remote: GitRemote;
	url: string;
	environment: Record<string, string>;
}

async function connect(remote: GitRemote): Promise<Connection> {
	const checked = await checkConnection(remote.url, remote.policy);
	return { remote, url: checked.url, environment: gitEnvironment(remote, checked) };
}

async function git(
	args: string[],
	connection?: Connection,
	timeoutMs = GIT_TIMEOUT_MS,
	signal?: AbortSignal
): Promise<string> {
	signal?.throwIfAborted();
	const command = args[0] === '-C' ? args[2] : args[0];
	const remote = connection?.remote;
	const { stdout, stderr, problem, timedOut } = await runGit(
		args,
		{ ...process.env, ...(connection?.environment ?? gitEnvironment()) },
		timeoutMs,
		signal
	);
	if (problem === undefined) return stdout;
	const output = stderr.trim() || problem;
	let kind: SyncErrorKind = 'unreachable';
	let reason = output;
	if (timedOut) {
		reason = `no answer within ${timeoutMs / 1000} s`;
	} else if (CREDENTIALS_ASKED.test(output)) {
		kind = 'access';
		reason = credentialsProblem(remote);
	} else if (REDIRECT_REFUSED.test(output)) {
		kind = 'redirect';
		reason = redirectProblem(Number(REDIRECT_REFUSED.exec(output)![1]));
	} else if (UNRESOLVABLE.test(output)) {
		kind = 'noAddress';
	} else if (saysRefused(output)) {
		kind = 'access';
	}
	throw new SyncFailure(kind, redact(`git ${command} failed: ${reason}`, remote));
}

/** What a Git call printed, and why it failed; `problem` is undefined when it did not. */
interface GitRun {
	stdout: string;
	stderr: string;
	problem?: string;
	timedOut: boolean;
}

// The file list of a repository with hundreds of thousands of files has to fit.
const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;

/**
 * Runs Git until it ends, `timeoutMs` pass or `signal` aborts. With a signal it gets a process
 * group of its own: killing Git alone leaves the helper that downloads running.
 */
function runGit(
	args: string[],
	env: NodeJS.ProcessEnv,
	timeoutMs: number,
	signal?: AbortSignal
): Promise<GitRun> {
	return new Promise((resolve) => {
		const ownGroup = signal !== undefined;
		const child = spawn('git', args, {
			env,
			stdio: ['ignore', 'pipe', 'pipe'],
			detached: ownGroup
		});
		const printed: Record<'stdout' | 'stderr', Buffer[]> = { stdout: [], stderr: [] };
		let bytes = 0;
		let timedOut = false;
		let stopped: string | undefined;
		const stop = () => {
			if (ownGroup) return killGroup(child.pid);
			// Its helper may live on and would hold these open.
			child.stdout.destroy();
			child.stderr.destroy();
			child.kill();
		};
		const timer = setTimeout(() => {
			timedOut = true;
			stop();
		}, timeoutMs);
		const finish = (problem?: string) => {
			clearTimeout(timer);
			signal?.removeEventListener('abort', stop);
			if (ownGroup) process.off('exit', stop);
			resolve({
				stdout: Buffer.concat(printed.stdout).toString(),
				stderr: Buffer.concat(printed.stderr).toString(),
				problem,
				timedOut
			});
		};
		signal?.addEventListener('abort', stop, { once: true });
		// Its own group no longer gets the signals of the server's.
		if (ownGroup) process.once('exit', stop);
		for (const stream of ['stdout', 'stderr'] as const) {
			child[stream].on('data', (chunk: Buffer) => {
				bytes += chunk.length;
				if (bytes <= MAX_OUTPUT_BYTES) return printed[stream].push(chunk);
				stopped = `more than ${MAX_OUTPUT_BYTES} bytes of output`;
				stop();
			});
		}
		child.once('error', (error) => finish(error.message));
		child.once('close', (code, endedBy) =>
			finish(stopped ?? (code === 0 ? undefined : (endedBy ?? `exit code ${code}`)))
		);
	});
}

function redirectProblem(httpStatus: number): string {
	return `the Git server redirects this URL elsewhere (HTTP ${httpStatus}): use the clone URL of the repository, usually ending in .git; a moved project has a new path`;
}

/**
 * Where the Git server redirects `remote`, when the target lies on the same scheme, host and port;
 * undefined otherwise, or when the server does not redirect. Asks once, at the address the check
 * pins and with the credentials Git would send, and never requests the target: grimoire follows
 * no redirect, it only names one for a person to enter.
 */
export async function redirectTarget(
	remote: GitRemote,
	timeoutMs = CHECK_TIMEOUT_MS
): Promise<string | undefined> {
	const checked = await checkConnection(remote.url, remote.policy);
	if (checked.url.startsWith('file:')) return undefined;
	const base = new URL(checked.url);
	const asked = new URL(`${base.pathname.replace(/\/+$/, '')}/info/refs`, base);
	asked.search = '?service=git-upload-pack';
	const location = await locationHeader(asked, remote, checked, timeoutMs);
	if (!location) return undefined;
	const target = new URL(location, asked);
	if (target.origin !== base.origin) return undefined;
	target.username = '';
	target.password = '';
	target.search = '';
	target.hash = '';
	target.pathname = target.pathname.replace(/\/info\/refs$/, '');
	return target.href;
}

function locationHeader(
	url: URL,
	remote: GitRemote,
	checked: CheckedRemote,
	timeoutMs: number
): Promise<string | undefined> {
	const pinned = checked.pin && pinnedAddress(checked.pin);
	const request = url.protocol === 'https:' ? httpsRequest : httpRequest;
	const caFile = process.env.GIT_SSL_CAINFO;
	return new Promise((resolve, reject) => {
		const outgoing = request(
			url,
			{
				method: 'GET',
				timeout: timeoutMs,
				headers: remote.token ? { Authorization: `Basic ${basicCredentials(remote)}` } : {},
				// The same CA file Git trusts, replacing the defaults as it does for Git.
				...(caFile ? { ca: readFileSync(caFile) } : {}),
				...(pinned
					? {
							lookup: (_host: string, options: { all?: boolean }, callback: PinnedCallback) =>
								options.all
									? callback(null, [pinned])
									: callback(null, pinned.address, pinned.family)
						}
					: {})
			},
			(response) => {
				response.resume();
				const status = response.statusCode ?? 0;
				resolve(status >= 300 && status < 400 ? response.headers.location : undefined);
			}
		);
		outgoing.on('timeout', () => outgoing.destroy(new Error('no answer')));
		outgoing.on('error', reject);
		outgoing.end();
	});
}

type PinnedCallback = (
	error: Error | null,
	address: string | { address: string; family: number }[],
	family?: number
) => void;

// `http.curloptResolve` writes `<host>:<port>:<address>`, an IPv6 address in brackets.
function pinnedAddress(pin: string): { address: string; family: number } {
	const address = pin
		.split(':')
		.slice(2)
		.join(':')
		.replace(/^\[(.*)\]$/, '$1');
	return { address, family: isIP(address) };
}

function credentialsProblem(remote?: GitRemote): string {
	return remote?.token
		? 'the Git server refused the username and token: wrong, expired or revoked, or without access to this repository'
		: 'the Git server asks for a username and token: the repository is private, or there is none at this URL';
}

/**
 * The environment of a Git call: no system or user configuration (an `insteadOf` or `http.proxy`
 * there would change what was checked), no prompt, and for a remote its configuration through
 * `GIT_CONFIG_COUNT`, which also reaches the fetches Git makes lazily later in the same call. The
 * credentials go in as a header scoped to the URL, so they appear neither in the process arguments
 * nor in `.git/config`.
 */
export function gitEnvironment(
	remote?: GitRemote,
	checked?: CheckedRemote
): Record<string, string> {
	const environment: Record<string, string> = {
		GIT_TERMINAL_PROMPT: '0',
		GIT_CONFIG_NOSYSTEM: '1',
		GIT_CONFIG_GLOBAL: '/dev/null'
	};
	if (!remote || !checked) return environment;
	const config: [string, string][] = [['http.followRedirects', 'false']];
	if (checked.pin) config.push(['http.curloptResolve', checked.pin]);
	if (!checked.local) config.push(['protocol.allow', 'never'], ['protocol.https.allow', 'always']);
	if (remote.token) {
		config.push([
			`http.${checked.url}.extraHeader`,
			`Authorization: Basic ${basicCredentials(remote)}`
		]);
	}
	environment.GIT_CONFIG_COUNT = String(config.length);
	config.forEach(([key, value], index) => {
		environment[`GIT_CONFIG_KEY_${index}`] = key;
		environment[`GIT_CONFIG_VALUE_${index}`] = value;
	});
	return environment;
}

/** Removes the token, its encoded header value and credentials embedded in URLs from a message. */
export function redact(message: string, remote?: GitRemote): string {
	let redacted = redactUrl(message);
	if (remote?.token) {
		redacted = redacted.replaceAll(remote.token, '***').replaceAll(basicCredentials(remote), '***');
	}
	return redacted;
}

function basicCredentials(remote: GitRemote): string {
	return Buffer.from(`${remote.username ?? ''}:${remote.token ?? ''}`).toString('base64');
}
