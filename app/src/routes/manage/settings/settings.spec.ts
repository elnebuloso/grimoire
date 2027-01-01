import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '#lib/server/db/schema.js';
import { insertLinkedUser } from '#lib/server/oidc/identities.js';
import * as settingsPage from './+page.server';

let db: DatabaseSync;

function load(query = '', userId = 1) {
	const url = new URL(`https://grimoire.example/manage/settings?${query}`);
	return settingsPage.load({ url, locals: { user: { id: userId } } } as never) as {
		settings: object;
		operator: object;
		hasPassword: boolean;
		exportProblems: unknown;
	};
}

vi.mock('#lib/server/db/index.js', () => ({ database: () => db }));
vi.mock('$app/env/private', () => ({ SYNC_SCHEDULE: '0 6 * * *' }));
let mail: object | undefined;
let providers: object[] = [];
vi.mock('#lib/server/mail/index.js', () => ({ mailer: () => mail }));
vi.mock('#lib/server/oidc/index.js', () => ({ oidcProviders: () => providers }));

function save(fields: Record<string, string>) {
	return settingsPage.actions.default({
		request: new Request('https://grimoire.example/manage/settings', {
			method: 'POST',
			body: new URLSearchParams(fields)
		})
	} as never);
}

beforeEach(() => {
	db = openDatabase(':memory:');
	db.exec("INSERT INTO users (id, email, password_hash) VALUES (1, 'admin@example.com', 'hash')");
});

describe('settings page', () => {
	it('pauses all syncs and resumes them', async () => {
		expect(await save({ syncsPaused: 'on' })).toEqual({ saved: true });
		expect(load().settings).toEqual({ syncsPaused: true });

		await save({});
		expect(load().settings).toEqual({ syncsPaused: false });
	});

	it('says whether the admin has a password for the export', () => {
		const ssoAdmin = insertLinkedUser(db, 'sso@example.com', 'https://idp.example', '42');
		expect(load().hasPassword).toBe(true);
		expect(load('', ssoAdmin).hasPassword).toBe(false);
	});
});

describe('what the operator set', () => {
	const operator = () => load().operator;

	it('names the global schedule, and says when mail and sign-on are not set up', () => {
		expect(operator()).toMatchObject({ schedule: '0 6 * * *', mail: false, providers: [] });
	});

	it('names providers by label only, and of mail only that it is set up', () => {
		mail = { password: 'smtp-secret' };
		providers = [{ key: 'gitlab', label: 'GitLab', clientSecret: 'oidc-secret' }];
		expect(operator()).toMatchObject({ mail: true, providers: ['GitLab'] });
		expect(JSON.stringify(operator())).not.toContain('secret');
	});
});

describe('export refusals on the settings page', () => {
	const problemsOf = (query: string) => load(query).exportProblems;

	it('shows a refused passphrase at its field', () => {
		expect(problemsOf('export=passphrase-too-short')).toEqual([
			{ error: 'The passphrase needs at least 12 characters.', field: 'passphrase' }
		]);
		expect(problemsOf('export=passphrase-mismatch')).toEqual([
			{ error: 'The two passphrases differ.', field: 'repeat' }
		]);
	});

	it('shows a refused current password at its field', () => {
		expect(problemsOf('export=wrong-current-password')).toEqual([
			{ error: expect.stringContaining('Wrong current password.'), field: 'current' }
		]);
	});

	it('shows too many failed logins at the form, as the account page does', () => {
		expect(problemsOf('export=blocked')).toEqual([
			{ error: 'Too many failed logins. Try again later.' }
		]);
	});

	it('shows all the form lacks at once, each at its field', () => {
		expect(problemsOf('export=current-password-missing&export=passphrase-too-short')).toEqual([
			{ error: 'Enter your current password.', field: 'current' },
			{ error: 'The passphrase needs at least 12 characters.', field: 'passphrase' }
		]);
	});

	it('leads to the sources whose token is unreadable, and names nothing that is none', () => {
		db.exec(`INSERT INTO sources (id, slug, name, git_url, branch, path) VALUES
			(4, 'billing-docs', 'Billing', 'https://git.example.com/billing.git', 'main', 'docs'),
			(7, 'platform', 'Platform', 'https://git.example.com/platform.git', 'main', 'docs')`);
		expect(problemsOf('export=unreadable-tokens&sources=billing-docs,made-up,platform')).toEqual([
			{
				error: expect.stringContaining('cannot be read with the encryption key'),
				sources: [
					{ id: 4, slug: 'billing-docs' },
					{ id: 7, slug: 'platform' }
				]
			}
		]);
	});

	it('shows nothing without a known refusal', () => {
		expect(problemsOf('')).toEqual([]);
		expect(problemsOf('export=something-else')).toEqual([]);
		expect(problemsOf('export=unreadable-tokens&sources=made-up')).toEqual([]);
	});
});
