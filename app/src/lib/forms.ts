import type { ActionResult, SubmitFunction } from '$app/forms';
// Not `refreshAll`: Storybook's stand-in for `$app/navigation` lacks it, and every component with a
// form imports this module. Both rerun all loads; `invalidateAll` also clears `page.state`, unused here.
import { goto, invalidateAll } from '$app/navigation';
import { tick } from 'svelte';
import { m } from '#lib/paraglide/messages.js';
import { isLogin, loginReturningTo } from '#lib/login-address.js';
import { clearMessage, say } from '#lib/message.svelte.js';

/**
 * To the login, which says that the session had ended and that nothing was changed, and from there
 * back to this page as it is open. A page that keeps the user for what is not saved says it itself,
 * in the `Message` named `at`.
 */
export async function logInAgain(at?: string) {
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved there
	await goto(loginReturningTo(location, { ended: true }), { refreshAll: true });
	if (!isLogin(location.href)) say(m.login_session_ended(), { at, failed: true });
}

/** What a submit function hands back to run once the action answered. */
export type SubmitResult = Exclude<Awaited<ReturnType<SubmitFunction>>, void>;

/**
 * How every form action refuses: the message, and the name of the field it is about. The page
 * shows it at that field, or beside the button without one; the submit handler moves the focus.
 */
export interface Refusal {
	error: string;
	field?: string;
}

/** A refusal of the current password: whether a link for a new one is offered with it, and after what. */
export type Forgettable = Refusal & { forgotten?: 'wrong' | 'blocked' };

/** The message for `field`, when the refusal is about it. */
export function fieldError(
	refusal: Partial<Refusal> | null | undefined,
	field: string
): string | undefined {
	return refusal?.field === field ? refusal.error : undefined;
}

/** The message for `field` among several refusals; without one, the message about the whole form. */
export function errorAmong(refusals: Refusal[] | undefined, field?: string): string | undefined {
	return refusals?.find((refusal) => refusal.field === field)?.error;
}

/**
 * The attributes of a field with the message `error` below it, read before the field's own hint.
 * `autofocus` is for the pages without JavaScript, which come back as a new page.
 */
export function errorAttributes(
	error: string | undefined,
	errorId: string,
	hintId?: string | null
) {
	if (!error) return hintId ? { 'aria-describedby': hintId } : {};
	return {
		'aria-invalid': true,
		'aria-describedby': hintId ? `${errorId} ${hintId}` : errorId,
		autofocus: true
	} as const;
}

/** A refusal with the rest of what the action sent back, such as the values to fill in again. */
export type RefusalData = Refusal & Record<string, unknown>;

interface SubmitOptions {
	/** What to say after a successful result; nothing when it returns undefined. */
	success?: (result: ActionResult) => string | undefined;
	/** The `Message` that says it, by default the one below the page's title. */
	at?: string;
	/** The `Message` that says it after a redirect to another page, by default the one below its title. */
	atNextPage?: string;
	/** Empty the form after success, for forms that create something. */
	reset?: boolean;
	/** Runs after a successful result was applied, with that result; the message waits for it. */
	onsuccess?: (result: ActionResult) => unknown;
	/**
	 * Takes a refusal instead of the page: given, the page's `form` stays as it was, e.g. for a
	 * dialog that shows the refusal itself.
	 */
	onfailure?: (data: RefusalData | undefined) => void;
	/** What to say when the server failed or gave no answer, where trying again is not all there is to it. */
	noAnswer?: string;
}

/**
 * The submit handler of every form on a page with JavaScript: the button shows that its action is
 * running, the page stays where it is and only refreshes its data, and a `Message` says what was
 * done; so does a form that posts to the page of an entry from the list beside it. On the same page the text is taken after the refresh, so it can read the page's new data. A
 * refusal moves the focus to the field it names, once the page marked it. A server that fails or
 * cannot be reached is a message too: the page would give way to the error page, with all that was
 * entered. Nor is the way to the login a success: the session had ended, and the action never ran.
 * Else the focus stays where it was, or on the button that was pressed. A button marked
 * `aria-disabled` posts nothing.
 */
