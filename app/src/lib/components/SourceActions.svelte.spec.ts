import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, it, vi } from 'vitest';
import SourceActions from './SourceActions.svelte';

vi.mock('$app/forms', () => ({ enhance: () => {} }));
vi.mock('$app/navigation', () => ({ goto: () => {}, invalidateAll: () => {} }));

let menu: ReturnType<typeof mount> | undefined;
afterEach(() => menu && unmount(menu));

const entries = () =>
	[...document.querySelectorAll('[popover] > form > button, [popover] > button')].map((entry) =>
		entry.textContent.trim()
	);

it('changes no entry while the menu is open, when a sync starts meanwhile', async () => {
	const props = $state({
		source: { id: 3, name: 'Billing docs', slug: 'billing-docs' },
		sync: { paused: false, running: false }
	});
	menu = mount(SourceActions, { target: document.body, props });
	flushSync();
	const popover = document.querySelector<HTMLElement>('[popover]')!;
	const idle = ['Sync now', 'Pause', 'Change the slug', 'Delete'];
	const toggled = () =>
		new Promise((resolve) => popover.addEventListener('toggle', resolve, { once: true }));

	let done = toggled();
	popover.showPopover();
	await done;
	props.sync = { paused: false, running: true };
	flushSync();
	expect(entries()).toEqual(idle);

	done = toggled();
	popover.hidePopover();
	await done;
	flushSync();
	expect(entries()).toEqual(['Cancel sync', 'Change the slug', 'Delete']);
});
