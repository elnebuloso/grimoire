import { describe, expect, it } from 'vitest';
import {
	deleteConsequence,
	demoteConsequence,
	passwordLinkTexts,
	resendConsequence,
	unlinkConsequence
} from './user-actions';

describe('deleteConsequence', () => {
	const ENDS = 'The account and all its sessions end at once. This cannot be undone.';

	it('names neither keys nor a provider where there are none', () => {
		expect(
			deleteConsequence({ roles: [], keys: 0, mayReturn: false, adminInvitations: 0 })
		).toEqual([ENDS]);
	});

	it('names the role, counts the keys, and warns of a provider that may create the account again', () => {
		expect(
			deleteConsequence({ roles: [], keys: 1, mayReturn: false, adminInvitations: 0 })
		).toEqual([ENDS, '1 API key is deleted too: agents using it lose access at once.']);
		const all = deleteConsequence({
			roles: ['admin'],
			keys: 2,
			mayReturn: true,
			adminInvitations: 1
		});
		expect(all).toEqual([
			ENDS,
			'This user is an admin: the role goes with the account.',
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
		const only = { hasPassword: false, keys: 0, links: [gitlab, former] };
		expect(unlinkConsequence(only, gitlab, true)[0]).toContain('their only way to log in');
		expect(unlinkConsequence({ ...only, hasPassword: true }, gitlab, true)[0]).toContain(
			'no longer log in through it'
		);
		expect(unlinkConsequence(only, former, true)[0]).toContain(
			'https://old.example.com/realms/a, is no longer offered here'
		);
	});

	it('names the way back in by mail only where there is a mail server', () => {
		const only = { hasPassword: false, keys: 0, links: [gitlab] };
		expect(unlinkConsequence(only, gitlab, true)[0]).toContain('Forgot your password?');
		expect(unlinkConsequence(only, gitlab, false)[0]).not.toContain('Forgot your password?');
	});
});

describe('unlinkConsequence, with API keys', () => {
	it('says that they keep working, whatever becomes of the login', () => {
		const link = { configured: true, issuer: 'https://gitlab.example.com' };
		const user = { hasPassword: true, keys: 0, links: [link] };
		expect(unlinkConsequence(user, link, true)).toHaveLength(1);
		expect(unlinkConsequence({ ...user, keys: 1 }, link, true)[1]).toContain(
			'1 API key keeps working'
		);
		const former = { ...link, configured: false };
		const locked = { hasPassword: false, keys: 2, links: [former] };
		expect(unlinkConsequence(locked, former, true)[1]).toContain('2 API keys keep working');
	});
});

describe('resendConsequence', () => {
	const invitation = { expired: false, role: 'admin', roleLapsed: false };

	it('begins with the admin role where the invitation no longer gives it', () => {
		for (const mailed of [true, false]) {
			const lapsed = resendConsequence({ ...invitation, roleLapsed: true }, mailed);
			expect(lapsed[0]).toContain('This gives the admin role again');
			expect(lapsed.join(' ')).not.toContain('The role stays as it is');
		}
	});

	it('says that the role stays otherwise, and who vouches for an admin', () => {
		const admin = resendConsequence(invitation, true);
		expect(admin).toHaveLength(3);
		expect(admin[1]).toContain('you now vouch for the role');
		const user = resendConsequence({ ...invitation, role: null }, true);
		expect(user).toHaveLength(2);
		expect(user[1]).toContain('The role stays as it is');
	});

	it('tells a mailed link from one to pass on, and one that has expired', () => {
		expect(resendConsequence(invitation, true)[0]).toContain('the one sent before');
		expect(resendConsequence(invitation, false)[0]).toContain('pass it on yourself');
		const expired = { ...invitation, expired: true };
		expect(resendConsequence(expired, true)[0]).toContain('sent before has expired');
		expect(resendConsequence(expired, false)[0]).toContain('created before has expired');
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
