import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SubmitFunction } from '$app/forms';
import { message } from '#lib/message.svelte.js';
import type { SyncErrorKind } from '#lib/server/sync/error-kind.js';
import { NEW_SOURCE_FIELDS } from '#lib/source-fields.js';
import SourceSettingsForm from './SourceSettingsForm.svelte';

const enhanced = vi.hoisted(() => ({ submit: undefined as SubmitFunction | undefined }));
vi.mock('$app/forms', () => ({
	enhance: (_form: HTMLFormElement, submit: SubmitFunction) => {
		enhanced.submit = submit;
	}
}));

vi.mock('$app/navigation', () => ({ goto: async () => {}, invalidateAll: async () => {} }));

let form: ReturnType<typeof mount>;

afterEach(() => unmount(form));

describe('the message after a source was created', () => {
	it.each([
		[false, 'Source Billing docs created. The first sync is running.'],
		[true, 'Source Billing docs created. All syncs are paused: "Sync now" starts the first one.']
	])('says whether a sync follows, all syncs paused: %s', async (syncsPaused, text) => {
		form = mount(SourceSettingsForm, {
			target: document.body,
			props: {
				id: 'source',
				step: 2,
				values: {
					...NEW_SOURCE_FIELDS,
					name: 'Billing docs',
					removeToken: false,
					encryptedToken: ''
				},
				globalSchedule: '*/15 * * * *',
				timeZone: 'UTC',
				syncsPaused,
				instanceTitle: 'Acme Docs'
			}
		});
		flushSync();
		const formElement = document.querySelector('form')!;

		const answer = await enhanced.submit!({
			action: new URL('http://localhost/manage/sources/new?/save'),
			formData: new FormData(formElement),
			formElement,
			submitter: null,
			cancel: () => {}
		} as never);
		await answer!({
			result: { type: 'redirect', status: 303, location: '/manage/sources/5' },
			formElement,
			update: async () => {}
		} as never);

		expect(message.current).toEqual({ text, at: 'panel', failed: false });
	});
});

describe('an overlap that is not confirmed', () => {
	it.each([
		['asks for the tick once a save left it out', '?/save', true],
		['asks for nothing after a connection test', '?/test', false]
	])('%s', async (_, action, asked) => {
		form = mount(SourceSettingsForm, {
			target: document.body,
			props: {
				id: 'source',
				step: 2,
				values: { ...NEW_SOURCE_FIELDS, removeToken: false, encryptedToken: '' },
				refusal: {
					error: 'The path overlaps.',
					field: 'confirmOverlap',
					overlapFixes: [{ exclusions: ['docs/**'] }]
				},
				globalSchedule: '*/15 * * * *',
				timeZone: 'UTC',
				instanceTitle: 'Acme Docs'
			}
		});
		flushSync();
		const formElement = document.querySelector('form')!;
		const box = () => formElement.querySelector<HTMLInputElement>('[name="confirmOverlap"]')!;
		expect(box().getAttribute('aria-invalid')).toBeNull();

		const answer = await enhanced.submit!({
			action: new URL(`http://localhost/manage/sources/new${action}`),
			formData: new FormData(formElement),
			formElement,
			submitter: null,
			cancel: () => {}
		} as never);
		await answer!({
			result: { type: 'failure', status: 400, data: { field: 'confirmOverlap' } },
			formElement,
			update: async () => {}
		} as never);
		flushSync();
		expect(box().getAttribute('aria-invalid')).toBe(asked ? 'true' : null);

		box().click();
		flushSync();
		expect(box().getAttribute('aria-invalid')).toBeNull();
	});
});

const VALUES = {
	...NEW_SOURCE_FIELDS,
	name: 'Billing docs',
	removeToken: false,
	encryptedToken: ''
};

