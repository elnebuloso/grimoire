import { describe, it, expect, afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';
import { isRedirect } from '@sveltejs/kit';
import { openDatabase } from '#lib/server/db/schema.js';
import { deriveKeys } from '#lib/server/secret-encryption.js';

// The fixture was written with the production cost of scrypt, which the test setup lowers. Each
// read of it takes half a second alone and several on a busy machine, past the default timeout.
vi.unmock('node:crypto');
vi.setConfig({ testTimeout: 30_000 });

const keys = deriveKeys(randomBytes(32));
let db: DatabaseSync;

vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
vi.mock('$app/env/private', () => ({
	ENCRYPTION_KEY: keys,
	LOG_FORMAT: 'ecs',
	LOG_LEVEL: 'info',
	GIT_ALLOWED_HOSTS: []
}));

const FIXTURE = readFileSync(
	new URL('../../lib/server/fixtures/export-schema-4.grimoire-export', import.meta.url)
);
const PASSPHRASE = 'fixture passphrase 2026';

const setHeaders = vi.fn();

let importAction: (event: never) => Promise<unknown>;
let token: string;

// The first import transforms the page and everything it imports, which on a busy machine
// outlasted the 10 s of a hook; imports after `vi.resetModules` reuse the transforms.
beforeAll(() => import('./+page.server'), 60_000);

// The setup token is module state of the auth module, written to the log once: fresh modules per
// test, and the token read from what they log.
beforeEach(async () => {
	db = openDatabase(':memory:');
	setHeaders.mockClear();
	vi.resetModules();
	const logged = (await import('#lib/server/capture-log.js')).captureLog().messages;
	const auth = await import('#lib/server/auth/auth.js');
	importAction = (await import('./+page.server')).actions.import as never;
	auth.checkAdminAccount(db);
	token = logged()
		.findLast((message) => message.includes('setup token'))!
		.split(' ')
		.at(-1)!;
});

afterEach(() => {
	vi.unstubAllEnvs();
});

function submit(fields: { token?: string; passphrase?: string; file?: Buffer }) {
	const body = new FormData();
	body.set('token', fields.token ?? token);
	body.set('passphrase', fields.passphrase ?? PASSPHRASE);
	if (fields.file)
		body.set('file', new File([new Uint8Array(fields.file)], 'export.grimoire-export'));
	return importAction({
		request: new Request('https://grimoire.example/setup?/import', { method: 'POST', body }),
		setHeaders
	} as never);
}

async function redirectOf(run: Promise<unknown>): Promise<string> {
	try {
		await run;
	} catch (error) {
		if (isRedirect(error)) return error.location;
		throw error;
	}
	throw new Error('expected a redirect');
}

function users(): unknown[] {
	return db.prepare('SELECT email FROM users ORDER BY id').all();
}

describe('import on the setup page', () => {
	it('imports the export and leads to the login', async () => {
		expect(await redirectOf(submit({ file: FIXTURE }))).toBe('/login?imported');
		expect(users()).toEqual([{ email: 'ada@example.com' }, { email: 'bob@example.com' }]);
	});

	it('names the sources the target will not reach in the way to the login', async () => {
		// Behind a proxy only listed hosts are reached, so every source is refused without a lookup.
		vi.stubEnv('HTTPS_PROXY', 'http://proxy.example:3128');
		const location = await redirectOf(submit({ file: FIXTURE }));
		const slugs = (
			db.prepare('SELECT slug FROM sources ORDER BY slug').all() as { slug: string }[]
		).map((source) => source.slug);
		expect(slugs.length).toBeGreaterThan(0);
		expect(location).toBe(`/login?imported${slugs.map((slug) => `&refused=${slug}`).join('')}`);
	});

	it('needs the setup token, before the file is read', async () => {
		expect(await submit({ token: 'not-the-token', file: FIXTURE })).toMatchObject({
			status: 400,
			data: {
				problems: [
					{
						error: expect.stringContaining('each start of the server makes a new one'),
						field: 'token'
					}
				],
				token: undefined,
				again: true
			}
		});
		expect(setHeaders).not.toHaveBeenCalled();
		expect(users()).toEqual([]);
	});

	it('takes the token with spaces around it, and sends it back with a refusal, never to be stored', async () => {
		expect(await submit({ token: ` ${token}\n`, passphrase: '' })).toMatchObject({
			data: {
				problems: [{ field: 'file' }, { field: 'passphrase' }],
				token,
				again: false
			}
		});
		expect(setHeaders).toHaveBeenCalledExactlyOnceWith({ 'cache-control': 'no-store' });
	});

	it('names all that is missing at once, an empty token as missing', async () => {
		expect(await submit({ token: ' ', passphrase: '' })).toMatchObject({
			data: {
				problems: [{ error: 'Enter the setup token.' }, { field: 'file' }, { field: 'passphrase' }]
			}
		});
	});

	it('marks the field a refusal of the file concerns, and writes nothing', async () => {
		expect(await submit({})).toMatchObject({
			data: { problems: [{ error: 'Choose the export file to import.', field: 'file' }] }
		});
		expect(await submit({ file: Buffer.from('not an export') })).toMatchObject({
			data: { problems: [{ error: 'The file is not a grimoire export.', field: 'file' }] }
		});
		expect(await submit({ file: FIXTURE, passphrase: 'harbour lantern eighteen' })).toMatchObject({
			data: {
				problems: [
					{
						error:
							'The passphrase is wrong, or the file was changed or cut short since it was exported.',
						field: 'passphrase'
					}
				]
			}
		});
		expect(users()).toEqual([]);
	});

	it('refuses an instance with a source, which an admin reset leaves behind', async () => {
		db.exec(`INSERT INTO sources (slug, name, git_url, branch, path)
			VALUES ('docs', 'Docs', 'https://git.example.com/docs.git', 'main', 'docs')`);
		expect(await submit({ file: FIXTURE })).toMatchObject({
			data: {
				problems: [
					{
						error:
							'This instance has users or sources already; an export is imported only into an empty one.'
					}
				]
			}
		});
		expect(users()).toEqual([]);
	});
});
