import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { isHttpError, isRedirect } from '@sveltejs/kit';
import { openDatabase } from '#lib/server/db/schema.js';
import { createUser } from '#lib/server/auth/test-user.js';
import { REFRESH_COOKIE } from '#lib/refresh-cookie.js';

let db: DatabaseSync;
let logged: () => string[];

// The real accessor opens the file from the environment, and `hooks.server.ts` would start the
// sync; the handlers get an in-memory database instead.
vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
vi.mock('#lib/server/sync/index.js', () => ({ startSyncPolling: () => {} }));
vi.mock('$app/env/private', () => ({
	DEFAULT_LANGUAGE: '',
	DEFAULT_THEME: 'system',
	MIGRATE_ONLY: false,
	LOG_FORMAT: 'ecs',
	LOG_LEVEL: 'info',
	TZ: 'UTC',
	INSTANCE_TITLE: 'grimoire',
	GRIMOIRE_VERSION: '0.0.0'
}));
vi.mock('#lib/server/mail/index.js', () => ({ mailer: () => undefined }));

const PASSWORD = 'correct horse battery';

type Options = Record<string, unknown>;

function fakeCookies(initial: Record<string, string> = {}) {
	const values = new Map(Object.entries(initial));
	const calls: { name: string; value?: string; options: Options; deleted?: true }[] = [];
	return {
		calls,
		get: (name: string) => values.get(name),
		set(name: string, value: string, options: Options) {
			values.set(name, value);
			calls.push({ name, value, options });
		},
		delete(name: string, options: Options) {
			values.delete(name);
			calls.push({ name, options, deleted: true });
		}
	};
}

function formRequest(path: string, fields: Record<string, string>) {
	return new Request(`https://grimoire.example${path}`, {
		method: 'POST',
		body: new URLSearchParams(fields)
	});
}

/** Runs a handler that ends by throwing a redirect or an HTTP error, and returns what it threw. */
async function thrown(run: () => unknown): Promise<unknown> {
	try {
		await run();
	} catch (error) {
		return error;
	}
	throw new Error('expected the handler to throw');
}

// Setup token, failed logins and whether an admin was seen are module state; each test starts
// with fresh modules.
async function load() {
	vi.resetModules();
	// The fresh auth module logs through the fresh log module.
	logged = (await import('#lib/server/capture-log.js')).captureLog().messages;
	return {
		auth: await import('#lib/server/auth/auth.js'),
		setup: (await import('./setup/+page.server')).actions.create,
		login: (await import('./login/+page.server')).actions.default,
		logout: (await import('./logout/+server')).POST,
		password: (await import('./account/+page.server')).actions.password,
		hooks: await import('../hooks.server'),
		handleAccess: (await import('../hooks.server')).handleAccess
	};
}

let admin: Awaited<ReturnType<typeof load>>;

function setupToken(): string {
	admin.auth.checkAdminAccount(db);
	return logged()
		.findLast((message) => message.includes('setup token'))!
		.split(' ')
		.at(-1)!;
}

async function setUpAdmin() {
	const cookies = fakeCookies();
	await thrown(() =>
		admin.setup({
			request: formRequest('/setup', {
				token: setupToken(),
				email: 'admin@example.com',
				password: PASSWORD
			}),
			cookies,
			getClientAddress: () => 'setup-client'
		} as never)
	);
	return cookies.get('grimoire_session')!;
}

// The first load transforms the whole module graph of the hooks and routes, which on a busy
// machine outlasts the 10 s of a hook; later loads reuse the transforms and take milliseconds.
beforeAll(load, 60_000);

beforeEach(async () => {
	db = openDatabase(':memory:');
	admin = await load();
});

const SESSION_OPTIONS = { path: '/', httpOnly: true, sameSite: 'strict' };

