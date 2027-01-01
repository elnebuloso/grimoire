import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, expect, it, vi } from 'vitest';
import { goto } from '$app/navigation';
import Settings from './+page.svelte';

vi.mock('$app/forms', () => ({ enhance: () => {} }));
vi.mock('$app/navigation', () => ({
	afterNavigate: () => {},
	beforeNavigate: () => {},
	goto: vi.fn(async () => {}),
	invalidateAll: () => {},
	snapshot: () => {}
}));

let settings: ReturnType<typeof mount>;

function show(data: object) {
	settings = mount(Settings, {
		target: document.body,
		props: {
			data: {
				settings: { syncsPaused: false },
				operator: { schedule: '0 6 * * *', now: '2026-11-04T10:00:00Z', mail: true, providers: [] },
				minPassphraseLength: 12,
				hasPassword: true,
				exportProblems: [],
				timeZone: 'UTC',
				...data
			}
		} as unknown as ComponentProps<typeof Settings>
	});
	flushSync();
}

const button = (name: string) =>
	[...document.querySelectorAll('button')].find((element) => element.textContent.trim() === name);

afterEach(() => unmount(settings));

it('names no next runs while all syncs are paused', () => {
	show({ settings: { syncsPaused: true } });
	expect(document.body.textContent).not.toContain('Next runs');
	expect(button('Resume all syncs')).toBeDefined();
	expect(new FormData(button('Resume all syncs')!.form!).has('syncsPaused')).toBe(false);
});

it('asks for the pause while the syncs run', () => {
	show({});
	expect(document.body.textContent).toContain('Next runs');
	expect(document.querySelector('[role="status"] .muted')?.textContent).toBe(
		'Syncs run on schedule.'
	);
	expect(new FormData(button('Pause all syncs')!.form!).get('syncsPaused')).toBe('on');
});

it('offers an admin without a password the way to one instead of the export', () => {
	show({ hasPassword: false });
	expect(document.querySelector('input[name="current"]')).toBeNull();
	expect(document.querySelector('a[href$="/account"]')).not.toBeNull();
	expect(document.querySelector('input[name="passphrase"]')).toBeNull();
	const locked = button('Download export')!;
	expect(locked.disabled).toBe(true);
	const reason = document.getElementById(locked.getAttribute('aria-describedby')!);
	expect(reason?.textContent).toContain('You need a password of your own for this');
	// One note, with the reason: there is no file to warn about yet.
	expect(document.querySelectorAll('.notice.warn')).toHaveLength(1);
});

it('takes the way to the login when the session had ended, without calling the export failed', async () => {
	show({});
	const fetched = vi.spyOn(window, 'fetch').mockResolvedValueOnce({
		ok: true,
		redirected: true,
		url: `${location.origin}/login?next=%2Fmanage%2Fsettings&ended`,
		headers: new Headers()
	} as Response);
	button('Download export')!.click();
	await vi.waitFor(() =>
		expect(goto).toHaveBeenCalledWith(expect.stringMatching(/^\/login\?next=.*&ended$/), {
			refreshAll: true
		})
	);
	expect(document.querySelector('[role="alert"]')).toBeNull();
	fetched.mockRestore();
});

it('leads to the token of each source that keeps the export from being made', () => {
	show({ exportProblems: [{ error: 'Unreadable:', sources: [{ id: 4, slug: 'billing-docs' }] }] });
	const link = document.querySelector('[role="alert"] a');
	expect(link?.getAttribute('href')).toBe('/manage/sources/4/settings#token');
	// The passphrases typed stay in this one.
	expect(link?.getAttribute('target')).toBe('_blank');
});

it('takes back that the passphrases differ once either is changed', () => {
	for (const changed of ['passphrase', 'repeat']) {
		show({ exportProblems: [{ error: 'They differ.', field: 'repeat' }] });
		expect(document.body.textContent).toContain('They differ.');
		const input = document.querySelector<HTMLInputElement>(`input[name="${changed}"]`)!;
		input.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		expect(document.body.textContent).not.toContain('They differ.');
		if (changed === 'passphrase') unmount(settings);
	}
});

it('leads to a link for a new password, also while the old one is typed again', () => {
	show({ exportProblems: [{ error: 'Wrong.', field: 'current', forgotten: 'wrong' }] });
	const link = () => document.querySelector('a[href="/account?forgotten=wrong"]');
	const field = document.querySelector('input[name="current"]')!;
	expect(link()?.getAttribute('target')).toBe('_blank');
	expect(field.getAttribute('aria-describedby')?.split(' ')).toContain(link()!.closest('p')!.id);
	field.dispatchEvent(new Event('input', { bubbles: true }));
	flushSync();
	expect(document.body.textContent).not.toContain('Wrong.');
	expect(link()).not.toBeNull();
});

it('takes back a failed export with the next action, but not the sources to fix', async () => {
	show({});
	const pause = () => {
		const form = button('Pause all syncs')!.form!;
		form.addEventListener('submit', (event) => event.preventDefault());
		form.requestSubmit();
		flushSync();
	};
	const fetched = vi.spyOn(window, 'fetch').mockRejectedValueOnce(new TypeError('offline'));
	button('Download export')!.click();
	await expect.poll(() => document.querySelector('[role="alert"]')).not.toBeNull();
	pause();
	expect(document.querySelector('[role="alert"]')).toBeNull();
	fetched.mockRestore();
	unmount(settings);

	show({ exportProblems: [{ error: 'Unreadable:', sources: [{ id: 4, slug: 'billing-docs' }] }] });
	pause();
	expect(document.querySelector('[role="alert"] a')).not.toBeNull();
});

it('never offers the passphrase to a password manager, and keeps the account it belongs to', () => {
	show({});
	const form = button('Download export')!.form!;
	// Any password field of a form counts as a password of the account, whatever its autocomplete.
	expect(
		[...form.querySelectorAll('input[type="password"]')].map((field) => field.getAttribute('name'))
	).toEqual(['current']);
	for (const name of ['passphrase', 'repeat']) {
		const field = form.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
		expect(field.autocomplete).toBe('off');
		expect(getComputedStyle(field).getPropertyValue('-webkit-text-security')).toBe('disc');
	}
});

it('says that no answer came, and points to the log only after an error', async () => {
	const fetched = vi.spyOn(window, 'fetch');
	show({});
	const submit = () => button('Download export')!.click();
	const alert = () => document.querySelector('[role="alert"]')?.textContent;
	fetched.mockRejectedValueOnce(new TypeError('Failed to fetch'));
	submit();
	await expect.poll(alert).toContain('The server did not answer');
	fetched.mockResolvedValueOnce(new Response('', { status: 500 }));
	submit();
	await expect.poll(alert).toContain('the operator finds the reason');
	fetched.mockRestore();
});

it('brings the button back into view with a refusal that concerns no field', async () => {
	show({});
	const submit = button('Download export')!;
	submit.closest('section')!.style.marginTop = '200vh';
	const fetched = vi.spyOn(window, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));
	submit.focus({ preventScroll: true });
	submit.click();
	await expect.poll(() => document.querySelector('[role="alert"]')).not.toBeNull();
	await expect.poll(() => document.activeElement).toBe(submit);
	expect(submit.getBoundingClientRect().bottom).toBeLessThan(innerHeight);
	fetched.mockRestore();
});
