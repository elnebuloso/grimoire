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
