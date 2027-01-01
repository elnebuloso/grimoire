import { describe, expect, it } from 'vitest';
import { revokeConsequence } from './revoke-consequence';

describe('revokeConsequence', () => {
	const USED = {
		lastUsedAt: '2026-10-30T12:00:00.000Z',
		requests: [
			{ day: '2026-10-30', requests: 1200 },
			{ day: '2026-10-29', requests: 34 }
		]
	};

	it('names the last use and the requests of all days', () => {
		const text = revokeConsequence({ ...USED, expired: false }, 'UTC');
		expect(text).toContain('Oct 30, 2026');
		expect(text).toContain('1,234 requests');
		expect(text).toMatch(/Agents using it lose access at once\. This cannot be undone\.$/);
	});

	it('claims no lost access for an expired key', () => {
		const text = revokeConsequence({ ...USED, expired: true }, 'UTC');
		expect(text).toMatch(/in the last 90 days\. This cannot be undone\.$/);
	});

	it('says so when no agent has used the key', () => {
		expect(revokeConsequence({ lastUsedAt: null, requests: [], expired: false }, 'UTC')).toBe(
			'No agent has used it yet. This cannot be undone.'
		);
	});
});
