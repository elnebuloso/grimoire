import { describe, expect, it } from 'vitest';
import {
	deleteConsequence,
	demoteConsequence,
	passwordLinkTexts,
	unlinkConsequence
} from './user-actions';

describe('deleteConsequence', () => {
	const ENDS = 'The account and all its sessions end at once. This cannot be undone.';

	it('names neither keys nor a provider where there are none', () => {
		expect(deleteConsequence({ keys: 0, links: [], adminInvitations: 0 })).toEqual([ENDS]);
		// Nobody logs in through a provider no longer offered.
		expect(
			deleteConsequence({ keys: 0, links: [{ configured: false }], adminInvitations: 0 })
		).toEqual([ENDS]);
	});

	it('counts the keys, and warns of a provider that may create the account again', () => {
		expect(deleteConsequence({ keys: 1, links: [], adminInvitations: 0 })).toEqual([
			ENDS,
			'1 API key is deleted too: agents using it lose access at once.'
		]);
		const all = deleteConsequence({
			keys: 2,
			links: [{ configured: false }, { configured: true }],
			adminInvitations: 1
		});
		expect(all).toEqual([
			ENDS,
			expect.stringContaining('2 API keys are deleted too'),
			expect.stringContaining('may create a new, empty account'),
			expect.stringContaining('1 open admin invitation of theirs loses the admin role')
		]);
	});
});

describe('demoteConsequence', () => {
	it('counts the admin invitations that lose the role, where there are some', () => {
		expect(demoteConsequence({ adminInvitations: 0 }, false)).toHaveLength(1);
		expect(demoteConsequence({ adminInvitations: 2 }, false)[1]).toContain(
			'2 open admin invitations of theirs lose the admin role'
		);
		expect(demoteConsequence({ adminInvitations: 1 }, true)[1]).toContain(
			'1 open admin invitation of yours loses the admin role'
		);
	});
});

describe('unlinkConsequence', () => {
	const gitlab = { configured: true, issuer: 'https://gitlab.example.com' };
	const former = { configured: false, issuer: 'https://old.example.com/realms/a' };

	it('tells the only way to log in from one of several', () => {
		const only = { hasPassword: false, links: [gitlab, former] };
		expect(unlinkConsequence(only, gitlab, true)).toContain('their only way to log in');
		expect(unlinkConsequence({ ...only, hasPassword: true }, gitlab, true)).toContain(
			'no longer log in through it'
		);
		expect(unlinkConsequence(only, former, true)).toContain(
			'https://old.example.com/realms/a, is no longer offered here'
		);
	});

	it('names the way back in by mail only where there is a mail server', () => {
		const only = { hasPassword: false, links: [gitlab] };
		expect(unlinkConsequence(only, gitlab, true)).toContain('Forgot your password?');
		expect(unlinkConsequence(only, gitlab, false)).not.toContain('Forgot your password?');
	});
});

describe('passwordLinkTexts', () => {
	const ada = { email: 'ada@example.com', hasPassword: true };

	it('says whether the link is mailed or to be passed on', () => {
		const mailed = passwordLinkTexts(ada, true);
		expect(mailed.label).toBe('Send password link');
		expect(mailed.consequence.join(' ')).not.toContain('pass on');
		const shown = passwordLinkTexts(ada, false);
		expect(shown.label).toBe('Create password link');
		expect(shown.consequence).toContain('No mail server is set up: pass on the link yourself.');
	});

	it('speaks of the present password only where there is one', () => {
		const present = 'The present password stays valid until a new one is set.';
		expect(passwordLinkTexts(ada, true).consequence).toContain(present);
		expect(passwordLinkTexts({ ...ada, hasPassword: false }, true).consequence).not.toContain(
			present
		);
	});
});
