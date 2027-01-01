import { describe, expect, it } from 'vitest';
import { sourceAddress, sourceListAddress } from './source-address';

const url = new URL(
	'https://grimoire.example/manage/sources/3/pages?status=error&page=2&preview=a.md'
);

describe('the addresses beside the list of sources', () => {
	it('keep the search, filters, sort and page of the list, not the previewed page', () => {
		expect(sourceListAddress(url)).toBe('/manage/sources?status=error&page=2');
		expect(sourceAddress(url, 4)).toBe('/manage/sources/4?status=error&page=2');
		expect(sourceAddress(url, 'new')).toBe('/manage/sources/new?status=error&page=2');
	});

	it('name the tab and the page to preview', () => {
		expect(sourceAddress(url, 3, { tab: 'pages', preview: 'b/ü.md' })).toBe(
			'/manage/sources/3/pages?status=error&page=2&preview=b%2F%C3%BC.md'
		);
		expect(sourceAddress(new URL('https://grimoire.example/'), 3, { tab: 'settings' })).toBe(
			'/manage/sources/3/settings'
		);
		expect(sourceAddress(url, 3, { tab: 'settings', field: 'description' })).toBe(
			'/manage/sources/3/settings?status=error&page=2#description'
		);
	});
});
