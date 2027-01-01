// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Error {
			/**
			 * What the address led to, where that no longer exists: the setup, once it is done. `link`
			 * for one from a mail that lost its token on the way, `reset-link` for one to set a password
			 * where a new one can be requested.
			 */
			gone?: 'source' | 'setup' | 'link' | 'reset-link';
		}
		interface Locals {
			/** Set by the access hook for a page the request may not open; its load throws it. */
			accessDenied?: 403 | 404;
			/** The logged-in user, set by the access hook; undefined without a valid session. */
			user?: import('#lib/server/auth/auth.js').SessionUser;
		}
		interface PageData {
			/** The title of the instance for people, from `INSTANCE_TITLE`; the root layout provides it. */
			instanceTitle: string;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
