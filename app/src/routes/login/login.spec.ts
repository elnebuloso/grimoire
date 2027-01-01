import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '#lib/server/db/schema.js';
import { REFUSED_COOKIE } from '#lib/server/oidc/cookie.js';
import { sealRefusedEmail } from '#lib/server/oidc/flow.js';
import { createUser } from '#lib/server/auth/test-user.js';

let db: DatabaseSync;

const KEY = vi.hoisted(() => Buffer.alloc(32, 7));
vi.mock('$app/env/private', () => ({ ENCRYPTION_KEY: { oidcFlows: KEY } }));
vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
const PROVIDERS = vi.hoisted(() => [
	{ key: 'gitlab', label: 'GitLab', allowedDomains: ['example.com'] },
	{ key: 'entra', label: 'Microsoft', allowedDomains: [] as string[] },
	{ key: 'google', label: 'Google', allowedDomains: '*' }
]);
let mail: object | undefined;
vi.mock('#lib/server/mail/index.js', () => ({ mailer: () => mail }));
vi.mock('#lib/server/oidc/index.js', () => ({
	oidcProviders: () => PROVIDERS,
	providerByKey: (key: unknown) => PROVIDERS.find((provider) => provider.key === key)
}));

let load: (event: never) => { imported: boolean; refused: string[]; next: string };
let login: (event: never) => Promise<unknown>;

// The first import transforms the page and what it imports, which on a busy machine took seconds.
beforeAll(async () => {
	const page = await import('./+page.server');
	load = page.load as never;
	login = page.actions.default as never;
}, 60_000);

beforeEach(() => {
	mail = undefined;
	db = openDatabase(':memory:');
	db.exec(`INSERT INTO sources (slug, name, git_url, branch, path)
		VALUES ('billing-docs', 'Billing docs', 'https://git.internal.example/billing.git', 'main', 'docs')`);
});

const setHeaders = vi.fn();

function loadAt(search: string, values = new Map<string, string>()) {
	return load({
		url: new URL(`https://grimoire.example/login${search}`),
		cookies: {
			get: (name: string) => values.get(name),
			delete: (name: string) => values.delete(name)
		},
		setHeaders
	} as never);
}

it('says that a session had ended only after a form was sent', () => {
	expect(loadAt('?next=%2Faccount&ended')).toMatchObject({ ended: true });
	expect(loadAt('?next=%2Faccount')).toMatchObject({ ended: false });
});

describe('login after an import', () => {
	it('names the sources the import found unable to sync', () => {
		expect(loadAt('?imported&refused=billing-docs')).toMatchObject({
			imported: true,
			refused: ['billing-docs']
		});
	});

	it('names no source that does not exist, so a link cannot put text on the page', () => {
		expect(loadAt('?imported&refused=Call%20+1%20555%200100&refused=billing-docs').refused).toEqual(
			['billing-docs']
		);
	});

	it('names nothing after an import without such sources', () => {
		expect(loadAt('?imported')).toMatchObject({ imported: true, refused: [] });
	});
});

describe('a login refused at a provider', () => {
	it('names the provider, and takes a cancel for no error', () => {
		expect(loadAt('?problem=oidc-failed&provider=gitlab')).toMatchObject({
			problem: { message: expect.stringMatching(/^GitLab: The login/), cancelled: false }
		});
		expect(loadAt('?problem=oidc-cancelled&provider=gitlab')).toMatchObject({
			problem: { message: 'GitLab: Login cancelled.', cancelled: true }
		});
	});

	it('shows nothing of an address made up elsewhere', () => {
		expect(loadAt('?problem=Call%20me&provider=gitlab')).toMatchObject({ problem: undefined });
		expect(loadAt('?problem=oidc-cancelled&provider=Evil')).toMatchObject({
			problem: { message: 'Login cancelled.' }
		});
	});

	it('marks an address that has an account, which may still need a password', () => {
		expect(loadAt('?problem=oidc-email-taken')).toMatchObject({ problem: { emailTaken: true } });
		expect(loadAt('?problem=oidc-failed')).toMatchObject({ problem: { emailTaken: false } });
	});

	it('blames no address where the provider creates no accounts', () => {
		for (const problem of ['oidc-not-allowed', 'oidc-no-email']) {
			expect(loadAt(`?problem=${problem}&provider=entra`)).toMatchObject({
				problem: { message: expect.stringContaining('creates no accounts here') }
			});
			expect(loadAt(`?problem=${problem}&provider=gitlab`)).toMatchObject({
				problem: { message: expect.stringContaining('can be created') }
			});
		}
	});

	describe('for the address the provider sent', () => {
		const refusedFor = (email: string, at = new Date()) =>
			new Map([[REFUSED_COOKIE, sealRefusedEmail(email, KEY, at)!]]);

		it.each(['oidc-not-allowed', 'oidc-email-taken', 'oidc-claims'])(
			'names it once with %s',
			(problem) => {
				const cookies = refusedFor('ada@example.com');
				const search = `?problem=${problem}&provider=gitlab`;
				expect(loadAt(search, cookies)).toMatchObject({
					problem: { message: expect.stringMatching(/^GitLab \(ada@example\.com\): /) }
				});
				expect(setHeaders).toHaveBeenLastCalledWith({ 'cache-control': 'no-store' });
				expect(loadAt(search, cookies)).toMatchObject({
					problem: { message: expect.stringMatching(/^GitLab: /) }
				});
			}
		);

		it.each([
			['a refusal about something else', '?problem=oidc-failed&provider=gitlab'],
			['a provider that creates no accounts', '?problem=oidc-not-allowed&provider=entra'],
			['no provider', '?problem=oidc-not-allowed'],
			['no refusal', '']
		])('keeps it back with %s, and forgets it', (_, search) => {
			const cookies = refusedFor('ada@example.com');
			expect(JSON.stringify(loadAt(search, cookies))).not.toContain('ada@example.com');
			expect(cookies.size).toBe(0);
		});

		it('fills it in once, only where it has an account to log in to', () => {
			const cookies = refusedFor('ada@example.com');
			const taken = '?problem=oidc-email-taken&provider=gitlab';
			expect(loadAt(taken, cookies)).toMatchObject({ refusedEmail: 'ada@example.com' });
			expect(loadAt(taken, cookies)).toMatchObject({ refusedEmail: undefined });
			for (const problem of ['oidc-not-allowed', 'oidc-claims']) {
				const search = `?problem=${problem}&provider=gitlab`;
				expect(loadAt(search, refusedFor('ada@example.com'))).toMatchObject({
					refusedEmail: undefined
				});
			}
		});

		it('shows nothing of an old or a forged cookie', () => {
			const search = '?problem=oidc-not-allowed&provider=gitlab';
			const old = refusedFor('ada@example.com', new Date(Date.now() - 61_000));
			const forged = new Map([[REFUSED_COOKIE, 'ada@example.com']]);
			for (const cookies of [old, forged]) {
				expect(JSON.stringify(loadAt(search, cookies))).not.toContain('ada@example.com');
			}
		});
	});

	it.each(['wrong-setup-token', 'wrong-credentials', 'last-sign-in', 'blocked'])(
		'shows nothing of %s, which no login through a provider ends with',
		(problem) => {
			expect(loadAt(`?problem=${problem}&provider=gitlab`)).toMatchObject({ problem: undefined });
		}
	);
});

