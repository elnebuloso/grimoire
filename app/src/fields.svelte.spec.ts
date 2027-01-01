import { beforeAll, describe, expect, it } from 'vitest';

// Loaded by a tag, as in app.html: it is no part of the bundle.
beforeAll(
	() =>
		new Promise((resolve, reject) => {
			const script = document.createElement('script');
			script.src = '/fields.js';
			script.onload = resolve;
			script.onerror = reject;
			document.head.append(script);
		})
);

const get = (id: string) => document.getElementById(id) as HTMLInputElement;
const typeInto = (id: string) => get(id).dispatchEvent(new Event('input', { bubbles: true }));

describe('the refusal of a field on a page of getting in', () => {
	const show = (attributes = 'data-getting-in') => {
		document.body.innerHTML = `<div ${attributes}>
			<input id="email" aria-invalid="true" aria-describedby="login-error">
			<input id="password" aria-invalid="true" aria-describedby="login-error hint">
			<input id="token" aria-invalid="true" aria-describedby="token-error">
			<p id="login-error" role="alert">Wrong email address or password.</p>
			<p id="token-error" role="alert">Wrong setup token.</p>
			<p id="hint">Enter it again.</p>
		</div>`;
	};

	it('goes with the first change, from every field it is about, and leaves the others', () => {
		show();
		typeInto('email');

		for (const id of ['email', 'password']) expect(get(id).ariaInvalid).toBeNull();
		expect(get('login-error').checkVisibility()).toBe(false);
		expect(get('password').getAttribute('aria-describedby')).toBe('hint');
		expect(get('hint').checkVisibility()).toBe(true);
		expect(get('token').ariaInvalid).toBe('true');
		expect(get('token-error').checkVisibility()).toBe(true);
	});

	it('stays when the change is in a field without one', () => {
		show();
		get('email').removeAttribute('aria-describedby');
		typeInto('email');
		expect(get('login-error').checkVisibility()).toBe(true);
	});

	it('stays when the change is in a field that only points to it', () => {
		show();
		get('email').removeAttribute('aria-invalid');
		typeInto('email');
		expect(get('password').ariaInvalid).toBe('true');
		expect(get('login-error').checkVisibility()).toBe(true);
	});

	it('is left to the page itself elsewhere', () => {
		show('');
		typeInto('email');
		expect(get('email').ariaInvalid).toBe('true');
		expect(get('login-error').checkVisibility()).toBe(true);
	});
});

describe('a form on a page of getting in', () => {
	const show = (attributes = 'data-getting-in') => {
		document.body.innerHTML = `<div ${attributes}><form><button>Create the account</button></form></div>`;
		// The page of the test must stay: this stands for the browser that sends the form.
		let sent = 0;
		document.querySelector('form')!.addEventListener('submit', (event) => {
			if (!event.defaultPrevented) sent++;
			event.preventDefault();
		});
		return { button: document.querySelector('button')!, sent: () => sent };
	};

	it('is sent once, however often its button is pressed, and shows that it is', () => {
		const { button, sent } = show();
		button.click();
		button.click();
		expect(sent()).toBe(1);
		expect(button.ariaBusy).toBe('true');
	});

	it('can be sent again on the way back to its page', () => {
		const { button, sent } = show();
		button.click();
		window.dispatchEvent(new Event('pageshow'));
		expect(button.ariaBusy).toBeNull();
		button.click();
		expect(sent()).toBe(2);
	});

	it('is left to the page itself elsewhere', () => {
		const { button, sent } = show('');
		button.click();
		button.click();
		expect(sent()).toBe(2);
	});
});
