// Shows and hides what is typed into a secret field (TextField.svelte). Not part of the bundle: the
// pages of getting in are not hydrated, so a handler of the component would never run there.
(() => {
	const BUTTON = 'button[data-hidden-as]';

	function show(button, shown) {
		const input = document.getElementById(button.getAttribute('aria-controls'));
		const { selectionStart, selectionEnd } = input;
		input.type = shown ? 'text' : button.dataset.hiddenAs;
		button.setAttribute('aria-pressed', String(shown));
		// The name stays, as its state says whether it is on; the tooltip says what a click does.
		button.title = shown ? button.dataset.titleShown : button.getAttribute('aria-label');
		// Changing the type moves the caret.
		if (document.activeElement === input) input.setSelectionRange(selectionStart, selectionEnd);
	}

	document.addEventListener('click', ({ target }) => {
		const button = target.closest(BUTTON);
		if (button) show(button, button.getAttribute('aria-pressed') !== 'true');
	});
	// The focus stays in the field that is typed into.
	document.addEventListener('mousedown', (event) => {
		if (event.target.closest(BUTTON)) event.preventDefault();
	});
	// Before the form is sent: the browser keeps what it sends of a text field for later forms.
	document.addEventListener(
		'submit',
		({ target }) => {
			for (const button of target.querySelectorAll(BUTTON)) show(button, false);
		},
		{ capture: true }
	);
})();
