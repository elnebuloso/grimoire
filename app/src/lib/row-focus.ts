/**
 * Remembers the place of an action in the menu of a row, before the page refreshes. The function it
 * returns gives the focus back once the refresh took the action away: to the button of its menu,
 * and where the whole row is gone to the menu of the next one, or to its button where it has no
 * menu; past the last one to the heading of the section, where that takes the focus.
 */
export function rememberRow(action: HTMLElement): () => void {
	const menu = action.closest<HTMLElement>('[popover]');
	const trigger = menu && document.querySelector<HTMLElement>(`[popovertarget="${menu.id}"]`);
	const row = action.closest('tr, li');
	const heading = action.closest('section')?.querySelector<HTMLElement>('h2[tabindex]');
	// The rows after it, then those before it, the nearest first: a head among them has no menu.
	const all = [...(row?.parentElement?.children ?? [])];
	const place = all.findIndex((other) => other === row);
	const rows = [...all.slice(place), ...all.slice(0, place).reverse()];
	return () => {
		const buttons = rows.map((row) =>
			row.querySelector<HTMLElement>(row.matches('li') ? 'button' : '[popovertarget]')
		);
		const target = [trigger, ...buttons, heading].find((element) => element?.isConnected);
		(target ?? document.querySelector('h1'))?.focus();
	};
}
