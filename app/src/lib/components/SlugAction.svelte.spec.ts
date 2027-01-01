import type { ActionResult, SubmitFunction } from '$app/forms';
import { flushSync, mount, tick, unmount } from 'svelte';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { clearMessage, message } from '#lib/message.svelte.js';
import SlugAction from './SlugAction.svelte';

type Answer = Exclude<Awaited<ReturnType<SubmitFunction>>, void>;
type Result = ActionResult;

// The requests that got through, each waiting for the answer the test gives.
const requests: { action: string; answer: (result: Result) => Promise<void> }[] = [];

vi.mock('$app/navigation', () => ({ goto: () => {}, invalidateAll: async () => {} }));
vi.mock('$app/forms', () => ({
	enhance: (form: HTMLFormElement, submit: SubmitFunction) => {
		form.addEventListener('submit', async (event) => {
			event.preventDefault();
			let cancelled = false;
			const done = (await submit({
				action: new URL(form.action),
				formData: new FormData(form),
				formElement: form,
				controller: new AbortController(),
				submitter: event.submitter,
				cancel: () => (cancelled = true)
			})) as Answer;
			if (cancelled) return;
			requests.push({
				action: form.getAttribute('action')!,
				answer: async (result) =>
					done({
						result,
						action: new URL(form.action),
						formData: new FormData(form),
						formElement: form,
						update: async () => {}
					})
			});
		});
	}
}));

const success: Result = { type: 'success', status: 200, location: '' };
const refused = (field: string): Result => ({
	type: 'failure',
	status: 400,
	location: '',
	data: { error: `Refused: ${field}`, field }
});

let action: ReturnType<typeof mount>;
beforeEach(() => {
	requests.length = 0;
	clearMessage();
	action = mount(SlugAction, {
		target: document.body,
		props: { source: { name: 'Billing docs', slug: 'billing' }, address: '/source' }
	});
	flushSync();
});
afterEach(() => unmount(action));

const dialog = () => document.querySelector<HTMLDialogElement>('dialog[open]')!;
const button = (name: string) =>
	[...dialog().querySelectorAll('button')].find(({ textContent }) => textContent.trim() === name)!;
const field = () => dialog().querySelector<HTMLInputElement>('input:not([type=hidden])')!;
function type(text: string) {
	field().value = text;
	field().dispatchEvent(new InputEvent('input', { bubbles: true }));
	flushSync();
}
async function press(name: string) {
	button(name).click();
	await tick();
}
const escape = () => {
	const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
	dialog().dispatchEvent(event);
	return event;
};

async function confirmChange() {
	document.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')!.click();
	flushSync();
	type('invoices');
	await press('Continue');
	await requests[0].answer(success);
	expect(dialog().querySelector('h2')!.textContent).toContain('to invoices?');
	type('billing');
	await press('Change the slug');
	expect(requests.map((request) => request.action)).toEqual([
		'/source?/checkSlug',
		'/source?/slug'
	]);
}

it('waits for the answer once confirmed, and sends one request only', async () => {
	await confirmChange();
	expect(button('Cancel').disabled).toBe(true);
	expect(escape().defaultPrevented).toBe(true);
	expect(button('Change the slug').ariaBusy).toBe('true');
	expect(button('Change the slug').disabled).toBe(false);
	await press('Change the slug');
	expect(requests).toHaveLength(2);

	await requests[1].answer(success);
	expect(dialog()).toBeNull();
	expect(message.current).toMatchObject({ failed: false });
});

it('goes back to the slug when that was taken meanwhile, until it is changed', async () => {
	await confirmChange();
	await requests[1].answer(refused('slug'));
	await expect.poll(() => document.activeElement === field()).toBe(true);
	expect(document.querySelectorAll('dialog[open]')).toHaveLength(1);
	expect(field().name).toBe('slug');
	expect(field().value).toBe('invoices');
	expect(field().ariaInvalid).toBe('true');
	type('invoices-2');
	expect(field().ariaInvalid).toBeNull();
});

it('drops the refusal of the confirmation once that is typed again', async () => {
	await confirmChange();
	await requests[1].answer(refused('confirmation'));
	expect(field().ariaInvalid).toBe('true');
	expect(button('Cancel').disabled).toBe(false);
	type('billin');
	expect(field().ariaInvalid).toBeNull();
});

it('closes again after a long wait, and says a later refusal on the page', async () => {
	const real = window.setTimeout;
	window.setTimeout = ((run: () => void, delay?: number) =>
		real(run, delay === 20_000 ? 0 : delay)) as typeof window.setTimeout;
	try {
		await confirmChange();
		await expect.poll(() => button('Cancel').disabled).toBe(false);
	} finally {
		window.setTimeout = real;
	}
	await press('Cancel');
	expect(dialog()).toBeNull();
	await requests[1].answer(refused('slug'));
	expect(dialog()).toBeNull();
	expect(message.current).toMatchObject({ text: 'Refused: slug', failed: true });
});
