/** `account` is reached through the menu of the user, not through the top menu. */
export type Area = 'start' | 'keys' | 'account' | 'manage';

/** The area of the app frame a path belongs to; none for one outside of all. */
export function areaOf(pathname: string): Area | undefined {
	const under = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
	if (under('/manage')) return 'manage';
	if (under('/account/api-keys')) return 'keys';
	if (under('/account')) return 'account';
	return pathname === '/' ? 'start' : undefined;
}
