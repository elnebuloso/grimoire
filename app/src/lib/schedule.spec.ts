import { describe, it, expect } from 'vitest';
import { describeRuns, upcomingRuns } from './schedule';

const NOW = new Date('2026-11-06T12:00:00.000Z');

describe('upcomingRuns', () => {
	it('lists the next runs in the time zone, skipping the weekend', () => {
		expect(
			upcomingRuns('0 6 * * 1-5', 'Europe/Berlin', NOW)?.map((run) => run.toISOString())
		).toEqual(['2026-11-09T05:00:00.000Z', '2026-11-10T05:00:00.000Z', '2026-11-11T05:00:00.000Z']);
	});

	it('has none for an invalid expression, a seconds field or a date that never comes', () => {
		expect(upcomingRuns('every morning', 'UTC', NOW)).toBeUndefined();
		expect(upcomingRuns('0 0 6 * * *', 'UTC', NOW)).toBeUndefined();
		expect(upcomingRuns('0 6 30 2 *', 'UTC', NOW)).toBeUndefined();
	});
});

describe('describeRuns', () => {
	it('names the next runs in the time zone of the instance', () => {
		const after = new Date('2026-10-30T12:00:00.000Z');
		expect(describeRuns('0 6 * * *', 'en', 'Europe/Berlin', after)).toMatch(
			/^Sat,\u00A0Oct\u00A031,\u00A006:00\sAM · Sun,\u00A0Nov\u00A01,\u00A006:00\sAM · Mon,\u00A0Nov\u00A02,\u00A006:00\sAM$/
		);
		expect(describeRuns('every morning', 'en', 'UTC', after)).toBeUndefined();
	});

	it('names a day once, as the time zone of the instance has it', () => {
		const after = new Date('2026-10-30T22:30:00.000Z');
		const runs = (timeZone: string) =>
			describeRuns('*/20 * * * *', 'de', timeZone, after)?.replaceAll('\u00A0', ' ');
		expect(runs('UTC')).toBe('Fr., 30. Okt., 22:40 · 23:00 · 23:20');
		expect(runs('Europe/Berlin')).toBe('Fr., 30. Okt., 23:40 · Sa., 31. Okt., 00:00 · 00:20');
	});
});