export function submitWithMessage({
	success,
	at,
	atNextPage,
	reset = false,
	onsuccess,
	onfailure,
	noAnswer = m.error_server_failed()
}: SubmitOptions = {}): SubmitFunction {
	return ({ submitter, formElement: form, action, cancel }) => {
		if (submitter?.getAttribute('aria-disabled') === 'true') {
			cancel();
			return;
		}
		clearMessage();
		// A date typed only in part is sent as none at all, which for an expiry means never.
		const partial = [...form.elements].find(
			(element): element is HTMLInputElement =>
				element instanceof HTMLInputElement && element.validity.badInput
		);
		if (partial && onfailure) {
			cancel();
			onfailure({ error: m.error_date_incomplete(), field: partial.name });
			void focusRefusal(form, partial.name);
			return;
		}
		// Svelte never takes it back, and SvelteKit moves the focus there after every later success.
		for (const field of document.querySelectorAll('[autofocus]'))
			field.removeAttribute('autofocus');
		const button = submitter instanceof HTMLButtonElement ? submitter : null;
		const focused = document.activeElement;
		button?.setAttribute('aria-busy', 'true');
		if (button) button.disabled = true;
		return async ({ result, formElement, update }) => {
			// Perhaps moved on since, by the user or a dialog that closed.
			const focusedLast = document.activeElement;
			let text: string | undefined;
			let place = at;
			try {
				if (result.type === 'redirect' && isLogin(result.location)) {
					await logInAgain(at);
					return;
				}
				if (
					result.type === 'redirect' &&
					[location.pathname, action.pathname].includes(result.location)
				) {
					// Back to the page it was sent from, or as that page would: refreshed in place.
					await invalidateAll();
					if (reset) formElement.reset();
					text = success?.(result);
				} else if (result.type === 'redirect') {
					// To another page: the text is taken before this form is gone, and said over there.
					text = success?.(result);
					place = atNextPage;
					await update({ reset });
				} else if (result.type === 'failure') {
					const data = result.data as RefusalData | undefined;
					if (onfailure) onfailure(data);
					else await update({ reset, navigate: false });
					await focusRefusal(formElement, data?.field);
					return;
				} else if (result.type === 'error' && (result.status ?? 500) >= 500) {
					if (onfailure) {
						onfailure({ error: noAnswer });
						await focusRefusal(formElement);
					} else say(noAnswer, { at, failed: true });
					return;
				} else {
					await update({ reset, navigate: false });
					if (result.type === 'success') text = success?.(result);
				}
				if (result.type === 'success' || result.type === 'redirect') await onsuccess?.(result);
				// Once a dialog that `onsuccess` closes is gone: nothing behind it is announced before.
				await tick();
				if (text) say(text, { at: place });
			} finally {
				if (button) {
					// The refresh may have marked it as busy with something that goes on, such as a sync.
					if (button.getAttribute('aria-disabled') !== 'true') button.removeAttribute('aria-busy');
					button.disabled = false;
				}
				// Disabling the button dropped the focus, and so does SvelteKit after a success. A field or
				// dialog that took it meanwhile keeps it; one that is gone or hidden does not take it back.
				for (const element of [focusedLast, focused, button]) {
					if (document.activeElement !== document.body) break;
					if (element instanceof HTMLElement) element.focus({ preventScroll: true });
				}
			}
		};
	};
}

/** Moves the focus to the field a refusal marked, and its message into view. */
export async function focusRefusal(form: HTMLFormElement, field?: string) {
	await tick();
	// All controls of the form, also those in a dialog that belong to it by their `form` attribute.
	const controls = [...form.elements] as HTMLElement[];
	// The marked one first: of a group of radio buttons, the page marks the one the refusal is about.
	const target =
		controls.find((control) => control.getAttribute('aria-invalid') === 'true') ??
		(field ? controls.find((control) => control.getAttribute('name') === field) : undefined);
	target?.focus();
	const messageId = target?.getAttribute('aria-describedby')?.split(' ')[0];
	const message = messageId
		? document.getElementById(messageId)
		: form.querySelector('[role="alert"]');
	message?.scrollIntoView({ block: 'nearest' });
	// A message far from its field must not push that out of view.
	target?.scrollIntoView({ block: 'nearest' });
}