it('names the providers whose first login can create an account', () => {
	expect(loadAt('')).toMatchObject({ signUpWith: ['GitLab', 'Google'] });
});

it('carries on only a page of this site', () => {
	expect(loadAt('?next=%2Faccount%3Fa%3D1').next).toBe('/account?a=1');
	expect(loadAt('?next=https%3A%2F%2Fevil.example%2F').next).toBe('/');
	expect(loadAt('').next).toBe('');
});

const post = (search: string, fields: Record<string, string>, client: string) => {
	const url = `https://grimoire.example/login${search}`;
	return login({
		request: new Request(url, { method: 'POST', body: new URLSearchParams(fields) }),
		url: new URL(url),
		cookies: { set: vi.fn() },
		getClientAddress: () => client
	} as never);
};

describe('where a login leads', () => {
	const account = { email: 'ada@example.com', password: 'correct horse battery' };
	const landing = async (search: string) => {
		await createUser(db, { ...account, roles: [] });
		return post(search, account, '203.0.113.21').catch((thrown) => thrown.location);
	};

	it.each(['oidc-email-taken', 'oidc-not-allowed', 'oidc-no-email'])(
		'to the account after %s, which asked to link the provider there',
		async (problem) => {
			expect(await landing(`?problem=${problem}&provider=gitlab`)).toBe('/account');
		}
	);

	it.each([
		['the page it was asked for', '?problem=oidc-email-taken&next=%2Fsources', '/sources'],
		['no other site', '?problem=oidc-email-taken&next=https%3A%2F%2Fevil.example', '/'],
		['the start after another refusal', '?problem=oidc-failed&provider=gitlab', '/']
	])('to %s', async (_, search, expected) => {
		expect(await landing(search)).toBe(expected);
	});
});

describe('a refused login', () => {
	const send = (fields: Record<string, string>, client = '203.0.113.20') =>
		post('', fields, client) as Promise<{
			data: { problems: { field?: string; forgotten?: string }[]; blocked?: boolean };
		}>;

	it('names all that is missing at once', async () => {
		expect((await send({ email: ' ', password: '' })).data).toMatchObject({
			problems: [{ field: 'email' }, { field: 'password' }]
		});
	});

	it('names an address that is none, and counts no attempt for it', async () => {
		const client = '203.0.113.22';
		for (let attempt = 0; attempt < 30; attempt++) {
			const { data } = await send({ email: 'ada', password: 'wrong password' }, client);
			expect(data.problems).toMatchObject([{ field: 'email' }]);
		}
		const wrong = { email: 'ada@example.com', password: 'wrong password' };
		expect((await send(wrong, client)).data).toMatchObject({ blocked: false });
	});

	it('offers a way out of the block only where mail can be sent, known address or not', async () => {
		const wrong = { email: 'nobody@example.com', password: 'wrong password' };
		for (let attempt = 0; attempt < 5; attempt++) await send(wrong);

		const { data } = await send(wrong);
		expect(data.blocked).toBe(true);
		expect(data.problems[0].forgotten).toBeUndefined();
		mail = {};
		expect((await send(wrong)).data.problems[0].forgotten).toBe('blocked');
	});
});
