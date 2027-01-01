import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ActionResult } from '$app/forms';
import { goto, invalidateAll } from '$app/navigation';
import { focusRefusal, submitWithMessage } from './forms';
import { clearMessage, message, say } from './message.svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(async () => {}),
	invalidateAll: vi.fn(async () => {})
}));

/** A form with a field and a submit button, as a page renders it. */
function form() {
	const element = document.createElement('form');
	element.innerHTML = '<input name="name"><input name="email"><button>Save</button>';
	document.body.replaceChildren(element);
	return { element, button: element.querySelector('button')! };
}

/** Runs a submit through `submitWithMessage` as `enhance` would, with the action's `result`. */
async function submit(
	options: Parameters<typeof submitWithMessage>[0],
	result: ActionResult,
	action = new URL('?/save', location.href)
) {
	const { element, button } = form();
	button.focus();
	const update = vi.fn(async () => {});
	const after = submitWithMessage(options)({
		submitter: button,
		formElement: element,
		action
	} as never);
	expect(button.disabled).toBe(true);
	expect(button.getAttribute('aria-busy')).toBe('true');
	// A browser takes the focus from a disabled button with the next frame.
	await vi.waitFor(() => expect(document.activeElement).toBe(document.body));
	await (after as (input: unknown) => Promise<void>)({ result, formElement: element, update });
	return { element, button, update };
}

