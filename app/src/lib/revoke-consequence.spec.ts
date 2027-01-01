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

	it('begins with the lost access, then names the last use and the requests of all days', () => {
		const [first, used] = revokeConsequence({ ...USED, expired: false }, 'UTC');
		expect(first).toBe('Agents using it lose access at once. This cannot be undone.');
		expect(used).toContain('Oct 30, 2026');
		expect(used).toContain('1,234 requests');
	});

	it('claims no lost access for an expired key', () => {
		const [first, used] = revokeConsequence({ ...USED, expired: true }, 'UTC');
		expect(first).toBe('This cannot be undone.');
		expect(used).toMatch(/in the last 90 days\.$/);
	});

	it('says so when no agent has used the key', () => {
		expect(revokeConsequence({ lastUsedAt: null, requests: [], expired: false }, 'UTC')).toEqual([
			'No agent has used it yet. This cannot be undone.'
		]);
	});

	it('names the owner after that where it is given, and says so when there is none', () => {
		const second = (owner?: string | null) =>
			revokeConsequence({ ...USED, expired: false }, 'UTC', owner)[1];
		expect(second('ada@example.com')).toBe('It belongs to ada@example.com.');
		expect(second(null)).toBe('It belongs to nobody.');
		expect(second()).toMatch(/^Last used/);
	});
});
