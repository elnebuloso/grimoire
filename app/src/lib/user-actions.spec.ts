import { describe, expect, it } from 'vitest';
import { deleteConsequence, passwordLinkTexts } from './user-actions';

describe('deleteConsequence', () => {
	const ENDS = 'The account and all its sessions end at once. This cannot be undone.';

	it('names neither keys nor a provider where there are none', () => {
		expect(deleteConsequence({ keys: 0, links: [] })).toBe(ENDS);
		// Nobody logs in through a provider no longer offered.
		expect(deleteConsequence({ keys: 0, links: [{ configured: false }] })).toBe(ENDS);
	});

	it('counts the keys, and warns of a provider that may create the account again', () => {
		expect(deleteConsequence({ keys: 1, links: [] })).toBe(
			`${ENDS} 1 API key of this user is deleted too: agents using it lose access at once.`
		);
		const all = deleteConsequence({
			keys: 2,
			links: [{ configured: false }, { configured: true }]
		});
		expect(all).toContain('2 API keys of this user are deleted too');
		expect(all).toContain('the next login through it creates a new, empty one');
	});
});

describe('passwordLinkTexts', () => {
	const ada = { email: 'ada@example.com', hasPassword: true };

	it('says whether the link is mailed or to be passed on', () => {
		const mailed = passwordLinkTexts(ada, true);
		expect(mailed.label).toBe('Send password link');
		expect(mailed.consequence).toMatch(/^The link is mailed to ada@example.com at once\./);
		const shown = passwordLinkTexts(ada, false);
		expect(shown.label).toBe('Create password link');
		expect(shown.consequence).toMatch(/^No mail server is set up: pass on the link yourself\./);
	});

	it('speaks of the present password only where there is one', () => {
		expect(passwordLinkTexts(ada, true).consequence).toContain('the present password');
		expect(passwordLinkTexts({ ...ada, hasPassword: false }, true).consequence).not.toContain(
			'the present password'
		);
	});
});
