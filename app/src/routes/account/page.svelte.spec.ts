import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Account from './+page.svelte';

const gitlab = { issuer: 'https://gitlab.example.com', label: 'GitLab', configured: true };
const former = { issuer: 'https://old.example.com', label: 'old.example.com', configured: false };
const linkable = [
	{ key: 'entra', label: 'Microsoft' },
	{ key: 'google', label: 'Google' }
];

let account: ReturnType<typeof mount>;

function show(data: object) {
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
			form: null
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

	it('is available with a password', () => {
		show({ links: [gitlab] });
		expect(button('Remove login with GitLab').ariaDisabled).toBeNull();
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

	it('lets Enter in the password field start one only where there is no choice', () => {
		// The first submit button of the form, which Enter presses.
		const pressed = () =>
			document.querySelector<HTMLButtonElement>('form[action$="link"] button:not([type])')!;
		show({ linkable });
		expect(pressed().checkVisibility()).toBe(false);
		const { submitted, done } = recordSubmits();
		pressed().click();
		flushSync();
		expect(submitted.mock.results.map(({ value }) => value)).toEqual([false]);
		expect(document.querySelector('[role="alert"]')?.textContent).toContain(
			'Choose the identity provider'
		);
		button('Link Google').click();
		done();
		expect(submitted.mock.results.at(-1)!.value).toBe('google');
		unmount(account);
		show({ linkable: linkable.slice(0, 1) });
		expect(pressed().value).toBe('entra');
	});
});
