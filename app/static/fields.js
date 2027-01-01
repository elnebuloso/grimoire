// What the fields and forms do by themselves: show and hide what is typed into a secret field
// (TextField.svelte), set the caret of a refused one, drop its refusal once it is corrected and send
// a form once. Not part of the bundle: the pages of getting in are not hydrated, so a handler of a
// component would never run there.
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

	// A refused field comes back filled and focused, with the caret before its first letter. Setting
	// the value again moves it behind the last, also in an address field, which allows no selection.
	for (const input of document.querySelectorAll('input[autofocus]:not([type=file])')) {
		const { value } = input;
		if (!value) continue;
		input.value = '';
		input.value = value;
	}

	// A refusal goes with the first change of a field it is about, from the other fields it is about
	// too. Only on the pages of getting in (AuthLayout.svelte): the others are hydrated and do it
	// themselves.
	document.addEventListener('input', ({ target }) => {
		if (!target.closest('[data-getting-in]')) return;
		// Described by the refusal of another field, as the file by that of its passphrase.
		if (!target.hasAttribute('aria-invalid')) return;
		for (const id of target.getAttribute('aria-describedby')?.split(' ') ?? []) {
			const message = document.getElementById(id);
			if (message?.getAttribute('role') !== 'alert') continue;
			message.hidden = true;
			for (const field of document.querySelectorAll(`[aria-describedby~="${id}"]`)) {
				field.removeAttribute('aria-invalid');
				// Hidden text is still read out as the description of a field that points to it.
				const hints = field.getAttribute('aria-describedby').split(' ');
				field.setAttribute('aria-describedby', hints.filter((hint) => hint !== id).join(' '));
			}
		}
	});

	document.addEventListener('click', ({ target }) => {
		const button = target.closest(BUTTON);
		if (button) show(button, button.getAttribute('aria-pressed') !== 'true');
	});
	// The focus stays in the field that is typed into.
	document.addEventListener('mousedown', (event) => {
		if (event.target.closest(BUTTON)) event.preventDefault();
	});
	// A form is sent once: a double click would use up the link of an invitation and then be told that
	// it is used. Only on the pages of getting in, as above.
	const sending = new Map();
	document.addEventListener(
		'submit',
		(event) => {
			const { target, submitter } = event;
			if (!target.closest('[data-getting-in]')) return;
			if (sending.has(target)) {
				event.preventDefault();
				event.stopImmediatePropagation();
				return;
			}
			sending.set(target, submitter);
			submitter?.setAttribute('aria-busy', 'true');
		},
		{ capture: true }
	);
	// On the way back a browser may show the page as it was left.
	window.addEventListener('pageshow', () => {
		for (const submitter of sending.values()) submitter?.removeAttribute('aria-busy');
		sending.clear();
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