beforeEach(() => {
	clearMessage();
	vi.mocked(invalidateAll).mockClear();
	vi.mocked(goto).mockClear();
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
		expect(document.activeElement).toBe(button);
	});

	it('stays on the list a form posted from to the page of an entry, which leads back to itself', async () => {
		const { update } = await submit(
			{ success: () => 'Sync started.' },
			{ type: 'redirect', status: 303, location: '/manage/sources/3' },
			new URL('/manage/sources/3?/sync', location.href)
		);

		expect(invalidateAll).toHaveBeenCalledOnce();
		expect(update).not.toHaveBeenCalled();
		expect(message.current?.text).toBe('Sync started.');
	});

	it('says it only once the page is done with the result, such as showing another list', async () => {
		let said: unknown = 'not run';
		await submit(
			{
				success: () => 'Removed.',
				onsuccess: async () => {
					await new Promise((resolve) => setTimeout(resolve));
					said = message.current;
				}
			},
			{ type: 'success', status: 200, location: '/manage/missed-queries' }
		);

		expect(said).toBeUndefined();
		expect(message.current?.text).toBe('Removed.');
	});

	it('leaves a button alone that the refresh marked as busy with something that goes on', async () => {
		vi.mocked(invalidateAll).mockImplementationOnce(async () => {
			const button = document.querySelector('button')!;
			button.setAttribute('aria-disabled', 'true');
			button.setAttribute('aria-busy', 'true');
		});
		const { button } = await submit(
			{},
			{ type: 'redirect', status: 303, location: location.pathname }
		);

		expect(button.getAttribute('aria-disabled')).toBe('true');
		expect(button.getAttribute('aria-busy')).toBe('true');
		expect(document.activeElement).toBe(button);
	});

	it('posts nothing from a button marked as disabled', () => {
		say('Sync started.');
		const { element, button } = form();
		button.setAttribute('aria-disabled', 'true');
		const cancel = vi.fn();

		submitWithMessage()({ submitter: button, formElement: element, cancel } as never);

		expect(cancel).toHaveBeenCalledOnce();
		expect(message.current?.text).toBe('Sync started.');
		expect(button.disabled).toBe(false);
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

	// As `enhance` reports it: the address the browser followed the redirect to, or a path.
	it.each([`${location.origin}/login?next=%2Faccount&ended`, '/login?next=%2Faccount&ended'])(
		'takes the way to the login, %s, for an ended session and never for a success',
		async (address) => {
			const onsuccess = vi.fn();
			const { update } = await submit(
				{ success: () => 'Password changed.', at: 'password', atNextPage: 'panel', onsuccess },
				{ type: 'redirect', status: 303, location: address }
			);

			expect(onsuccess).not.toHaveBeenCalled();
			expect(update).not.toHaveBeenCalled();
			// Back to the page as it was open, not to the address of the action.
			const next = encodeURIComponent(location.pathname + location.search);
			expect(goto).toHaveBeenCalledWith(`/login?next=${next}&ended`, { refreshAll: true });
			// Still here, where leaving was refused for the sake of what is not saved.
			expect(message.current).toMatchObject({ at: 'password', failed: true });
			expect(message.current?.text).toContain('nothing was changed');
		}
	);

	it('says so where the form wants it on the page it leads to', async () => {
		await submit(
			{ success: () => 'Created.', at: 'save', atNextPage: 'panel' },
			{ type: 'redirect', status: 303, location: '/elsewhere' }
		);

		expect(message.current).toEqual({ text: 'Created.', at: 'panel', failed: false });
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
				data: { error: 'Enter a complete email address, such as name@example.com.', field: 'email' }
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

	it('returns the focus to the button after a refusal that names no field', async () => {
		const { button } = await submit(
			{},
			{
				type: 'failure',
				status: 400,
				location: '/manage/sources/new',
				data: { error: 'The Git server could not be reached.' }
			}
		);

		expect(document.activeElement).toBe(button);
	});

	it.each([500, undefined])(
		'keeps the page and says so when the server fails, with status %s',
		async (status) => {
			const onsuccess = vi.fn();
			const result = { type: 'error', status, error: { message: 'Failed to fetch' } } as const;
			const { button, update } = await submit({ at: 'save', onsuccess }, result as ActionResult);

			expect(update).not.toHaveBeenCalled();
			expect(message.current).toEqual({
				text: 'The server did not answer or reported an error. Try again.',
				at: 'save',
				failed: true
			});
			expect(onsuccess).not.toHaveBeenCalled();
			expect(document.activeElement).toBe(button);
		}
	);

	it('gives a failed request to onfailure too', async () => {
		const onfailure = vi.fn();
		const { update } = await submit({ onfailure }, {
			type: 'error',
			error: { message: 'Failed to fetch' }
		} as ActionResult);

		expect(onfailure).toHaveBeenCalledWith({
			error: 'The server did not answer or reported an error. Try again.'
		});
		expect(update).not.toHaveBeenCalled();
		expect(message.current).toBeUndefined();
	});

	it('says what the form has to say when no answer came', async () => {
		const onfailure = vi.fn();
		const noAnswer = 'It may exist already.';
		const result = { type: 'error', error: { message: 'Failed to fetch' } } as ActionResult;
		await submit({ onfailure, noAnswer }, result);

		expect(onfailure).toHaveBeenCalledWith({ error: noAnswer });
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

	it('lets the page show that what it was about is gone, without a message', async () => {
		const { button, update } = await submit(
			{ success: () => 'Saved.' },
			{ type: 'error', status: 404, error: { message: 'Not Found' } as App.Error }
		);

		expect(update).toHaveBeenCalledWith({ reset: false, navigate: false });
		expect(message.current).toBeUndefined();
		expect(button.disabled).toBe(false);
	});
});

describe('the focus after a success', () => {
	/** Applies the answer as SvelteKit does: to the element marked `autofocus`, else to none. */
	const answer = async () => {
		const marked = document.querySelector<HTMLElement>('[autofocus]');
		if (marked) marked.focus();
		else (document.activeElement as HTMLElement).blur();
	};
	/** Sends the form from `focused`, runs `meanwhile` and answers. */
	async function save(
		{ element, button }: ReturnType<typeof form>,
		focused: HTMLElement,
		meanwhile = () => {}
	) {
		focused.focus();
		const after = submitWithMessage()({ submitter: button, formElement: element } as never);
		meanwhile();
		await (after as (input: unknown) => Promise<void>)({
			result: { type: 'success', status: 200 },
			formElement: element,
			update: answer
		});
	}
	const field = (name: string) => document.querySelector<HTMLElement>(`[name="${name}"]`)!;

	it('stays in the field Enter was pressed in', async () => {
		const page = form();
		await save(page, field('name'));
		expect(document.activeElement).toBe(field('name'));
	});

	it('stays in the field the user went on to', async () => {
		const page = form();
		await save(page, field('name'), () => field('email').focus());
		expect(document.activeElement).toBe(field('email'));
	});

	it('goes to the button once the dialog that asked is closed', async () => {
		const page = form();
		const dialog = document.createElement('dialog');
		dialog.innerHTML = '<button type="button">Save as public</button>';
		document.body.append(dialog);
		dialog.showModal();
		await save(page, dialog.querySelector('button')!, () => dialog.close());
		expect(document.activeElement).toBe(page.button);
	});

	it('does not go to a field that was refused before', async () => {
		const page = form();
		field('email').setAttribute('autofocus', '');
		await save(page, page.button);
		expect(document.activeElement).toBe(page.button);
	});
});

describe('focusRefusal', () => {
	it('keeps the field in view when its message stands far above it', async () => {
		const { element } = form();
		element.innerHTML = `<div style="height: 100px; overflow-y: auto">
			<p id="why">Confirm the overlap.</p><div style="height: 1000px"></div>
			<input type="checkbox" name="confirm" aria-describedby="why" /></div>`;
		const view = element.firstElementChild!.getBoundingClientRect();

		await focusRefusal(element, 'confirm');

		const box = element.querySelector('input')!;
		expect(document.activeElement).toBe(box);
		expect(box.getBoundingClientRect().bottom).toBeLessThanOrEqual(view.bottom);
	});
});
