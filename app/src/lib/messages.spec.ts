import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import de from '../../messages/de.json';
import en from '../../messages/en.json';

describe('messages', () => {
	it('have every key in both languages', () => {
		expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
	});

	it('count one in the singular, and a thousand in the plural', () => {
		const requests = (count: number, locale: 'en' | 'de') =>
			m.requests_summary({ count }, { locale });
		expect(requests(1, 'en')).toBe('1 request in the last 90 days');
		expect(requests(1, 'de')).toBe('1 Anfrage in den letzten 90 Tagen');
		// Written as text it would be "1.000", which reads as one.
		expect(requests(1000, 'de')).toBe('1.000 Anfragen in den letzten 90 Tagen');
		const page = (snippets: number, tokens: number) =>
			m.source_page_line({ title: 'Deploy', snippets, tokens }, { locale: 'en' });
		expect(page(1, 1200)).toBe('Deploy: 1 snippet, 1,200 tokens');
		expect(page(3, 1)).toBe('Deploy: 3 snippets, 1 token');
	});

	it('quote names one way in each language', () => {
		const quotedOtherwise = (messages: object, otherwise: RegExp) =>
			Object.entries(messages).filter(([, text]) => otherwise.test(JSON.stringify(text)));
		expect(quotedOtherwise(en, /[„“”]/)).toEqual([]);
		// A straight quotation mark within a text is escaped, the ones around it are not.
		expect(quotedOtherwise(de, /\\"|”/)).toEqual([]);
	});

	// The words `.claude/rules/glossary-de.md` rules out, as far as a pattern can tell them.
	it('use the terms of the German glossary', () => {
		const ruledOut =
			/\bUser\b|Benutzer(?!name)|\bKonto|\bKonten|Zugangstoken|Access-Token|\bSource\b|\bPolling|[Ee]inloggen|Identitätsanbieter|Identity Provider|Single Sign-on|Verwaltung|Agenten|\bOwner|Dublette/;
		const found = Object.entries(de).filter(([, text]) => ruledOut.test(JSON.stringify(text)));
		expect(found).toEqual([]);
	});
});
