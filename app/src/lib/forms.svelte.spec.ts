import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ActionResult } from '$app/forms';
import { invalidateAll } from '$app/navigation';
import { submitWithMessage } from './forms';
import { clearMessage, message, say } from './message.svelte';

vi.mock('$app/navigation', () => ({ invalidateAll: vi.fn(async () => {}) }));

/** A form with a field and a submit button, as a page renders it. */
function form() {
	const element = document.createElement('form');
	element.innerHTML = '<input name="name"><input name="email"><button>Save</button>';
	document.body.replaceChildren(element);
	return { element, button: element.querySelector('button')! };
}

/** Runs a submit through `submitWithMessage` as `enhance` would, with the action's `result`. */
async function submit(options: Parameters<typeof submitWithMessage>[0], result: ActionResult) {
	const { element, button } = form();
	const update = vi.fn(async () => {});
	const after = submitWithMessage(options)({ submitter: button, formElement: element } as never);
	expect(button.disabled).toBe(true);
	expect(button.getAttribute('aria-busy')).toBe('true');
	await (after as (input: unknown) => Promise<void>)({ result, formElement: element, update });
	return { element, button, update };
}

beforeEach(() => {
	clearMessage();
	vi.mocked(invalidateAll).mockClear();
});

describe('submitWithMessage', () => {
	it('refreshes in place and says so beside the button after a redirect back to the same page', async () => {
		const onsuccess = vi.fn();
		const { button, update } = await submit(
			{ success: () => 'Saved.', at: 'save', onsuccess },
			{ type: 'redirect', status: 303, location: location.pathname }
		);

		expect(invalidateAll).toHaveBeenCalledOnce();
		expect(update).not.toHaveBeenCalled();
		expect(message.current).toEqual({ text: 'Saved.', at: 'save', failed: false });
		expect(onsuccess).toHaveBeenCalledOnce();
		expect(button.disabled).toBe(false);
		expect(button.hasAttribute('aria-busy')).toBe(false);
	});

	it('says so below the title of the page it leads to', async () => {
		const { update } = await submit(
			{ success: () => 'Created.', at: 'save' },
			{ type: 'redirect', status: 303, location: '/elsewhere' }
		);

		expect(message.current).toEqual({ text: 'Created.', at: 'page', failed: false });
		expect(update).toHaveBeenCalledWith({ reset: false });
		expect(invalidateAll).not.toHaveBeenCalled();
	});

	it('hands a refusal to the page, drops the last message and focuses the field it names', async () => {
		say('Saved.');
		const onsuccess = vi.fn();
		const { element, update } = await submit(
			{ success: () => 'Saved.', onsuccess },
			{
				type: 'failure',
				status: 400,
				location: '/manage/users',
				data: { error: 'Enter an email address.', field: 'email' }
			}
		);

		expect(update).toHaveBeenCalledWith({ reset: false, navigate: false });
		expect(document.activeElement).toBe(element.querySelector('[name="email"]'));
		expect(message.current).toBeUndefined();
		expect(onsuccess).not.toHaveBeenCalled();
	});

	it('gives a refusal to onfailure instead, leaving the page as it is', async () => {
		const onfailure = vi.fn();
		const { element, update } = await submit(
			{ onfailure },
			{
				type: 'failure',
				status: 400,
				location: '/account/api-keys',
				data: { error: 'Choose a source.', field: 'name' }
			}
		);

		expect(onfailure).toHaveBeenCalledWith({ error: 'Choose a source.', field: 'name' });
		expect(update).not.toHaveBeenCalled();
		expect(document.activeElement).toBe(element.querySelector('[name="name"]'));
	});

	it('refuses a date typed only in part instead of sending none', () => {
		const { element, button } = form();
		const date = element.querySelector('[name="email"]')!;
		Object.defineProperty(date, 'validity', { value: { badInput: true } });
		const onfailure = vi.fn();
		const cancel = vi.fn();

		submitWithMessage({ onfailure })({ submitter: button, formElement: element, cancel } as never);

		expect(cancel).toHaveBeenCalledOnce();
		expect(onfailure).toHaveBeenCalledWith(expect.objectContaining({ field: 'email' }));
		expect(button.disabled).toBe(false);
	});

	it('lets the page show an error answer, without a message', async () => {
		const { button, update } = await submit(
			{ success: () => 'Saved.' },
			{ type: 'error', status: 500, error: { message: 'database is locked' } as App.Error }
		);

		expect(update).toHaveBeenCalledWith({ reset: false, navigate: false });
		expect(message.current).toBeUndefined();
		expect(button.disabled).toBe(false);
	});
});
