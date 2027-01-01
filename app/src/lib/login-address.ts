import { resolve } from '$app/paths';

/**
 * The login that leads back to `url`. With `ended` it says that the session was over when something
 * was sent from there, and that nothing was changed.
 */
export function loginReturningTo(
	url: { pathname: string; search: string },
	{ ended = false } = {}
): string {
	const next = encodeURIComponent(url.pathname + url.search);
	return `${resolve('/login')}?next=${next}${ended ? '&ended' : ''}`;
}

/** Whether `address`, where the server sent an answer, is the login: it did nothing else. */
export function isLogin(address: string): boolean {
	return new URL(address, location.href).pathname === resolve('/login');
}

/** `address` with `values` as its query, without those that are empty. */
export function addressWith(address: string, values: Record<string, string | undefined>): string {
	const query = new URLSearchParams(
		Object.entries(values).filter((entry): entry is [string, string] => Boolean(entry[1]))
	).toString();
	return query ? `${address}?${query}` : address;
}