describe('setup action', () => {
	it('creates the account, sets the session cookie and redirects to the management area', async () => {
		const cookies = fakeCookies();
		const result = await thrown(() =>
			admin.setup({
				request: formRequest('/setup', {
					token: setupToken(),
					email: 'admin@example.com',
					password: PASSWORD
				}),
				cookies,
				getClientAddress: () => 'client'
			} as never)
		);

		expect(isRedirect(result) && [result.status, result.location]).toEqual([
			303,
			'/manage?welcome'
		]);
		expect(cookies.calls).toEqual([
			{ name: 'grimoire_session', value: expect.any(String), options: SESSION_OPTIONS }
		]);
		expect(admin.auth.sessionUser(db, cookies.get('grimoire_session'))).toBeDefined();
	});

	it('answers a wrong token with 400, the message and the email address, without a cookie', async () => {
		setupToken();
		const cookies = fakeCookies();
		const result = await admin.setup({
			request: formRequest('/setup', {
				token: 'guess',
				email: 'admin@example.com',
				password: PASSWORD
			}),
			cookies,
			getClientAddress: () => 'client'
		} as never);

		expect(result).toMatchObject({
			status: 400,
			data: {
				problems: [{ error: expect.stringMatching(/^Wrong setup token\./), field: 'token' }],
				token: undefined,
				email: 'admin@example.com'
			}
		});
		expect(cookies.calls).toEqual([]);
	});

	it('names every field refused at once, and sends back the right token, but no password', async () => {
		const token = setupToken();
		const setHeaders = vi.fn();
		const refusedAs = async (sent: string) =>
			(
				(await admin.setup({
					request: formRequest('/setup', { token: sent, email: 'admin', password: 'too short' }),
					cookies: fakeCookies(),
					getClientAddress: () => 'client',
					setHeaders
				} as never)) as unknown as { data: { problems: { field: string }[]; token?: string } }
			).data;

		const wrong = await refusedAs('guess');
		expect(wrong.problems.map(({ field }) => field)).toEqual(['token', 'email', 'password']);
		expect(JSON.stringify(wrong)).not.toContain('guess');
		expect(setHeaders).not.toHaveBeenCalled();

		const right = await refusedAs(` ${token} `);
		expect(right.problems.map(({ field }) => field)).toEqual(['email', 'password']);
		expect(right.token).toBe(token);
		expect(JSON.stringify(right)).not.toContain('too short');
		expect(setHeaders).toHaveBeenCalledWith({ 'cache-control': 'no-store' });
	});
});

describe('header', () => {
	it('links each user only to the pages they may open', async () => {
		const adminSession = await setUpAdmin();
		await createUser(db, { email: 'editor@example.com', password: PASSWORD, roles: [] });
		const login = await admin.auth.login(db, 'editor-pc', {
			email: 'editor@example.com',
			password: PASSWORD
		});
		if (!('session' in login)) throw new Error(login.error);
		const { load } = await import('./+layout.server');
		const header = (session?: string) =>
			(
				load({
					cookies: fakeCookies({}),
					locals: { user: admin.auth.sessionUser(db, session) },
					depends: () => {}
				} as never) as unknown as {
					user: unknown;
				}
			).user;

		expect(header(adminSession)).toEqual({
			name: 'admin@example.com',
			mayManage: true
		});
		expect(header(login.session)).toEqual({
			name: 'editor@example.com',
			mayManage: false
		});
		expect(header()).toBeUndefined();
	});
});

