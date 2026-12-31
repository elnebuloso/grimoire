import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '../db/schema';
import * as git from '../sync/git';
import { saveSource, savingChanges, type SourceForm } from './sources';
import { checkAccess, checkSourceAccess } from './source-access';

const repositories = vi.hoisted(() => ({ directory: '' }));

// The form only accepts https; the server at `https://git.example/` is a local bare repository.
vi.mock('../sync/git', async (original) => {
	const actual = await original<typeof git>();
	return {
		...actual,
		checkRemote: vi.fn((remote: git.GitRemote, ...rest: [string, number?]) =>
			actual.checkRemote(
				{
					...remote,
					url: remote.url.replace('https://git.example/', `file://${repositories.directory}/`)
				},
				...rest
			)
		),
		remotePathExists: vi.fn((remote: git.GitRemote, ...rest: [string, string, number]) =>
			actual.remotePathExists(
				{
					...remote,
					url: remote.url.replace('https://git.example/', `file://${repositories.directory}/`)
				},
				...rest
			)
		),
		remoteMarkdownFiles: vi.fn((remote: git.GitRemote, ...rest: [string, string, number]) =>
			actual.remoteMarkdownFiles(
				{
					...remote,
					url: remote.url.replace('https://git.example/', `file://${repositories.directory}/`)
				},
				...rest
			)
		),
		redirectTarget: vi.fn(actual.redirectTarget)
	};
});

const KEY = Buffer.alloc(32, 7);
const LOCAL = { allowedHosts: [], proxy: false, allowLocal: true };
let directory: string;
const url = 'https://git.example/docs.git';
let db: DatabaseSync;

function form(changes: Partial<SourceForm> = {}): SourceForm {
	return {
		name: 'Docs',
		description: '',
		gitUrl: url,
		docsUrl: '',
		branch: 'main',
		path: 'docs/',
		exclusions: '',
		schedule: '',
		paused: false,
		visibility: 'internal',
		username: 'deploy',
		token: '',
		removeToken: false,
		...changes
	};
}

