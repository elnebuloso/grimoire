import { isLocale, overwriteGetLocale, baseLocale } from '#lib/paraglide/runtime.js';

// The server decided the language. Paraglide would decide again from the browser's own, and store
// the result as if it had been picked.
overwriteGetLocale(() => {
	const { lang } = document.documentElement;
	return isLocale(lang) ? lang : baseLocale;
});
