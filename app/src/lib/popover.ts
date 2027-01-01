/**
 * Closes a popover as the focus moves on from it or its `button` by key: open, it would cover what
 * has the focus then. A focus that goes nowhere is a click beside it or another window.
 */
export function closeOnLeave(
	{ relatedTarget }: FocusEvent,
	button: HTMLElement | undefined,
	popover: HTMLElement | undefined
) {
	if (!(relatedTarget instanceof Node) || relatedTarget === button) return;
	if (!popover?.contains(relatedTarget)) popover?.hidePopover();
}

/**
 * Places an opening popover `gap` pixels below the end edge of its button, or above it where the
 * window has room only there. A popover sits in the top layer, away from its button; page
 * coordinates keep it with the page as it scrolls.
 */
export function placePopover(
	event: ToggleEvent,
	button: HTMLElement | undefined,
	popover: HTMLElement | undefined,
	gap: number
) {
	if (event.newState !== 'open' || !button || !popover) return;
	const rect = button.getBoundingClientRect();
	const scrolled = window.scrollY;
	popover.style.top = `${rect.bottom + scrolled + gap}px`;
	popover.style.right = `${document.documentElement.clientWidth - rect.right - window.scrollX}px`;
	// It has no height before it is open; this frame still comes before the browser paints it.
	requestAnimationFrame(() => {
		if (!popover.matches(':popover-open')) return;
		const height = popover.offsetHeight;
		const above = rect.top - gap - height;
		if (rect.bottom + gap + height > window.innerHeight && above >= 0) {
			popover.style.top = `${above + scrolled}px`;
		}
	});
}
