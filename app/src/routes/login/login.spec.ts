import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '#lib/server/db/schema.js';

let db: DatabaseSync;

vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
let mail: object | undefined;
vi.mock('#lib/server/mail/index.js', () => ({ mailer: () => mail }));
vi.mock('#lib/server/oidc/index.js', () => ({
	oidcProviders: () => [],
	providerByKey: (key: unknown) => (key === 'gitlab' ? { label: 'GitLab' } : undefined)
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

function loadAt(search: string) {
	return load({ url: new URL(`https://grimoire.example/login${search}`) } as never);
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

	it('points an account without a password to an admin where no mail can be sent', () => {
		const message = () =>
			(loadAt('?problem=oidc-email-taken') as unknown as { problem: { message: string } }).problem
				.message;
		expect(message()).toContain('from an admin');
		mail = {};
		expect(message()).toContain('"Forgot your password?"');
	});
});

it('carries on only a page of this site', () => {
	expect(loadAt('?next=%2Faccount%3Fa%3D1').next).toBe('/account?a=1');
	expect(loadAt('?next=https%3A%2F%2Fevil.example%2F').next).toBe('/');
	expect(loadAt('').next).toBe('');
});

describe('a refused login', () => {
	const send = (fields: Record<string, string>) =>
		login({
			request: new Request('https://grimoire.example/login', {
				method: 'POST',
				body: new URLSearchParams(fields)
			}),
			url: new URL('https://grimoire.example/login'),
			getClientAddress: () => '203.0.113.20'
		} as never) as Promise<{ data: { problems: { field?: string; forgotten?: string }[] } }>;

	it('names all that is missing at once', async () => {
		expect((await send({ email: ' ', password: '' })).data).toMatchObject({
			problems: [{ field: 'email' }, { field: 'password' }]
		});
	});

	it('offers a way out of the block only where mail can be sent, known address or not', async () => {
		const wrong = { email: 'nobody@example.com', password: 'wrong password' };
		for (let attempt = 0; attempt < 5; attempt++) await send(wrong);

		expect((await send(wrong)).data.problems[0].forgotten).toBeUndefined();
		mail = {};
		expect((await send(wrong)).data.problems[0].forgotten).toBe('blocked');
	});
});
