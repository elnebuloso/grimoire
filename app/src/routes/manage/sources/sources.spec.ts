import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { isHttpError, isRedirect, type HttpError } from '@sveltejs/kit';
import { openDatabase } from '#lib/server/db/schema.js';
import { setSourcePaused } from '#lib/server/admin/sources.js';
import { encryptSecret } from '#lib/server/secret-encryption.js';
import { saveSettings } from '#lib/server/settings.js';
import type { RunningSyncs } from '#lib/source-state.js';
import * as sourceList from './+layout.server';
import * as sourcePage from './[id]/[[tab=tab]]/+page.server';
import type { AccessResult } from '#lib/server/admin/source-access.js';

let db: DatabaseSync;
// vi.mock is hoisted above the imports; the mock it returns has to be hoisted with it.
const runningSyncs = vi.hoisted(() => vi.fn((): RunningSyncs => ({})));
const requestSyncInBackground = vi.hoisted(() => vi.fn());
const cancelSync = vi.hoisted(() => vi.fn());

vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
vi.mock('#lib/server/sync/index.js', () => ({
	cancelSync,
	requestSyncInBackground,
	runningSyncs
}));
// The Git server cannot be asked from a test; the check itself is tested against a local repository.
const { checkAccess, checkSourceAccess } = vi.hoisted(() => {
	const reachable = async (): Promise<AccessResult> => ({
		message: 'Reachable: branch main is at commit abc.'
	});
	return { checkAccess: vi.fn(reachable), checkSourceAccess: vi.fn(reachable) };
});
vi.mock('#lib/server/admin/source-access.js', async (original) => ({
	...(await original<object>()),
	checkAccess,
	checkSourceAccess
}));
vi.mock('$app/env/private', () => ({
	ENCRYPTION_KEY: { sourceTokens: Buffer.alloc(32, 7), formSecrets: Buffer.alloc(32, 8) },
	SYNC_SCHEDULE: '*/5 * * * *',
	TZ: 'UTC',
	GIT_ALLOWED_HOSTS: []
}));

const TOKEN = 'glpat-very-secret';
const ADMIN = { id: 1, email: 'admin@example.com', roles: ['admin'] };

function formRequest(fields: Record<string, string>) {
	return new Request('https://grimoire.example/manage/sources', {
		method: 'POST',
		body: new URLSearchParams(fields)
	});
}

/**
 * Runs a handler and returns what it threw, a redirect or an HTTP error, or else its answer, such
 * as that of saving an existing source.
 */
async function thrown(run: () => unknown): Promise<unknown> {
	try {
		return await run();
	} catch (error) {
		return error;
	}
}

async function saveSource(id: string, fields: Record<string, string>) {
	return sourcePage.actions.save({
		request: formRequest(fields),
		params: { id },
		locals: { user: ADMIN }
	} as never);
}

function checkNew(fields: Record<string, string>) {
	return sourcePage.actions.check({
		request: formRequest(fields),
		params: { id: 'new' },
		locals: { user: ADMIN }
	} as never);
}

function syncNow(id: string) {
	return sourcePage.actions.sync({
		params: { id },
		locals: { user: ADMIN },
		url: new URL(`https://grimoire.example/manage/sources/${id}?/sync`)
	} as never);
}

function loadSource(id: string, search = '', tab?: string) {
	const path = `/manage/sources/${id}${tab ? `/${tab}` : ''}`;
	return sourcePage.load({
		params: { id, tab },
		locals: { user: ADMIN },
		url: new URL(`https://grimoire.example${path}${search}`)
	} as never);
}

const SOURCE = {
	name: 'Auth Service',
	gitUrl: 'https://gitlab.example.com/platform/auth.git',
	branch: 'main',
	path: 'docs/',
	exclusions: '',
	schedule: '',
	username: 'deploy',
	token: TOKEN
};

beforeEach(() => {
	db = openDatabase(':memory:');
	db.exec(`INSERT INTO users (id, email, password_hash) VALUES (1, 'admin@example.com', 'hash');
		INSERT INTO user_roles VALUES (1, 'admin');`);
	requestSyncInBackground.mockClear();
	checkAccess.mockClear();
	checkSourceAccess.mockClear();
});