/** A saved source, with props the page may replace. */
function showSaved(refusal?: { error: string; field: string }, { tokenUnreadable = false } = {}) {
	const props = $state({
		id: 'source',
		values: VALUES,
		refusal,
		source: {
			name: 'Billing docs',
			visibility: 'internal',
			hasToken: true,
			schedule: null,
			path: VALUES.path
		},
		synced: true,
		keysWithout: 0,
		globalSchedule: '*/15 * * * *',
		timeZone: 'UTC',
		instanceTitle: 'Acme Docs',
		syncError: undefined as SyncErrorKind | undefined,
		tokenUnreadable
	});
	form = mount(SourceSettingsForm, { target: document.body, props });
	flushSync();
	const formElement = document.querySelector('form')!;
	const field = (name: string) =>
		formElement.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`)!;
	const type = (name: string, value: string) => {
		field(name).value = value;
		field(name).dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
	};
	/** Sends the form, and has the page show the refusal it is answered with. */
	const refuse = async (answer: { error: string; field: string }) => {
		const after = await enhanced.submit!({
			action: new URL('http://localhost/manage/sources/4?/save'),
			formData: new FormData(formElement),
			formElement,
			submitter: null,
			cancel: () => {}
		} as never);
		await after!({
			result: { type: 'failure', status: 400, data: answer },
			formElement,
			update: async () => {
				props.refusal = answer;
			}
		} as never);
		flushSync();
	};
	return { props, formElement, field, type, refuse };
}

describe('the error of a refused field', () => {
	const refusal = { error: 'This schedule never runs.', field: 'schedule' };

	it('goes with the first change of that field, and stays gone when the page refreshes', () => {
		const { props, field, type } = showSaved(refusal);
		const invalid = () => field('schedule').getAttribute('aria-invalid');

		type('description', 'Invoices');
		expect(invalid()).toBe('true');
		type('schedule', '0 2 * * *');
		expect(invalid()).toBeNull();

		props.refusal = { ...refusal };
		flushSync();
		expect(invalid()).toBeNull();
	});

	it.each([
		['after a change', true],
		['unchanged', false]
	])('is announced again when it is refused again, %s', async (_, changed) => {
		const { formElement, type, refuse } = showSaved(refusal);
		const shown = () => formElement.querySelector('[role="alert"]');
		const before = shown();
		if (changed) type('schedule', '0 0 31 2 *');

		await refuse(refusal);

		expect(shown()?.textContent).toBe(refusal.error);
		// A screen reader reads out what is added, not what stands there.
		expect(shown()).not.toBe(before);
	});
});

describe('a stored token that cannot be read', () => {
	it('is said at its field until another is entered or it is removed, without taking the focus', () => {
		const { formElement, field, type } = showSaved(undefined, { tokenUnreadable: true });
		const described = () => {
			const id = field('token').getAttribute('aria-describedby');
			return id ? document.getElementById(id)?.textContent : undefined;
		};
		expect(field('token').checkVisibility()).toBe(true);
		expect(described()).toContain('cannot be decrypted');
		expect(formElement.textContent).not.toContain('leave empty to keep it');
		expect(document.activeElement).toBe(document.body);

		type('token', 'glpat-new');
		expect(described()).toBeUndefined();
		type('token', '');
		expect(described()).toContain('cannot be decrypted');
		field('removeToken').click();
		flushSync();
		expect(described()).toBeUndefined();
	});
});

it('keeps an entered token while the login is asked for again', async () => {
	const { formElement, field, type } = showSaved();
	const { unsaved } = form as unknown as { unsaved: () => boolean };
	type('token', 'glpat-new');
	const answer = await enhanced.submit!({
		action: new URL('http://localhost/manage/sources/4?/save'),
		formData: new FormData(formElement),
		formElement,
		submitter: null,
		cancel: () => {}
	} as never);
	await answer!({
		result: { type: 'redirect', status: 303, location: '/login?next=%2Fmanage&ended' },
		formElement,
		update: async () => {}
	} as never);
	expect(field('token').value).toBe('glpat-new');
	expect(unsaved()).toBe(true);
});

it('names in a closed section what its fields hold after the page refreshed', () => {
	const { props, formElement, field, type } = showSaved();
	const sections = () =>
		[...formElement.querySelectorAll('summary')].map((summary) => summary.textContent).join('\n');
	type('name', 'Invoices');
	type('path', 'handbook');
	field('removeToken').click();
	flushSync();

	props.values = { ...VALUES, description: 'Changed elsewhere' };
	flushSync();

	expect(sections()).toContain('Invoices');
	expect(sections()).toContain('handbook');
	expect(sections()).toContain('without a token');
});

it('takes over what was saved elsewhere without calling it unsaved, but keeps what was typed', () => {
	const { props, field, type } = showSaved();
	const { unsaved } = form as unknown as { unsaved: () => boolean };

	props.values = { ...VALUES, path: 'handbook', visibility: 'public' as 'internal' };
	flushSync();
	expect(field('path').value).toBe('handbook');
	expect(unsaved()).toBe(false);

	type('name', 'Invoices');
	props.values = { ...VALUES, name: 'Billing' };
	flushSync();
	expect(field('name').value).toBe('Invoices');
	expect(unsaved()).toBe(true);
});

it('asks to confirm that no page is left, until the pages are chosen anew', async () => {
	const { field, type, refuse } = showSaved();
	const refusal = { error: 'No page is left.', field: 'confirmEmpty' };
	const box = () => field('confirmEmpty') as HTMLInputElement | null;
	type('exclusions', '**');

	await refuse(refusal);
	expect(document.activeElement).toBe(box());
	expect(box()!.getAttribute('aria-invalid')).toBeNull();
	await refuse(refusal);
	expect(box()!.getAttribute('aria-invalid')).toBe('true');

	// The tick outlasts what has nothing to do with it.
	box()!.click();
	type('description', 'Invoices');
	await refuse({ error: 'This name is taken.', field: 'name' });
	expect(box()!.checked).toBe(true);

	type('exclusions', 'drafts/**');
	expect(box()).toBeNull();
});

it('warns that another path changes snippet IDs, until it is the saved one again', async () => {
	const { props, formElement, type, refuse } = showSaved();
	const warned = () => formElement.querySelector('#path-changed') !== null;
	props.source = { ...props.source, path: 'docs' };
	props.values = { ...VALUES, path: 'docs' };
	flushSync();
	expect(warned()).toBe(false);

	type('path', ' docs/ ');
	expect(warned()).toBe(false);
	type('path', '');
	expect(warned()).toBe(true);

	// What was sent comes back with the refusal: it is not saved.
	type('path', 'handbook');
	props.values = { ...VALUES, path: 'handbook' };
	await refuse({ error: 'This name is taken.', field: 'name' });
	expect(warned()).toBe(true);

	props.source = { ...props.source, path: 'handbook' };
	flushSync();
	expect(warned()).toBe(false);

	type('path', 'docs');
	props.synced = false;
	flushSync();
	expect(warned()).toBe(false);
});

it('says who loses a public source that becomes internal, until it is public again or saved', () => {
	const { props, field, formElement } = showSaved();
	const choose = (visibility: string) => {
		formElement.querySelector<HTMLInputElement>(`[value="${visibility}"]`)!.click();
		flushSync();
	};
	const warned = () => {
		const id = field('visibility').getAttribute('aria-describedby');
		return id && document.getElementById(id)!.textContent.trim().replace(/\s+/g, ' ');
	};
	choose('public');
	choose('internal');
	expect(warned()).toBeNull();

	props.source = { ...props.source, visibility: 'public' };
	props.values = { ...VALUES, visibility: 'public' as 'internal' };
	flushSync();
	expect(warned()).toBeNull();
	choose('internal');
	expect(warned()).toBe('Then nobody can read this source without an API key any more.');
	props.keysWithout = 1;
	flushSync();
	expect(warned()).toContain('1 API key that reads only certain sources loses access too.');
	props.keysWithout = 1200;
	flushSync();
	expect(warned()).toContain('1,200 API keys that read only certain sources lose access too.');

	choose('public');
	expect(warned()).toBeNull();
	choose('internal');
	props.source = { ...props.source, visibility: 'internal' };
	props.values = VALUES;
	flushSync();
	expect(warned()).toBeNull();
});

describe('the section where a sync error is fixed', () => {
	const fieldOf = {
		path: 'path',
		branch: 'branch',
		access: 'token',
		unreachable: 'gitUrl',
		redirect: 'gitUrl',
		forbidden: 'gitUrl',
		noAddress: 'gitUrl',
		deadline: 'exclusions',
		aborted: 'exclusions',
		noPage: 'exclusions',
		unknown: 'gitUrl'
	} satisfies Record<SyncErrorKind, string>;

	it.each(Object.entries(fieldOf) as [SyncErrorKind, string][])(
		'is open for an error of the kind %s',
		(syncError, name) => {
			const { field, props } = showSaved();
			expect(field(name).checkVisibility()).toBe(false);
			props.syncError = syncError;
			flushSync();
			expect(field(name).checkVisibility()).toBe(true);
		}
	);
});

describe('a field named by a link', () => {
	it.each([
		['description', 'description'],
		['token', 'token'],
		['gone', undefined],
		['constructor', undefined]
	])('%s: the focus goes to %s, in its opened section', async (name, focused) => {
		const mounted = mount(SourceSettingsForm, {
			target: document.body,
			props: {
				id: 'source',
				values: { ...NEW_SOURCE_FIELDS, removeToken: false, encryptedToken: '' },
				source: {
					name: 'Billing docs',
					visibility: 'internal',
					hasToken: false,
					schedule: null,
					path: ''
				},
				globalSchedule: '*/15 * * * *',
				timeZone: 'UTC',
				instanceTitle: 'Acme Docs'
			}
		});
		form = mounted;
		flushSync();
		await mounted.showField(name);

		expect(document.activeElement?.getAttribute('name') ?? undefined).toBe(focused);
		expect(document.querySelectorAll('details[open]')).toHaveLength(focused ? 1 : 0);
	});
});
