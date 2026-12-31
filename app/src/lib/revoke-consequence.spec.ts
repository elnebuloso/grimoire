import { describe, expect, it } from 'vitest';
import { revokeConsequence } from './revoke-consequence';

describe('revokeConsequence', () => {
	it('names the last use and the requests of all days', () => {
		const key = {
			lastUsedAt: '2026-10-30T12:00:00.000Z',
			requests: [
				{ day: '2026-10-30', requests: 1200 },
				{ day: '2026-10-29', requests: 34 }
			]
		};
		const text = revokeConsequence(key, 'UTC');
		expect(text).toContain('Oct 30, 2026');
		expect(text).toContain('1,234 requests');
	});

	it('says so when no agent has used the key', () => {
		expect(revokeConsequence({ lastUsedAt: null, requests: [] }, 'UTC')).toBe(
			'No agent has used it yet.'
		);
	});
});
