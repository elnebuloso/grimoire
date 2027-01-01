import { cookieName, defineCustomServerStrategy } from '#lib/paraglide/runtime.js';

/** Sets the language for browsers in which none was picked; empty leaves it to the browser. */
export function setDefaultLanguage(language: string): void {
	defineCustomServerStrategy('custom-default', {
		// Paraglide asks custom strategies before the cookie, whatever order the config names.
		getLocale: (request) =>
			request?.headers.get('cookie')?.includes(`${cookieName}=`) ? undefined : language
	});
}