describe('login action', () => {
	beforeEach(setUpAdmin);

	it('sets the session cookie for the right credentials and redirects', async () => {
		const cookies = fakeCookies();
		const result = await thrown(() =>
			admin.login({
				request: formRequest('/login', { email: 'admin@example.com', password: PASSWORD }),
				url: new URL('https://grimoire.example/login'),
				cookies,
				getClientAddress: () => 'client'
			} as never)
		);

		expect(isRedirect(result) && [result.status, result.location]).toEqual([303, '/manage']);
		expect(cookies.calls).toEqual([
			{ name: 'grimoire_session', value: expect.any(String), options: SESSION_OPTIONS }
		]);
	});

	it('sends a user without the role admin to the start page', async () => {
		await createUser(db, { email: 'editor@example.com', password: PASSWORD, roles: [] });
		const result = await thrown(() =>
			admin.login({
				request: formRequest('/login', { email: 'editor@example.com', password: PASSWORD }),
				url: new URL('https://grimoire.example/login'),
				cookies: fakeCookies(),
				getClientAddress: () => 'client'
			} as never)
		);

		expect(isRedirect(result) && result.location).toBe('/');
	});

	it('answers wrong credentials with 400 and the email address, without a cookie', async () => {
		const cookies = fakeCookies();
		const result = await admin.login({
			request: formRequest('/login', { email: 'admin@example.com', password: 'wrong' }),
			url: new URL('https://grimoire.example/login'),
			cookies,
			getClientAddress: () => 'client'
		} as never);

		expect(result).toMatchObject({
			status: 400,
			data: {
				problems: [{ error: 'Wrong email address or password.' }],
				email: 'admin@example.com'
			}
		});
		expect(cookies.calls).toEqual([]);
	});

	it('returns to the page asked for, but never to another site', async () => {
		const loginAt = (next: string) =>
			thrown(() =>
				admin.login({
					request: formRequest('/login', { email: 'admin@example.com', password: PASSWORD }),
					url: new URL(`https://grimoire.example/login?next=${encodeURIComponent(next)}`),
					cookies: fakeCookies(),
					getClientAddress: () => 'client'
				} as never)
			);

		const back = await loginAt('/manage/sources/3?preview=index.md');
		const away = await loginAt('https://evil.example/login');

		expect(isRedirect(back) && back.location).toBe('/manage/sources/3?preview=index.md');
		expect(isRedirect(away) && away.location).toBe('/');
	});
});

describe('logout', () => {
	it('ends the session, deletes the cookie and redirects to the login', async () => {
		const session = await setUpAdmin();
		const cookies = fakeCookies({ grimoire_session: session });
		const result = await thrown(() =>
			admin.logout({ request: formRequest('/logout', {}), cookies } as never)
		);

		expect(isRedirect(result) && [result.status, result.location]).toEqual([
			303,
			'/login?logged-out'
		]);
		expect(admin.auth.sessionUser(db, session)).toBeUndefined();
		expect(cookies.calls).toEqual([
			{ name: 'grimoire_session', options: SESSION_OPTIONS, deleted: true }
		]);
	});
});

describe('password action', () => {
	it('changes the password for the session that sent it', async () => {
		const session = await setUpAdmin();
		const result = await admin.password({
			request: formRequest('/account', {
				current: PASSWORD,
				password: 'staple battery horse'
			}),
			cookies: fakeCookies({ grimoire_session: session }),
			getClientAddress: () => 'client'
		} as never);

		expect(result).toEqual({ changed: true });
		expect(admin.auth.sessionUser(db, session)).toBeDefined();
		expect(
			'session' in
				(await admin.auth.login(db, 'other', {
					email: 'admin@example.com',
					password: 'staple battery horse'
				}))
		).toBe(true);
	});

	it('answers a wrong current password with 400 and the message', async () => {
		const session = await setUpAdmin();
		const result = await admin.password({
			request: formRequest('/account', { current: 'wrong', password: 'x'.repeat(12) }),
			cookies: fakeCookies({ grimoire_session: session }),
			getClientAddress: () => 'client'
		} as never);

		expect(result).toMatchObject({
			status: 400,
			data: {
				problems: [{ error: expect.stringContaining('Wrong current password.'), field: 'current' }]
			}
		});
	});

	it('names all an incomplete change lacks at once, without checking a password', async () => {
		const session = await setUpAdmin();
		// More often than wrong passwords would be let through.
		for (let tries = 0; tries < 6; tries++) {
			const result = await admin.password({
				request: formRequest('/account', { current: '', password: 'too short' }),
				cookies: fakeCookies({ grimoire_session: session }),
				getClientAddress: () => 'incomplete'
			} as never);
			expect(result).toMatchObject({
				status: 400,
				data: { problems: [{ field: 'current' }, { field: 'password' }] }
			});
		}
	});
});