beforeAll(() => {
	directory = mkdtempSync(join(tmpdir(), 'grimoire-access-'));
	const work = join(directory, 'work');
	const run = (...args: string[]) => execFileSync('git', args, { cwd: work });
	execFileSync('git', ['init', '--quiet', '--initial-branch=main', work]);
	mkdirSync(join(work, 'docs'));
	writeFileSync(join(work, 'docs', 'index.md'), '# Docs\n');
	mkdirSync(join(work, 'docs', 'drafts'));
	writeFileSync(join(work, 'docs', 'drafts', 'ü.md'), '# Draft\n');
	writeFileSync(join(work, 'docs', 'logo.svg'), '<svg/>');
	writeFileSync(join(work, 'README.md'), '# Platform\n');
	run('add', '.');
	run('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '--quiet', '-m', 'x');
	execFileSync('git', ['clone', '--quiet', '--bare', work, join(directory, 'docs.git')]);
	repositories.directory = directory;
});

afterAll(() => rmSync(directory, { recursive: true, force: true }));

beforeEach(() => {
	db = openDatabase(':memory:');
	vi.mocked(git.checkRemote).mockClear();
});

/** A stored source as saving would leave it; `saveSource` itself never asks the Git server. */
function storedSource(token = 'glpat-stored') {
	const source = saveSource(db, KEY, undefined, form({ token }), savingChanges(undefined, form()));
	if (source === 'not-found') throw new Error('source not saved');
	return source.id;
}

describe('checkAccess counting pages', () => {
	it.each([
		['docs/', '', 2],
		['./docs', 'docs/drafts/**', 1],
		['', '', 3],
		['', '**/*.md', 0]
	])('counts the Markdown files of path "%s" without "%s"', async (path, exclusions, pages) => {
		expect(
			await checkAccess(KEY, undefined, form({ path, exclusions }), LOCAL, true)
		).toMatchObject({ pages });
	});

	it.each(['guides', 'README.md'])('refuses %s, which is no directory', async (path) => {
		expect(await checkAccess(KEY, undefined, form({ path }), LOCAL, true)).toMatchObject({
			field: 'path'
		});
	});
});

describe('checkSourceAccess', () => {
	it('reports the branch and its commit when the repository can be read', async () => {
		expect(await checkSourceAccess(db, KEY, undefined, form(), LOCAL)).toEqual({
			message: expect.stringMatching(/^Reachable: branch main is at commit [0-9a-f]{12}\.$/)
		});
	});

	it.each([
		[{ path: '' }, 'the whole repository'],
		[{ path: './docs' }, 'a path written with ./']
	])('reports a path that exists, %j for %s', async (changes) => {
		expect(await checkSourceAccess(db, KEY, undefined, form(changes), LOCAL)).toMatchObject({
			message: expect.stringMatching(/^Reachable/)
		});
	});

	it.each([
		[{ path: 'guides' }, 'The path guides does not exist on branch main.'],
		[{ path: 'README.md' }, 'The path README.md does not exist on branch main.']
	])('names a path the branch does not have as a directory, %j', async (changes, error) => {
		expect(await checkSourceAccess(db, KEY, undefined, form(changes), LOCAL)).toEqual({
			error,
			field: 'path'
		});
	});

	it.each([
		[{ branch: 'develop' }, 'The repository has no branch develop.', 'branch'],
		[
			{ gitUrl: 'https://git.example/nowhere.git' },
			'Access refused, or there is no repository at this URL. Check the Git URL.',
			'gitUrl'
		],
		[
			{ gitUrl: 'https://git.example/nowhere.git', token: 'glpat-new' },
			'Access refused, or there is no repository at this URL.',
			'token'
		]
	])('says why it cannot read %j', async (changes, message, field) => {
		const result = await checkSourceAccess(db, KEY, undefined, form(changes), LOCAL);

		expect(result).toEqual({ error: expect.stringContaining(message), field });
	});

	it('uses the stored token unless a new one is entered or its removal is asked for', async () => {
		const id = storedSource();
		const tokenUsed = () => vi.mocked(git.checkRemote).mock.lastCall?.[0].token;

		await checkSourceAccess(db, KEY, id, form(), LOCAL);
		expect(tokenUsed()).toBe('glpat-stored');
		await checkSourceAccess(db, KEY, id, form({ token: 'glpat-new' }), LOCAL);
		expect(tokenUsed()).toBe('glpat-new');
		await checkSourceAccess(db, KEY, id, form({ removeToken: true }), LOCAL);
		expect(tokenUsed()).toBeUndefined();
	});

	describe('when the stored token was encrypted with another key', () => {
		const otherKey = Buffer.alloc(32, 8);

		it('reads the source with a newly entered token', async () => {
			const id = storedSource();

			const result = await checkSourceAccess(db, otherKey, id, form({ token: 'glpat-new' }), LOCAL);

			expect(result).toEqual({ message: expect.stringContaining('Reachable') });
			expect(vi.mocked(git.checkRemote).mock.lastCall?.[0].token).toBe('glpat-new');
		});

		it('asks for the token again instead of failing without a new one', async () => {
			const id = storedSource();

			const result = await checkSourceAccess(db, otherKey, id, form(), LOCAL);

			expect(result).toEqual({
				error: expect.stringContaining('Enter the token again'),
				field: 'token'
			});
			expect(git.checkRemote).not.toHaveBeenCalled();
		});
	});

	it.each([
		['http://git.example/docs.git', 'https'],
		['file:///etc/docs.git', 'https'],
		['https://deploy:secret@git.example/docs.git', 'own fields'],
		['--upload-pack=touch /tmp/pwned', 'Enter the Git URL']
	])('contacts no server for %s, which could not be saved', async (gitUrl, message) => {
		const result = await checkSourceAccess(db, KEY, undefined, form({ gitUrl }), LOCAL);

		expect(result).toEqual({ error: expect.stringContaining(message), field: 'gitUrl' });
		expect(git.checkRemote).not.toHaveBeenCalled();
	});

	it('does not send the stored token to another server', async () => {
		const id = storedSource();

		const result = await checkSourceAccess(
			db,
			KEY,
			id,
			form({ gitUrl: 'https://attacker.example/x' }),
			LOCAL
		);

		expect(result).toEqual({ error: expect.stringContaining('token'), field: 'token' });
		expect(git.checkRemote).not.toHaveBeenCalled();
	});

	it('says that the server may not connect to an internal address', async () => {
		const policy = { allowedHosts: [], proxy: false };

		const result = await checkSourceAccess(
			db,
			KEY,
			undefined,
			form({ gitUrl: 'https://10.0.0.5/docs.git' }),
			policy
		);

		expect(result).toEqual({
			error: expect.stringContaining('may not connect to 10.0.0.5. If it is'),
			field: 'gitUrl'
		});
	});

	describe('a Git server that redirects', () => {
		beforeEach(() => {
			vi.mocked(git.checkRemote).mockResolvedValueOnce({
				status: 'redirected',
				httpStatus: 301,
				detail: 'git ls-remote failed: …'
			});
		});

		it('names the URL to enter when the target lies on the same host', async () => {
			vi.mocked(git.redirectTarget).mockResolvedValueOnce('https://git.example/docs.git');
			expect(
				await checkSourceAccess(
					db,
					KEY,
					undefined,
					form({ gitUrl: 'https://git.example/docs' }),
					LOCAL
				)
			).toEqual({
				error:
					'The Git server redirects this URL to https://git.example/docs.git. Enter that as Git URL, then test or save again.',
				field: 'gitUrl'
			});
		});

		it('says what to do without a target when it cannot name one', async () => {
			vi.mocked(git.redirectTarget).mockRejectedValueOnce(new Error('no answer'));
			expect(await checkSourceAccess(db, KEY, undefined, form(), LOCAL)).toEqual({
				error: expect.stringMatching(
					/^The Git server redirects this URL elsewhere \(HTTP 301\)\. Use the clone URL/
				),
				field: 'gitUrl'
			});
		});
	});
});