describe('source page', () => {
	it('loads the page list on the Pages tab only, the totals on the Status tab', async () => {
		await thrown(() => saveSource('new', SOURCE));
		const pageId = db
			.prepare(
				`INSERT INTO pages (source_id, file, title, content) VALUES (1, 'deploy.md', 'Deploy', '')`
			)
			.run().lastInsertRowid;
		db.prepare(
			`INSERT INTO snippets (page_id, position, title_path, content, tokens)
			VALUES (?, 0, '["Deploy"]', 'Rollback.', 12)`
		).run(pageId);

		expect(loadSource('1')).toMatchObject({
			status: { pages: [], totals: { pages: 1, snippets: 1, tokens: 12 } }
		});
		expect(loadSource('1', '', 'pages')).toMatchObject({
			status: { pages: [{ file: 'deploy.md', snippets: 1, tokens: 12 }] }
		});
	});

	it('creates a source, requests a forced sync and redirects to its page', async () => {
		const result = await thrown(() => saveSource('new', SOURCE));

		expect(isRedirect(result) && [result.status, result.location]).toEqual([
			303,
			'/manage/sources/1'
		]);
		expect(requestSyncInBackground).toHaveBeenCalledExactlyOnceWith(1, {
			force: true,
			fresh: true
		});
	});

	it('never puts the token into page data', async () => {
		await thrown(() => saveSource('new', SOURCE));

		const data = [loadSource('1'), await saveSource('new', SOURCE)];

		expect(data[0]).toMatchObject({ source: { username: 'deploy', hasToken: true } });
		expect(data[1]).toMatchObject({ status: 400 });
		const stored = db.prepare('SELECT encrypted_token FROM sources').get() as {
			encrypted_token: string;
		};
		for (const page of data) {
			expect(JSON.stringify(page)).not.toContain(TOKEN);
			expect(JSON.stringify(page)).not.toContain(stored.encrypted_token);
		}
	});

	it('sends a rejected Git URL back without its credentials', async () => {
		const result = await saveSource('new', {
			...SOURCE,
			gitUrl: 'https://user:hunter2@gitlab.example.com/a.git'
		});

		expect(result).toMatchObject({
			status: 400,
			data: { values: { gitUrl: 'https://gitlab.example.com/a.git' } }
		});
	});

	it.each(['git@gitlab.example.com:platform/auth.git', 'ssh://git@gitlab.example.com/auth.git'])(
		'says at the Git URL that %s needs https://',
		async (gitUrl) => {
			expect(await saveSource('new', { ...SOURCE, gitUrl })).toMatchObject({
				status: 400,
				data: { error: expect.stringMatching(/SSH.*https:\/\//), field: 'gitUrl' }
			});
		}
	);

	it('answers 404 on every tab, and says that the source is gone only where the address may have named one', async () => {
		for (const [id, tab, gone] of [
			['2', undefined, 'source'],
			['2', 'settings', 'source'],
			['abc', undefined, undefined],
			['0', undefined, undefined],
			['new', 'pages', undefined]
		] as const) {
			const result = await thrown(() => loadSource(id, '', tab));

			expect(isHttpError(result, 404)).toBe(true);
			expect((result as HttpError).body.gone).toBe(gone);
		}
	});

	it.each(['save', 'test', 'sync', 'cancel', 'pause', 'checkSlug', 'slug', 'delete'] as const)(
		'says that the source is gone to the action %s',
		async (action) => {
			const result = await thrown(() =>
				sourcePage.actions[action]({
					request: formRequest(SOURCE),
					params: { id: '2' },
					locals: { user: ADMIN },
					url: new URL('https://grimoire.example/manage/sources/2')
				} as never)
			);

			expect(isHttpError(result, 404)).toBe(true);
			expect((result as HttpError).body.gone).toBe('source');
		}
	);

	it('saves the description trimmed', async () => {
		await thrown(() => saveSource('new', { ...SOURCE, description: ' Login and sessions ' }));

		expect(loadSource('1')).toMatchObject({ source: { description: 'Login and sessions' } });
	});

	it('refuses a second source whose name gives a slug another source has', async () => {
		await thrown(() => saveSource('new', SOURCE));

		expect(await saveSource('new', { ...SOURCE, name: 'auth service' })).toMatchObject({
			status: 400,
			data: { error: 'A source with the slug "auth-service" already exists.' }
		});
	});

	it('syncs a paused source now while it stays paused', async () => {
		await thrown(() => saveSource('new', SOURCE));
		setSourcePaused(db, 1, true);
		requestSyncInBackground.mockClear();
		expect(loadSource('1')).toMatchObject({ source: { paused: true }, nextCheck: undefined });

		await thrown(() => syncNow('1'));

		expect(requestSyncInBackground).toHaveBeenCalledExactlyOnceWith(1, { force: true });
		expect(loadSource('1')).toMatchObject({ source: { paused: true } });
	});

	it('cancels the sync of a source, and says so once it is the latest run', async () => {
		await thrown(() => saveSource('new', SOURCE));
		expect(loadSource('1')).toMatchObject({ status: { cancelled: false } });
		cancelSync.mockImplementationOnce(async () =>
			db.exec(`INSERT INTO sync_runs (source_id, started_at, finished_at, outcome)
				VALUES (1, '2026-11-05T13:00:00.000Z', '2026-11-05T13:00:00.000Z', 'cancelled')`)
		);

		const answer = await thrown(() =>
			sourcePage.actions.cancel({
				params: { id: '1' },
				locals: { user: ADMIN },
				url: new URL('https://grimoire.example/manage/sources/1?/cancel')
			} as never)
		);

		expect(answer).toMatchObject({ status: 303, location: '/manage/sources/1' });
		expect(cancelSync).toHaveBeenCalledExactlyOnceWith(1);
		expect(loadSource('1')).toMatchObject({ status: { cancelled: true, error: null } });
	});

	it('saves a source without syncing it while all syncs are paused, and syncs it now', async () => {
		saveSettings(db, { syncsPaused: true });

		await thrown(() => saveSource('new', SOURCE));
		expect(requestSyncInBackground).not.toHaveBeenCalled();
		expect(loadSource('1')).toMatchObject({
			source: { paused: false },
			syncsPaused: true,
			nextCheck: undefined
		});

		await thrown(() => syncNow('1'));
		expect(requestSyncInBackground).toHaveBeenCalledExactlyOnceWith(1, { force: true });
	});

	it('checks a saved source for a new commit when nothing the index depends on changed', async () => {
		await thrown(() => saveSource('new', SOURCE));
		requestSyncInBackground.mockClear();

		// Saved settings stay in view; only a check for a new commit started, no sync to announce.
		expect(await saveSource('1', SOURCE)).toEqual({ saved: true, reindexing: false });

		// The form sends the token again, which counts as changed access.
		expect(requestSyncInBackground).toHaveBeenCalledExactlyOnceWith(1, {
			force: false,
			fresh: true
		});
	});

	it.each([true, false])(
		'keeps paused at %s when saved, whatever the form says',
		async (paused) => {
			await thrown(() => saveSource('new', SOURCE));
			setSourcePaused(db, 1, paused);
			requestSyncInBackground.mockClear();

			// A page loaded before an update may still send the former checkbox.
			for (const sent of [{}, { paused: 'on' }] as Record<string, string>[]) {
				const answer = await saveSource('1', { ...SOURCE, path: 'guides', ...sent });
				expect(answer).toMatchObject({ saved: true });
				expect(loadSource('1')).toMatchObject({ source: { paused } });
			}

			expect(requestSyncInBackground).toHaveBeenCalledTimes(paused ? 0 : 2);
		}
	);

	it('starts no sync for a source paused while the Git server was asked', async () => {
		await thrown(() => saveSource('new', SOURCE));
		requestSyncInBackground.mockClear();
		checkAccess.mockImplementationOnce(async () => {
			setSourcePaused(db, 1, true);
			return { message: 'Reachable: branch main is at commit abc.' };
		});

		const answer = await saveSource('1', { ...SOURCE, branch: 'release' });

		expect(answer).toEqual({ saved: true, reindexing: false });
		expect(loadSource('1')).toMatchObject({ source: { paused: true } });
		expect(requestSyncInBackground).not.toHaveBeenCalled();
	});

	it('pauses a source and resumes it with a check for a new commit', async () => {
		await thrown(() => saveSource('new', SOURCE));
		requestSyncInBackground.mockClear();
		const pause = (fields: Record<string, string>) =>
			sourcePage.actions.pause({ request: formRequest(fields), params: { id: '1' } } as never);

		expect(await pause({ paused: 'on' })).toEqual({ paused: true });
		expect(loadSource('1')).toMatchObject({ source: { paused: true } });
		expect(requestSyncInBackground).not.toHaveBeenCalled();

		expect(await pause({ other: '' })).toEqual({ paused: false });
		expect(loadSource('1')).toMatchObject({ source: { paused: false } });
		expect(requestSyncInBackground).toHaveBeenCalledExactlyOnceWith(1, { force: false });
	});

	it('forces a sync on save only when the index changes or the last sync failed', async () => {
		await thrown(() => saveSource('new', SOURCE));
		let fields: Record<string, string> = { ...SOURCE, token: '' };
		const forcedAfter = async (change: Record<string, string>) => {
			fields = { ...fields, ...change };
			requestSyncInBackground.mockClear();
			await thrown(() => saveSource('1', fields));
			return requestSyncInBackground.mock.calls[0][1].force;
		};

		expect(await forcedAfter({ name: 'Login', description: 'Sign-in', visibility: 'public' })).toBe(
			false
		);
		expect(await forcedAfter({ gitUrl: 'https://gitlab.example.com/platform/login.git' })).toBe(
			true
		);
		expect(await forcedAfter({ branch: 'develop' })).toBe(true);
		expect(await forcedAfter({ path: 'site/' })).toBe(true);
		expect(await forcedAfter({ exclusions: 'drafts/**' })).toBe(true);
		expect(await forcedAfter({ schedule: '0 2 * * *' })).toBe(false);

		db.prepare('UPDATE sources SET error = \'branch "develop" not found\' WHERE id = 1').run();
		expect(await forcedAfter({})).toBe(true);
		// A new token gets a run of its own, as a running one still uses the old token.
		requestSyncInBackground.mockClear();
		db.prepare('UPDATE sources SET error = NULL WHERE id = 1').run();
		await thrown(() => saveSource('1', { ...fields, token: 'glpat-new-token' }));
		expect(requestSyncInBackground).toHaveBeenCalledExactlyOnceWith(1, {
			force: false,
			fresh: true
		});
		// The answer tells the page what to say.
		expect(await saveSource('1', { ...fields, path: 'handbook/' })).toEqual({
			saved: true,
			reindexing: true
		});
	});

	it('changes the slug of a source, even a paused one, without syncing it again', async () => {
		await thrown(() => saveSource('new', SOURCE));
		setSourcePaused(db, 1, true);
		requestSyncInBackground.mockClear();
		requestSyncInBackground.mockClear();
		const result = await sourcePage.actions.slug({
			request: formRequest({ slug: 'login', confirmation: 'auth-service' }),
			params: { id: '1' },
			locals: { user: ADMIN }
		} as never);

		expect(result).toEqual({ slugChanged: true });
		expect(loadSource('1')).toMatchObject({ source: { slug: 'login', paused: true } });
		expect(requestSyncInBackground).not.toHaveBeenCalled();
	});

	it('checks a new slug without changing it', async () => {
		await thrown(() => saveSource('new', SOURCE));
		await thrown(() => saveSource('new', { ...SOURCE, name: 'Billing', path: 'billing/' }));
		const check = (slug: string) =>
			sourcePage.actions.checkSlug({
				request: formRequest({ slug }),
				params: { id: '1' },
				locals: { user: ADMIN }
			} as never);

		expect(await check('billing')).toMatchObject({
			status: 400,
			data: { error: 'The slug "billing" is taken.', field: 'slug' }
		});
		expect(await check('login')).toEqual({ slugFree: true });
		expect(loadSource('1')).toMatchObject({ source: { slug: 'auth-service' } });
	});

	it('saves the documentation URL and keeps the entered values when it is invalid', async () => {
		await thrown(() => saveSource('new', { ...SOURCE, docsUrl: 'https://docs.example.com/auth/' }));
		expect(loadSource('1')).toMatchObject({
			source: { docsUrl: 'https://docs.example.com/auth/' }
		});

		const result = await saveSource('1', { ...SOURCE, docsUrl: 'javascript:alert(1)' });

		expect(result).toMatchObject({
			status: 400,
			data: {
				error: expect.stringContaining('web address'),
				values: { docsUrl: 'javascript:alert(1)' }
			}
		});
		expect(loadSource('1')).toMatchObject({
			source: { docsUrl: 'https://docs.example.com/auth/' }
		});
	});

	it('saves nothing when the repository cannot be reached, and shows why', async () => {
		checkAccess.mockResolvedValueOnce({ error: 'Access refused.' });

		const result = await saveSource('new', SOURCE);

		expect(result).toMatchObject({ status: 400, data: { error: 'Access refused.' } });
		expect(db.prepare('SELECT count(*) AS n FROM sources').get()).toEqual({ n: 0 });
		expect(requestSyncInBackground).not.toHaveBeenCalled();
	});

	it('asks the Git server again only when the URL, branch, path, exclusions, username or token change', async () => {
		await thrown(() => saveSource('new', SOURCE));
		checkAccess.mockClear();

		await thrown(() =>
			saveSource('1', {
				...SOURCE,
				token: '',
				name: 'Login',
				path: 'docs/',
				schedule: '0 2 * * *'
			})
		);
		expect(checkAccess).not.toHaveBeenCalled();

		await thrown(() => saveSource('1', { ...SOURCE, token: '', path: 'site' }));
		expect(checkAccess).toHaveBeenCalledOnce();

		await thrown(() => saveSource('1', { ...SOURCE, token: '', path: 'site', branch: 'develop' }));
		expect(checkAccess).toHaveBeenCalledTimes(2);
	});

	describe('left without a page', () => {
		const saved = { ...SOURCE, token: '' };
		beforeEach(async () => {
			await thrown(() => saveSource('new', SOURCE));
			checkAccess.mockClear();
		});

		it.each([
			{ exclusions: '**' },
			{ path: 'site' },
			{ branch: 'develop' },
			{ gitUrl: 'https://gitlab.example.com/platform/login.git' }
		])('says so before it saves %j, and saves it once confirmed', async (change) => {
			checkAccess.mockResolvedValueOnce({ message: 'Reachable', pages: 0 });
			expect(await saveSource('1', { ...saved, ...change })).toMatchObject({
				status: 400,
				data: { error: expect.stringContaining('leave none'), field: 'confirmEmpty' }
			});
			expect(checkAccess.mock.lastCall).toHaveProperty('4', true);
			expect(loadSource('1')).toMatchObject({ source: { path: 'docs', exclusions: [] } });

			expect(await saveSource('1', { ...saved, ...change, confirmEmpty: 'on' })).toMatchObject({
				saved: true
			});
		});

		it('saves changed exclusions as before when the pages cannot be counted', async () => {
			checkAccess.mockResolvedValueOnce({ error: 'Not reachable.', field: 'gitUrl' });
			expect(await saveSource('1', { ...saved, exclusions: '**' })).toMatchObject({ saved: true });
			expect(checkAccess).toHaveBeenCalledOnce();
		});

		it('refuses a whole repository only for what a save without the count asks', async () => {
			checkAccess.mockResolvedValueOnce({ error: 'git clone failed', field: 'gitUrl' });
			expect(await saveSource('1', { ...saved, path: '' })).toMatchObject({ saved: true });
			expect(checkAccess.mock.lastCall).toHaveProperty('4', false);
		});
	});

	it('saves nothing when the path is missing, and shows why at the path field', async () => {
		await thrown(() => saveSource('new', SOURCE));
		checkAccess.mockResolvedValueOnce({
			error: 'The path site does not exist on branch main.',
			field: 'path'
		});

		expect(await saveSource('1', { ...SOURCE, token: '', path: 'site' })).toMatchObject({
			status: 400,
			data: { error: 'The path site does not exist on branch main.', field: 'path' }
		});
		expect(db.prepare('SELECT path FROM sources').get()).toEqual({ path: 'docs' });
	});

	it('answers 404 when the source is deleted while the Git server is asked', async () => {
		await thrown(() => saveSource('new', SOURCE));
		checkAccess.mockImplementationOnce(async () => {
			db.prepare('DELETE FROM sources').run();
			return { message: 'Reachable: branch develop is at commit abc.' };
		});

		const result = await thrown(() => saveSource('1', { ...SOURCE, branch: 'develop' }));

		expect(isHttpError(result, 404) && result.body.gone).toBe('source');
	});

	it('tests the connection and keeps an entered token, only encrypted', async () => {
		const result = (await sourcePage.actions.test({
			request: formRequest(SOURCE),
			params: { id: 'new' },
			locals: { user: ADMIN }
		} as never)) as { access: unknown; values: { encryptedToken: string } };

		expect(result.access).toEqual({ message: 'Reachable: branch main is at commit abc.' });
		expect(checkSourceAccess).toHaveBeenCalledWith(
			db,
			expect.any(Buffer),
			undefined,
			expect.objectContaining({ token: TOKEN }),
			// Without `proxy`: it follows the proxy variables of the machine the test runs on.
			expect.objectContaining({ allowedHosts: [] })
		);
		expect(JSON.stringify(result)).not.toContain(TOKEN);
		expect(result.values.encryptedToken).not.toBe('');

		await thrown(() =>
			saveSource('new', { ...SOURCE, token: '', encryptedToken: result.values.encryptedToken })
		);
		const stored = db.prepare('SELECT encrypted_token FROM sources').get() as {
			encrypted_token: string;
		};
		expect(stored.encrypted_token).not.toBeNull();
	});

	async function carriedToken(sourceId: string, token: string) {
		const result = (await sourcePage.actions.test({
			request: formRequest({ ...SOURCE, token }),
			params: { id: sourceId },
			locals: { user: ADMIN }
		} as never)) as { values: { encryptedToken: string } };
		return result.values.encryptedToken;
	}

	function storedToken() {
		return (db.prepare('SELECT encrypted_token FROM sources').get() as { encrypted_token: string })
			.encrypted_token;
	}

	it('discards an entered token on a new source', async () => {
		const encryptedToken = await carriedToken('new', TOKEN);

		await thrown(() =>
			saveSource('new', { ...SOURCE, token: '', encryptedToken, discardToken: 'on' })
		);

		expect(storedToken()).toBeNull();
	});

	it('discards an entered token without removing the stored one', async () => {
		await thrown(() => saveSource('new', SOURCE));
		const stored = storedToken();
		const encryptedToken = await carriedToken('1', 'glpat-typo');

		await thrown(() =>
			saveSource('1', { ...SOURCE, token: '', encryptedToken, discardToken: 'on' })
		);

		expect(storedToken()).toBe(stored);
	});

	it('answers a changed carried token with 400 instead of failing', async () => {
		const fields = { ...SOURCE, token: '', encryptedToken: 'tampered' };
		const tested = await sourcePage.actions.test({
			request: formRequest(fields),
			params: { id: 'new' },
			locals: { user: ADMIN }
		} as never);
		const saved = await saveSource('new', fields);

		for (const result of [tested, saved]) {
			expect(result).toMatchObject({
				status: 400,
				data: { error: 'The entered access token could not be read back. Enter it again.' }
			});
		}
		expect(checkSourceAccess).not.toHaveBeenCalled();
		expect(checkAccess).not.toHaveBeenCalled();
		expect(db.prepare('SELECT COUNT(*) AS n FROM sources').get()).toEqual({ n: 0 });
	});

	it('queues a forced sync now without waiting for it, and shows it pending', async () => {
		await thrown(() => saveSource('new', SOURCE));
		requestSyncInBackground.mockClear();

		const result = await thrown(() => syncNow('1'));
		runningSyncs.mockReturnValueOnce({ 1: null });

		expect(requestSyncInBackground).toHaveBeenCalledExactlyOnceWith(1, { force: true });
		expect(isRedirect(result) && result.location).toBe('/manage/sources/1');
		expect(loadSource('1')).toMatchObject({ syncs: { 1: null } });
	});

	it('shows the status and the preview of a page the query names', async () => {
		await thrown(() => saveSource('new', SOURCE));
		const page = db
			.prepare(
				`INSERT INTO pages (source_id, file, title, content) VALUES (1, 'deploy.md', 'Deploy', '')`
			)
			.run().lastInsertRowid;
		db.prepare(
			`INSERT INTO snippets (page_id, position, title_path, content, tokens)
			VALUES (?, 0, '["Deploy"]', 'Run make deploy.', 4)`
		).run(page);

		// A link from before the sub pages leads to the preview on Pages.
		const old = await thrown(() => loadSource('1', '?preview=deploy.md'));
		expect(isRedirect(old) && old.location).toBe('/manage/sources/1/pages?preview=deploy.md');

		const data = loadSource('1', '?preview=deploy.md', 'pages');

		expect(data).toMatchObject({
			status: { totals: { pages: 1, snippets: 1, tokens: 4 } },
			preview: {
				file: 'deploy.md',
				snippets: [{ tokens: 4, markdown: expect.stringContaining('Run make deploy.') }]
			}
		});
		expect(loadSource('1')).toMatchObject({ preview: undefined });
	});

	const deleteSource = (confirmation: string) =>
		sourcePage.actions.delete({
			request: formRequest({ confirmation }),
			params: { id: '1' },
			locals: { user: ADMIN }
		} as never);

	it('deletes the source once its slug is typed, and redirects to the source list', async () => {
		await thrown(() => saveSource('new', SOURCE));
		const result = await thrown(() => deleteSource('auth-service'));

		expect(isRedirect(result) && result.location).toBe('/manage/sources');
		expect(db.prepare('SELECT count(*) AS n FROM sources').get()).toEqual({ n: 0 });
	});

	it('keeps the source when another slug is typed', async () => {
		await thrown(() => saveSource('new', SOURCE));

		expect(await deleteSource('auth')).toMatchObject({
			status: 400,
			data: { error: 'Type the current slug auth-service to confirm.' }
		});
		expect(db.prepare('SELECT count(*) AS n FROM sources').get()).toEqual({ n: 1 });
	});
});

describe('the first step of a new source', () => {
	const first = { ...SOURCE, name: '', suggestedName: '' };

	it('reports the pages, suggests a name and carries the token only encrypted', async () => {
		checkAccess.mockResolvedValueOnce({ message: 'Reachable', pages: 42 });
		const result = await checkNew(first);
		expect(result).toMatchObject({
			found: { pages: 42, wholeRepository: false, name: 'Auth' },
			values: { name: 'Auth', path: 'docs/', encryptedToken: expect.stringMatching(/.+/) }
		});
		expect(result).not.toHaveProperty('error');
		expect(JSON.stringify(result)).not.toContain(TOKEN);
		expect(db.prepare('SELECT count(*) AS n FROM sources').get()).toEqual({ n: 0 });
	});

	it('suggests again for another repository, but keeps a name that was typed', async () => {
		const other = { ...first, gitUrl: 'https://gitlab.example.com/platform/billing.git' };
		expect(await checkNew({ ...other, name: 'Auth', suggestedName: 'Auth' })).toMatchObject({
			values: { name: 'Billing' }
		});
		expect(await checkNew({ ...other, name: 'Mine', suggestedName: 'Auth' })).toMatchObject({
			values: { name: 'Mine' }
		});
	});

	it.each([
		[{ gitUrl: 'git@gitlab.example.com:a.git' }, 'gitUrl'],
		[{ branch: '' }, 'branch'],
		[{ path: '../docs' }, 'path']
	])('refuses %j at its field', async (changes, field) => {
		expect(await checkNew({ ...first, ...changes })).toMatchObject({
			status: 400,
			data: { field }
		});
	});

	it('passes on what the Git server refused', async () => {
		checkAccess.mockResolvedValueOnce({ error: 'No branch main.', field: 'branch' });
		expect(await checkNew(first)).toMatchObject({ status: 400, data: { field: 'branch' } });
	});
});

describe('duplicate sources', () => {
	// `docs/` written as `./docs` and the URL in other case still match.
	beforeEach(async () => {
		await thrown(() => saveSource('new', SOURCE));
	});

	function sourceCount(): number {
		return (db.prepare('SELECT count(*) AS n FROM sources').get() as { n: number }).n;
	}

	const duplicate = {
		...SOURCE,
		name: 'Auth next',
		gitUrl: 'https://GitLab.example.com/platform/Auth',
		branch: 'release-2',
		path: './docs'
	};

	it('refuses a duplicate on another branch before asking the Git server, and names it', async () => {
		expect(await saveSource('new', duplicate)).toMatchObject({
			status: 400,
			data: { error: expect.stringContaining('"Auth Service"') }
		});
		expect(sourceCount()).toBe(1);
		expect(checkAccess).toHaveBeenCalledTimes(1);
	});

	it('refuses to change the path of a source into a duplicate', async () => {
		await thrown(() => saveSource('new', { ...SOURCE, name: 'Auth API', path: 'api' }));
		expect(await saveSource('2', { ...SOURCE, name: 'Auth API', path: 'docs' })).toMatchObject({
			status: 400,
			data: { error: expect.stringContaining('"Auth Service"') }
		});
		expect(db.prepare('SELECT path FROM sources WHERE id = 2').get()).toEqual({ path: 'api' });
	});

	it('keeps an existing duplicate editable while its Git URL and path stay', async () => {
		db.exec(`INSERT INTO sources (id, slug, name, git_url, branch, path)
			VALUES (2, 'auth-old', 'Auth old', 'https://gitlab.example.com/platform/auth.git', 'main', 'docs')`);
		const saved = await saveSource('2', { ...SOURCE, name: 'Auth renamed', branch: 'release-2' });
		expect(saved).toMatchObject({ saved: true });
		expect(db.prepare('SELECT name, branch FROM sources WHERE id = 2').get()).toEqual({
			name: 'Auth renamed',
			branch: 'release-2'
		});
	});

	it('warns on an overlap and saves it only once confirmed', async () => {
		const inner = { ...SOURCE, name: 'Auth API', path: 'docs/api' };
		expect(await saveSource('new', inner)).toMatchObject({
			status: 400,
			data: {
				error: expect.stringContaining('"Auth Service"'),
				field: 'confirmOverlap',
				overlapFixes: [{ source: 'Auth Service', exclusions: ['docs/api/**'] }],
				values: { path: 'docs/api' }
			}
		});
		expect(sourceCount()).toBe(1);

		const saved = await thrown(() => saveSource('new', { ...inner, confirmOverlap: 'on' }));
		expect(isRedirect(saved)).toBe(true);
		expect(sourceCount()).toBe(2);
	});

	it('names every overlap at once', async () => {
		await thrown(() => saveSource('new', { ...SOURCE, name: 'Runbooks', path: 'runbooks' }));
		// A duplicate from before the check, which needs no second line.
		db.exec(`INSERT INTO sources (slug, name, git_url, branch, path)
			VALUES ('runbooks-old', 'Runbooks old', '${SOURCE.gitUrl}', 'main', 'runbooks')`);
		expect(await checkNew({ ...SOURCE, name: '', path: '' })).toMatchObject({
			error: expect.stringContaining('"Auth Service", "Runbooks", "Runbooks old"'),
			overlapFixes: [{ exclusions: ['docs/**', 'runbooks/**'] }],
			found: { wholeRepository: true }
		});
		const resolved = await checkNew({
			...SOURCE,
			name: '',
			path: '',
			exclusions: 'docs/**\nrunbooks/**'
		});
		expect(resolved).toMatchObject({ found: { wholeRepository: true } });
		expect(resolved).not.toHaveProperty('overlapFixes');
	});

	it('counts the pages anew with the exclusions that end an overlap', async () => {
		const entered = { ...SOURCE, name: 'Everything', path: '', exclusions: 'drafts/**' };
		checkAccess.mockResolvedValueOnce({ message: 'Reachable', pages: 0 });
		const checked = await checkNew({ ...entered, addExclusions: 'docs/**\r\ndrafts/**' });
		expect(checked).toMatchObject({
			found: { pages: 0 },
			values: {
				name: 'Everything',
				exclusions: 'drafts/**\ndocs/**',
				encryptedToken: expect.stringMatching(/./)
			}
		});
		expect(checked).not.toHaveProperty('overlapFixes');
		expect(checkAccess).toHaveBeenLastCalledWith(
			expect.anything(),
			undefined,
			expect.objectContaining({ exclusions: 'drafts/**\ndocs/**' }),
			expect.anything(),
			true
		);
	});

	it('refuses a duplicate in the first step, before asking the Git server', async () => {
		checkAccess.mockClear();
		expect(await checkNew(duplicate)).toMatchObject({ status: 400, data: { field: 'path' } });
		expect(checkAccess).not.toHaveBeenCalled();
	});

	it('filters the list by duplicates and overlaps, and names paused syncs', async () => {
		await thrown(() =>
			saveSource('new', { ...SOURCE, name: 'Auth API', path: 'docs/api', confirmOverlap: 'on' })
		);
		await thrown(() => saveSource('new', { ...SOURCE, name: 'Runbooks', path: 'runbooks' }));
		db.exec(`INSERT INTO sources (slug, name, git_url, branch, path)
			VALUES ('auth-copy', 'Auth Copy', '${SOURCE.gitUrl}', 'main', 'docs/api')`);
		saveSettings(db, { syncsPaused: true });
		const load = (search: string) =>
			sourceList.load({
				url: new URL(`https://grimoire.example/manage/sources${search}`)
			} as never) as {
				sources: { rows: { name: string; overlap?: string }[] };
				syncsPaused: boolean;
			};
		const names = (search: string) => load(search).sources.rows.map(({ name }) => name);

		// A duplicate is named before an overlap.
		expect(load('?overlaps=yes').sources.rows).toMatchObject([
			{ name: 'Auth API', overlap: 'duplicate' },
			{ name: 'Auth Copy', overlap: 'duplicate' },
			{ name: 'Auth Service', overlap: 'overlap' }
		]);
		expect(names('?overlaps=no')).toEqual(['Runbooks']);
		expect(load('').syncsPaused).toBe(true);
		// The head of the open source names it on every tab.
		expect(loadSource('1', '', 'settings')).toMatchObject({
			overlaps: [{ overlap: 'overlap' }, { overlap: 'overlap' }]
		});
	});

	it('sees no overlap where the outer source excludes the inner directory', async () => {
		await thrown(() => saveSource('1', { ...SOURCE, exclusions: 'docs/api/**' }));
		const saved = await thrown(() =>
			saveSource('new', { ...SOURCE, name: 'Auth API', path: 'docs/api' })
		);
		expect(isRedirect(saved)).toBe(true);
	});

	it('refuses a save when another one changed the source while the Git server was asked', async () => {
		await thrown(() => saveSource('new', SOURCE));
		checkAccess.mockImplementationOnce(async () => {
			db.exec(`UPDATE sources SET git_url = 'https://github.com/platform/auth.git',
				encrypted_token = 'sealed-for-github' WHERE id = 1`);
			return { message: 'Reachable: branch main is at commit abc.' };
		});

		expect(await saveSource('1', { ...SOURCE, branch: 'release', token: '' })).toMatchObject({
			status: 400,
			data: { error: expect.stringContaining('changed') }
		});
		expect(db.prepare('SELECT git_url AS gitUrl, branch FROM sources WHERE id = 1').get()).toEqual({
			gitUrl: 'https://github.com/platform/auth.git',
			branch: 'main'
		});
	});

	it('saves when only the outcome of a sync changed while the Git server was asked', async () => {
		await thrown(() => saveSource('new', SOURCE));
		checkAccess.mockImplementationOnce(async () => {
			db.exec(`UPDATE sources SET error = 'git ls-remote failed: timeout' WHERE id = 1`);
			return { message: 'Reachable: branch main is at commit abc.' };
		});

		expect(await saveSource('1', { ...SOURCE, branch: 'release', token: '' })).toEqual({
			saved: true,
			reindexing: true
		});
	});

	it('refuses a second new source with the same name created while the Git server was asked', async () => {
		db.exec('DELETE FROM sources');
		checkAccess.mockImplementationOnce(async () => {
			db.exec(`INSERT INTO sources (slug, name, git_url, branch, path)
				VALUES ('auth-service', 'Auth Service', 'https://gitlab.example.com/other/repo.git', 'main', 'guides')`);
			return { message: 'Reachable: branch main is at commit abc.' };
		});

		expect(await saveSource('new', SOURCE)).toMatchObject({ status: 400, data: { field: 'name' } });
		expect(sourceCount()).toBe(1);
	});

	it('refuses a duplicate another save created while the Git server was asked', async () => {
		db.exec('DELETE FROM sources');
		checkAccess.mockImplementationOnce(async () => {
			db.exec(`INSERT INTO sources (slug, name, git_url, branch, path)
				VALUES ('auth-first', 'Auth first', '${SOURCE.gitUrl}', 'main', 'docs')`);
			return { message: 'Reachable: branch main is at commit abc.' };
		});

		expect(await saveSource('new', SOURCE)).toMatchObject({
			status: 400,
			data: { error: expect.stringContaining('"Auth first"') }
		});
		expect(sourceCount()).toBe(1);
	});
});

it('says that the stored token cannot be read, without sending it', async () => {
	await saveSource('new', SOURCE).catch(() => {});
	const loaded = () => loadSource('1', '', 'settings') as unknown as { tokenUnreadable: boolean };
	expect(loaded().tokenUnreadable).toBe(false);

	const foreign = encryptSecret(TOKEN, Buffer.alloc(32, 9));
	db.prepare('UPDATE sources SET encrypted_token = ?').run(foreign);
	expect(loaded().tokenUnreadable).toBe(true);
	expect(JSON.stringify(loaded())).not.toContain(foreign);

	db.exec('UPDATE sources SET encrypted_token = NULL');
	expect(loaded().tokenUnreadable).toBe(false);
});
