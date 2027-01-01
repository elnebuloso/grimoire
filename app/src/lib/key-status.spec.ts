import { describe, expect, it } from 'vitest';
import { expiryStatus, keyStatuses } from './key-status';

const TODAY = '2026-10-30';

describe('expiryStatus', () => {
	it.each([
		[null, undefined],
		['2026-10-29', 'expired'],
		['2026-10-30', 'soon'],
		['2026-11-13', 'soon'],
		['2026-11-14', undefined]
	])('says of a key valid until %s: %s', (validUntil, status) => {
		expect(expiryStatus(validUntil, TODAY)).toBe(status);
	});
});

describe('keyStatuses', () => {
	const statuses = (
		lastUsedAt: string | null,
		validUntil: string | null = null,
		timeZone = 'UTC'
	) => keyStatuses({ lastUsedAt, validUntil }, TODAY, timeZone);

	it('counts a key as unused that was never used, or not in the last 90 days', () => {
		expect(statuses(null)).toEqual(['unused']);
		expect(statuses('2026-08-01T23:59:59.000Z')).toEqual(['unused']);
		expect(statuses('2026-08-02T00:00:00.000Z')).toEqual([]);
	});

	it('takes the day of the last use in the time zone of the instance', () => {
		// Already 2 August in Berlin.
		expect(statuses('2026-08-01T22:30:00.000Z', null, 'Europe/Berlin')).toEqual([]);
	});

	it('gives a key everything that holds for it', () => {
		expect(statuses(null, '2026-10-29')).toEqual(['expired', 'unused']);
		expect(statuses(null, '2026-10-30')).toEqual(['soon', 'unused']);
		expect(statuses('2026-10-28T12:00:00.000Z', '2026-10-29')).toEqual(['expired']);
	});
});