describe('admin access guard', () => {
	const served = new Response('served');

	function request(
		path: string,
		session?: string,
		routeId: string | null = path,
		{ method = 'GET', response = served, cookies = {} as Record<string, string> } = {}
	) {
		const resolve = vi.fn(async () => response);
		const url = new URL(`https://grimoire.example${path}`);
		const event = {
			url,
			request: new Request(url, { method }),
			isDataRequest: false,
			locals: {} as App.Locals,
			route: { id: routeId },
			cookies: fakeCookies(session ? { grimoire_session: session, ...cookies } : cookies)
		};
		return { event, resolve, run: () => admin.handleAccess({ event, resolve } as never) };
	}

	async function editorSession() {
		await setUpAdmin();
		await createUser(db, { email: 'editor@example.com', password: PASSWORD, roles: [] });
		const login = await admin.auth.login(db, 'editor-pc', {
			email: 'editor@example.com',
			password: PASSWORD
		});
		if (!('session' in login)) throw new Error(login.error);
		return login.session;
	}

	it('knows the user also on a page that does not exist, for the header of the error page', async () => {
		const session = await editorSession();
		const { event, run } = request('/no-such-page', session, null);

		expect(await run()).toBe(served);
		expect(event.locals.user).toMatchObject({ email: 'editor@example.com' });
	});

	it('sends every admin page to the setup while there is no admin', async () => {
		const result = await thrown(request('/manage').run);

		expect(isRedirect(result) && [result.status, result.location]).toEqual([303, '/setup']);
		expect(await request('/setup').run()).toBe(served);
	});

	it('answers 403 to a user without the role admin on an admin page', async () => {
		const result = await thrown(request('/manage/settings', await editorSession()).run);

		expect(isHttpError(result) && result.status).toBe(403);
	});

	it('leaves a denied page view to the load, which renders the error page', async () => {
		const errorPage = new Response('error page', { status: 403 });
		const page = request('/manage/settings', await editorSession(), undefined, {
			response: errorPage
		});

		expect(await page.run()).toBe(errorPage);
		expect(page.event.locals.accessDenied).toBe(403);
	});

	it('denies a form action before it runs', async () => {
		const action = request('/manage/settings', await editorSession(), undefined, {
			method: 'POST'
		});

		const result = await thrown(action.run);

		expect(isHttpError(result) && result.status).toBe(403);
		expect(action.resolve).not.toHaveBeenCalled();
	});

	it('serves the lists to copy to an admin only', async () => {
		const editor = await editorSession();
		const ended = (await admin.auth.login(db, 'admin-pc', {
			email: 'admin@example.com',
			password: PASSWORD
		})) as { session: string };
		for (const list of ['/manage/dead-links/list', '/manage/missed-queries/list']) {
			const admitted = request(list, ended.session);
			expect(await admitted.run()).toBe(served);

			const withoutRole = request(list, editor);
			const refused = await thrown(withoutRole.run);
			expect(isHttpError(refused) && refused.status).toBe(403);
			expect(withoutRole.resolve).not.toHaveBeenCalled();
		}
		db.exec("UPDATE sessions SET expires_at = '2000-01-01T00:00:00.000Z'");
		for (const list of ['/manage/dead-links/list', '/manage/missed-queries/list']) {
			for (const session of [ended.session, undefined]) {
				const visitor = request(list, session);
				const sent = await thrown(visitor.run);
				expect(isRedirect(sent) && sent.location).toBe(`/login?next=${encodeURIComponent(list)}`);
				expect(visitor.resolve).not.toHaveBeenCalled();
			}
		}
	});

	it('hides the setup once done and requires a session for the management area', async () => {
		const session = await setUpAdmin();

		const setupAgain = await thrown(request('/setup', session).run);
		const withoutSession = await thrown(request('/manage').run);
		const page = request('/manage', session);

		expect(isHttpError(setupAgain) && setupAgain.status).toBe(404);
		expect(isRedirect(withoutSession) && withoutSession.location).toBe('/login?next=%2Fmanage');
		expect(await page.run()).toBe(served);
		expect(page.resolve).toHaveBeenCalledOnce();
	});

	it('sends who is logged in from the login to the page asked for, but never to another site', async () => {
		const session = await setUpAdmin();
		const from = async (next: string) => {
			const sent = await thrown(
				request(`/login?next=${encodeURIComponent(next)}`, session, '/login').run
			);
			return isRedirect(sent) && sent.location;
		};

		expect(await from('/account')).toBe('/account');
		for (const away of ['https://evil.example/', '//evil.example', '/\\evil.example'])
			expect(await from(away)).toBe('/');
	});

	it('leads from the request of a password link to the account, which mails one too', async () => {
		const session = await setUpAdmin();
		const sent = await thrown(request('/login/forgot', session).run);
		expect(isRedirect(sent) && sent.location).toBe('/account?forgotten=wrong');
	});

	it('says on the setup once done that the instance is set up, as a missing page', async () => {
		const { load } = await import('./setup/+page.server');
		const answer = await thrown(() => load({ locals: { accessDenied: 404 } } as never));
		expect(isHttpError(answer) && [answer.status, answer.body.gone]).toEqual([404, 'setup']);
	});

	it('names the page to return to after the login, without the action of a form', async () => {
		await setUpAdmin();

		const page = await thrown(request('/manage/sources?state=failed').run);
		const action = await thrown(
			request('/manage/sources/3?/sync', undefined, '/manage/sources/[id]', { method: 'POST' }).run
		);
		const logout = await thrown(request('/logout', undefined, '/logout', { method: 'POST' }).run);

		expect(isRedirect(page) && page.location).toBe(
			'/login?next=%2Fmanage%2Fsources%3Fstate%3Dfailed'
		);
		expect(isRedirect(action) && action.location).toBe('/login?next=%2Fmanage%2Fsources%2F3&ended');
		expect(isRedirect(logout) && logout.location).toBe('/login');
	});

	it('leads back to the page whose form posts to an endpoint, never to the endpoint', async () => {
		await setUpAdmin();
		for (const [endpoint, page] of [
			['/account/link', '/account'],
			['/manage/settings/export', '/manage/settings']
		]) {
			const sent = await thrown(request(endpoint, undefined, endpoint, { method: 'POST' }).run);
			expect(isRedirect(sent) && sent.location).toBe(
				`/login?next=${encodeURIComponent(page)}&ended`
			);
		}
	});

	it('keeps an idle session alive on what its user does, not on what a page does by itself', async () => {
		const session = await setUpAdmin();
		const idleEnd = () =>
			(db.prepare('SELECT expires_at FROM sessions').get() as { expires_at: string }).expires_at;
		const before = idleEnd();
		vi.useFakeTimers({ now: Date.now() + 5 * 60_000, toFake: ['Date'] });
		try {
			await request('/manage/syncs', session).run();
			expect(idleEnd()).toBe(before);
			const cookies = { [REFRESH_COOKIE]: '1' };
			await request('/manage', session, '/manage', { cookies }).run();
			expect(idleEnd()).toBe(before);

			await request('/manage', session).run();
			const afterPage = idleEnd();
			expect(afterPage > before).toBe(true);
			vi.setSystemTime(Date.now() + 5 * 60_000);
			const post = { method: 'POST', cookies };
			await request('/manage/sources/3?/sync', session, '/manage/sources/[id]', post).run();
			expect(idleEnd() > afterPage).toBe(true);
		} finally {
			vi.useRealTimers();
		}
	});

	it('guards a percent-encoded path by the route the router matched', async () => {
		await setUpAdmin();

		const encoded = await thrown(request('/m%61nage/api-keys', undefined, '/manage/api-keys').run);

		expect(isRedirect(encoded) && encoded.location).toBe('/login?next=%2Fm%2561nage%2Fapi-keys');
	});

	it('serves a path without a route, which ends in a 404', async () => {
		await setUpAdmin();

		expect(await request('/m%61nage-nothing', undefined, null).run()).toBe(served);
	});

	it('leaves paths outside the management area alone', async () => {
		for (const path of ['/manage-tools', '/sources', '/mcp']) {
			const outside = request(path);

			expect(await outside.run()).toBe(served);
		}
		expect(logged()).toEqual([]);
	});

	it('requires a login for every route of the management area and the account', async () => {
		await setUpAdmin();
		// Read from the files, so a new route, or one moved into a route group, is checked too.
		const routeIds = Object.keys(import.meta.glob('./**/+{page.svelte,page.server.ts,server.ts}'))
			.map((file) => file.slice(1, file.lastIndexOf('/')) || '/')
			.filter((id) => {
				const path = id.replace(/\/\([^)]*\)/g, '');
				return ['/manage', '/account'].some((area) => path === area || path.startsWith(`${area}/`));
			});

		expect(routeIds.length).toBeGreaterThan(10);
		for (const id of new Set(routeIds)) {
			const result = await thrown(request(id, undefined, id).run).catch(() => 'served');

			expect([id, isRedirect(result) && result.location.split('?')[0]]).toEqual([id, '/login']);
		}
	});
});

