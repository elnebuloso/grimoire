import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { message, say } from '#lib/message.svelte.js';
import Account from './+page.svelte';

vi.mock('$app/forms', () => ({ enhance: () => {} }));
vi.mock('$app/navigation', () => ({
	afterNavigate: () => {},
	beforeNavigate: () => {},
	goto: vi.fn(async () => {}),
	invalidateAll: () => {},
	snapshot: () => {}
}));

const gitlab = { issuer: 'https://gitlab.example.com', label: 'GitLab', configured: true };
const former = { issuer: 'https://old.example.com', label: 'old.example.com', configured: false };
const linkable = [
	{ key: 'entra', label: 'Microsoft' },
	{ key: 'google', label: 'Google' }
];

let account: ReturnType<typeof mount>;

function show(data: object, form: object | null = null) {
	account = mount(Account, {
		target: document.body,
		props: {
			data: {
				email: 'ada@example.com',
				admin: false,
				hasPassword: true,
				minPasswordLength: 12,
				resetByMail: true,
				passwordLinkMinutes: 60,
				links: [],
				linkable: [],
				...data
			},
			form
		} as unknown as ComponentProps<typeof Account>
	});
	flushSync();
}

const button = (name: string) =>
	[...document.querySelectorAll('button')].find(
		(element) => (element.ariaLabel ?? element.textContent.trim()) === name
	)!;

afterEach(() => unmount(account));

describe('removing a login', () => {
	it('is not available for the only way in, and says why', () => {
		// A former provider logs nobody in, so it does not count as another way.
		show({ hasPassword: false, links: [gitlab, former] });
		const remove = button('Remove login with GitLab');
		expect(remove.ariaDisabled).toBe('true');
		const reason = document.getElementById(remove.getAttribute('aria-describedby')!);
		expect(reason?.textContent).toContain('Set a password first');
		expect(button('Remove login with old.example.com').ariaHasPopup).toBe('dialog');
	});

	it('says once that a password comes first, for removing and for linking another', () => {
		show({ hasPassword: false, links: [gitlab], linkable });
		const text = document.body.textContent;
		expect(text.match(/set a password first/gi)).toHaveLength(1);
		expect(text).toContain('you can also link another identity provider');
	});

	it('is available with a password', () => {
		show({ links: [gitlab] });
		expect(button('Remove login with GitLab').ariaDisabled).toBeNull();
	});
});

describe('a forgotten current password', () => {
	const refused = { error: 'Wrong current password.', field: 'current', forgotten: 'wrong' };
	const blocked = { error: 'Too many wrong passwords.', forgotten: 'blocked' };
	const offer = () => button('Send me a link');

	it('offers a link by mail in the form that refused it, and leaves Enter to that form', () => {
		show({ linkable }, { problems: [refused] });
		const change = document.querySelector<HTMLFormElement>('form[action="?/password"]')!;
		expect(change.contains(offer())).toBe(true);
		expect(offer().form?.getAttribute('action')).toBe('?/passwordLink');
		expect([...change.elements]).not.toContain(offer());
		unmount(account);

		show({ linkable, problem: refused });
		expect(document.querySelector('form[action$="/account/link"]')!.contains(offer())).toBe(true);
	});

	it('still offers it once blocked, in either form, and says that it ends the wait', () => {
		show({ linkable }, { problems: [blocked] });
		const offered = () => offer().closest('form')!;
		expect(offered().getAttribute('action')).toBe('?/password');
		expect(document.body.textContent).toContain('you can log in at once');
		unmount(account);

		show({ linkable, problem: blocked });
		expect(offered().getAttribute('action')).toBe('/account/link');
		expect(document.body.textContent).toContain('you can log in at once');
		// The focus goes to the password, which reads the refusal out.
		const field = offered().querySelector('input[name="current"]')!;
		expect(field.getAttribute('aria-describedby')).toBe('link-problem forgotten-link');
		expect(document.getElementById('link-problem')?.textContent).toContain('Too many wrong');
	});

	it('offers it without a try to who was refused on another page', () => {
		show({ forgotten: 'wrong' });
		expect(offer().closest('form')!.getAttribute('action')).toBe('?/password');
	});

	it('offers none for another refusal', () => {
		show({}, { problems: [{ error: 'Enter your current password.', field: 'current' }] });
		expect(offer()).toBeUndefined();
	});
});

describe('linking a provider', () => {
	/** What the form would post, without leaving the page. */
	function recordSubmits() {
		const form = document.querySelector<HTMLFormElement>('form[action$="/account/link"]')!;
		const submitted = vi.fn((event: SubmitEvent) => {
			const first = !event.defaultPrevented;
			event.preventDefault();
			return first && (event.submitter as HTMLButtonElement).value;
		});
		// On the document: after the form's own handler.
		document.addEventListener('submit', submitted);
		return { form, submitted, done: () => document.removeEventListener('submit', submitted) };
	}

	it('starts once, and shows at its button that it runs', async () => {
		show({ linkable });
		const { submitted, done } = recordSubmits();
		button('Link Google').click();
		flushSync();
		expect(button('Link Google').ariaBusy).toBe('true');
		button('Link Microsoft').click();
		done();
		expect(submitted.mock.results.map(({ value }) => value)).toEqual(['google', false]);
	});

	it('lets Enter in the password field start one only where there is no choice', async () => {
		// The first submit button of the form, which Enter presses.
		const pressed = () =>
			document.querySelector<HTMLButtonElement>('form[action$="link"] button:not([type])')!;
		show({ linkable });
		expect(pressed().checkVisibility()).toBe(false);
		const { submitted, done } = recordSubmits();
		pressed().click();
		flushSync();
		expect(submitted.mock.results.map(({ value }) => value)).toEqual([false]);
		const alert = () => document.querySelector('[role="alert"]');
		await expect.poll(() => alert()?.textContent).toContain('Choose the identity provider');
		button('Link Google').click();
		done();
		expect(submitted.mock.results.at(-1)!.value).toBe('google');
		unmount(account);
		show({ linkable: linkable.slice(0, 1) });
		expect(pressed().value).toBe('entra');
	});

	it('says a cancel at the provider as a note, without marking a field', async () => {
		show({ linkable, cancelled: 'Google: Cancelled.' });
		await expect.poll(() => document.activeElement?.id).toBe('providers-title');
		expect(message.current).toMatchObject({
			text: 'Google: Cancelled.',
			at: 'providers',
			failed: false
		});
		expect(document.querySelector('[role="alert"], [aria-invalid]')).toBeNull();
	});

	it('shows the refusal in view, anew each time, in place of an earlier success', async () => {
		show({ linkable });
		say('Password changed.', { at: 'password' });
		const form = document.querySelector<HTMLFormElement>('form[action$="/account/link"]')!;
		form.style.marginTop = '200vh';
		const press = () => form.querySelector<HTMLButtonElement>('button:not([type])')!.click();
		const alert = () => form.querySelector('[role="alert"]');
		press();
		await expect.poll(alert).not.toBeNull();
		expect(message.current).toBeUndefined();
		await expect.poll(() => form.getBoundingClientRect().bottom <= innerHeight).toBe(true);

		const before = alert();
		press();
		await expect.poll(() => alert() !== null && alert() !== before).toBe(true);
	});
});
