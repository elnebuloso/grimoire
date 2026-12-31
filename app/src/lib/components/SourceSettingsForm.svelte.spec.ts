import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SubmitFunction } from '$app/forms';
import { message } from '#lib/message.svelte.js';
import { NEW_SOURCE_FIELDS } from '#lib/source-fields.js';
import SourceSettingsForm from './SourceSettingsForm.svelte';

const enhanced = vi.hoisted(() => ({ submit: undefined as SubmitFunction | undefined }));
vi.mock('$app/forms', () => ({
	enhance: (_form: HTMLFormElement, submit: SubmitFunction) => {
		enhanced.submit = submit;
	}
}));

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
