import { beforeEach, describe, expect, it } from 'vitest';
import { rememberRow } from './row-focus';

const get = (id: string) => document.getElementById(id)!;

beforeEach(() => {
	const row = (name: string) => `<tr id="row-${name}"><td>
		<button id="dots-${name}" popovertarget="menu-${name}">…</button>
		<div id="menu-${name}" popover><form id="form-${name}"></form></div></td></tr>`;
	document.body.innerHTML = `<h1 tabindex="-1">Sources</h1>
		<table><tbody>${['a', 'b', 'c'].map(row).join('')}</tbody></table>`;
});

describe('the focus after an action in the menu of a row', () => {
	it.each([
		[['form-b'], 'dots-b'],
		[['row-b'], 'dots-c'],
		[['row-b', 'row-c'], 'dots-a']
	])('with %j gone goes to %s', (gone, target) => {
		const returnFocus = rememberRow(get('form-b'));
		for (const id of gone) get(id).remove();
		returnFocus();
		expect(document.activeElement).toBe(get(target));
	});

	it('goes to the title of the page once no row is left', () => {
		const returnFocus = rememberRow(get('form-b'));
		document.querySelector('table')!.remove();
		returnFocus();
		expect(document.activeElement).toBe(document.querySelector('h1'));
	});
});
