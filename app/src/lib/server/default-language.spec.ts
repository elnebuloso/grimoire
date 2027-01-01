import { describe, expect, it } from 'vitest';
import { cookieName, extractLocaleFromRequestAsync } from '#lib/paraglide/runtime.js';
import { setDefaultLanguage } from './default-language.js';

const languageFor = (headers: Record<string, string>) =>
	extractLocaleFromRequestAsync(new Request('https://grimoire.example/', { headers }));

describe('setDefaultLanguage', () => {
	it('goes before the language of the browser', async () => {
		setDefaultLanguage('de');
		expect(await languageFor({ 'accept-language': 'en-US' })).toBe('de');
		expect(await languageFor({ cookie: 'other=1' })).toBe('de');
	});

	it('leaves a picked language alone', async () => {
		setDefaultLanguage('de');
		expect(await languageFor({ cookie: `other=1; ${cookieName}=en` })).toBe('en');
	});

	it('leaves the language to the browser when it is empty', async () => {
		setDefaultLanguage('');
		expect(await languageFor({ 'accept-language': 'de-DE' })).toBe('de');
		expect(await languageFor({ 'accept-language': 'fr-FR' })).toBe('en');
	});
});
