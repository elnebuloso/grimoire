import { describe, expect, it } from 'vitest';
import { areaOf } from './areas.js';

describe('areaOf', () => {
	it('places a path by its first segment', () => {
		expect(areaOf('/manage')).toBe('manage');
		expect(areaOf('/manage/sources/3')).toBe('manage');
		expect(areaOf('/account/api-keys')).toBe('keys');
		expect(areaOf('/account')).toBe('account');
		expect(areaOf('/')).toBe('start');
	});

	it('places a page that does not exist in no area', () => {
		expect(areaOf('/no/such/page')).toBeUndefined();
	});

	it('does not take a longer segment for the area', () => {
		expect(areaOf('/managers')).toBeUndefined();
		expect(areaOf('/accounts')).toBeUndefined();
	});
});