describe('handleError', () => {
	const event = {
		request: new Request('https://grimoire.example/manage/sources/1', { method: 'POST' }),
		url: new URL('https://grimoire.example/manage/sources/1'),
		route: { id: '/manage/sources/[id]/[[tab=tab]]' }
	};

	it('logs an unexpected error with its stack in one line', async () => {
		admin.hooks.handleError({ error: new TypeError('no route'), event, kind: 'unknown' } as never);

		expect(logged()).toEqual(['POST /manage/sources/[id]/[[tab=tab]] failed']);
	});

	it('logs the route, not a token in the address', async () => {
		const reset = {
			request: new Request('https://grimoire.example/login/reset/AbC123secret', { method: 'POST' }),
			url: new URL('https://grimoire.example/login/reset/AbC123secret'),
			route: { id: '/login/reset/[token]' }
		};
		admin.hooks.handleError({
			error: new Error('database is locked'),
			event: reset,
			kind: 'unknown'
		} as never);

		expect(logged()).toEqual(['POST /login/reset/[token] failed']);
	});

	it('logs the address of a request no route matched', async () => {
		const unmatched = { ...event, route: { id: null } };
		admin.hooks.handleError({
			error: new Error('boom'),
			event: unmatched,
			kind: 'unknown'
		} as never);

		expect(logged()).toEqual(['POST /manage/sources/1 failed']);
	});

	it('logs nothing for an expected error such as a missing page', async () => {
		admin.hooks.handleError({ error: new Error('Not found'), event, kind: 'not_found' } as never);

		expect(logged()).toEqual([]);
	});
});

describe('handleHeaders', () => {
	it('asks search engines to skip, and other sites not to frame, every answer', async () => {
		const setHeaders = vi.fn();
		const resolve = vi.fn(async () => new Response('served'));
		const event = { setHeaders };

		await admin.hooks.handleHeaders({ event, resolve } as never);

		expect(setHeaders).toHaveBeenCalledWith({
			'X-Robots-Tag': 'noindex, nofollow',
			'Content-Security-Policy': "frame-ancestors 'none'",
			'X-Frame-Options': 'DENY'
		});
		expect(resolve).toHaveBeenCalledWith(event);
	});
});
