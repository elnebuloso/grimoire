import { resolve } from '$app/paths';

/** The login that leads back to `url`. */
export function loginReturningTo(url: { pathname: string; search: string }): string {
	return `${resolve('/login')}?next=${encodeURIComponent(url.pathname + url.search)}`;
}
