import { describe, expect, it } from 'vitest';
import { themeAttribute, themeFrom } from './theme';

describe('themeFrom', () => {
	it.each(['system', 'light', 'dark'])('keeps the picked %s over the default', (picked) => {
		expect(themeFrom(picked, 'dark')).toBe(picked);
		expect(themeFrom(picked, 'light')).toBe(picked);
	});

	it.each([undefined, '', 'dark" onload="alert(1)'])('takes the default for %j', (cookie) => {
		expect(themeFrom(cookie, 'light')).toBe('light');
	});
});

describe('themeAttribute', () => {
	it('sets the scheme on the page, and none to follow the system', () => {
		expect(themeAttribute('light')).toBe('data-theme="light"');
		expect(themeAttribute('dark')).toBe('data-theme="dark"');
		expect(themeAttribute('system')).toBe('');
	});
});
