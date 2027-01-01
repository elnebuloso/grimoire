import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '#lib/server/db/schema.js';
import * as settingsPage from './+page.server';

let db: DatabaseSync;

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
});

describe('settings page', () => {
	it('pauses all syncs with the checkbox and resumes them without it', async () => {
		expect(await save({ syncsPaused: 'on' })).toEqual({ saved: true });
		expect(
			settingsPage.load({ url: new URL('https://grimoire.example/manage/settings') } as never)
		).toMatchObject({ settings: { syncsPaused: true } });

		await save({});
		expect(
			settingsPage.load({ url: new URL('https://grimoire.example/manage/settings') } as never)
		).toMatchObject({ settings: { syncsPaused: false } });
	});
});

describe('what the operator set', () => {
	const operator = () =>
		(
			settingsPage.load({ url: new URL('https://grimoire.example/manage/settings') } as never) as {
				operator: object;
			}
		).operator;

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
	function problemOf(query: string) {
		const url = new URL(`https://grimoire.example/manage/settings?${query}`);
		return (settingsPage.load({ url } as never) as { exportProblem: unknown }).exportProblem;
	}

	it('shows a refused passphrase at its field', () => {
		expect(problemOf('export=passphrase-too-short')).toEqual({
			error: 'The passphrase needs at least 12 characters.',
			field: 'passphrase'
		});
		expect(problemOf('export=passphrase-mismatch')).toEqual({
			error: 'The two passphrases differ.',
			field: 'repeat'
		});
	});

	it('shows a refused current password at its field', () => {
		expect(problemOf('export=wrong-current-password')).toEqual({
			error: expect.stringContaining('Wrong current password.'),
			field: 'current'
		});
		expect(problemOf('export=blocked')).toMatchObject({ field: 'current' });
		expect(problemOf('export=current-password-missing')).toEqual({
			error: 'Enter your current password.',
			field: 'current'
		});
	});

	it('names the sources whose token is unreadable, and nothing that is no slug', () => {
		expect(
			problemOf('export=unreadable-tokens&sources=billing-docs,Not%20a%20slug,platform')
		).toEqual({
			error:
				'The access token of billing-docs, platform cannot be read with the encryption key of this instance. Enter it again or remove it on the page of the source, then export again.'
		});
	});

	it('shows nothing without a known refusal', () => {
		expect(problemOf('')).toBeUndefined();
		expect(problemOf('export=something-else')).toBeUndefined();
		expect(problemOf('export=unreadable-tokens')).toBeUndefined();
	});
});
