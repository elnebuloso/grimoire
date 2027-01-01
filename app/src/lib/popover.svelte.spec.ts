import { afterEach, describe, expect, it } from 'vitest';
import { closeOnLeave, placePopover } from './popover.js';

const GAP = 4;
const BUTTON = 30;

/** Opens a popover of `height` from a button whose upper edge is at `top` of the window. */
async function open(top: number, height: number) {
	document.body.innerHTML = `
		<button popovertarget="menu" style="position: absolute; top: ${top + scrollY}px; height: ${BUTTON}px; box-sizing: border-box">…</button>
		<div id="menu" popover style="position: absolute; inset: auto; margin: 0; padding: 0; border: 0; height: ${height}px"></div>`;
	const button = document.querySelector('button')!;
	const menu = document.getElementById('menu')!;
	menu.addEventListener('beforetoggle', (event) => placePopover(event, button, menu, GAP));
	button.click();
	await new Promise(requestAnimationFrame);
	return menu;
}

afterEach(() => {
	document.body.innerHTML = '';
	document.body.style.height = '';
});

describe('closeOnLeave', () => {
	it('closes once the focus is on something else, not on its button, within it or nowhere', () => {
		document.body.innerHTML = `
			<button id="button" popovertarget="menu">…</button>
			<div id="menu" popover><button id="one">One</button><button id="two">Two</button></div>
			<button id="next">Next</button>`;
		const element = (id: string) => document.getElementById(id)!;
		const [button, menu] = [element('button'), element('menu')];
		for (const part of [button, menu])
			part.addEventListener('focusout', (event) => closeOnLeave(event, button, menu));
		const isOpen = () => menu.matches(':popover-open');

		button.focus();
		button.click();
		for (const id of ['one', 'two', 'button', 'two']) {
			element(id).focus();
			expect(isOpen()).toBe(true);
		}
		element('two').blur();
		expect(isOpen()).toBe(true);
		for (const last of ['two', 'button']) {
			if (!isOpen()) menu.showPopover();
			element(last).focus();
			element('next').focus();
			expect(isOpen()).toBe(false);
			expect(document.activeElement).toBe(element('next'));
		}
	});
});

describe('placePopover', () => {
	it('opens below the button', async () => {
		const menu = await open(100, 80);
		expect(menu.getBoundingClientRect().top).toBe(100 + BUTTON + GAP);
	});

	it('opens above the button where the window ends below it, on a scrolled page too', async () => {
		document.body.style.height = '5000px';
		window.scrollTo(0, 300);
		const top = innerHeight - BUTTON - 10;
		const menu = await open(top, 80);
		expect(scrollY).toBe(300);
		expect(menu.getBoundingClientRect().bottom).toBe(top - GAP);
	});

	it('stays below where neither side has room', async () => {
		const top = Math.round(innerHeight / 2);
		const menu = await open(top, innerHeight);
		expect(menu.getBoundingClientRect().top).toBe(top + BUTTON + GAP);
	});

	it('leaves a popover alone that closed at once', async () => {
		const top = innerHeight - BUTTON;
		const opened = open(top, 80);
		const menu = document.getElementById('menu')!;
		menu.hidePopover();
		await opened;
		expect(menu.style.top).toBe(`${top + scrollY + BUTTON + GAP}px`);
	});
});
