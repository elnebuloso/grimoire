import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import type { ApiKey } from '#lib/server/api-keys.js';
import { formatDateTime } from './time-zone.js';

/**
 * What revoking a key means, with how much it is used: that tells whether an agent still needs it.
 * With `owner` also whose it is, where the keys of all users are listed.
 */
export function revokeConsequence(
	key: Pick<ApiKey, 'lastUsedAt' | 'requests'> & { expired: boolean },
	timeZone: string,
	owner?: string | null
): string[] {
	const belongs =
		owner === undefined
			? []
			: [owner === null ? m.apikeys_revoke_no_owner() : m.apikeys_revoke_owner({ owner })];
	if (!key.lastUsedAt)
		return [`${m.apikeys_revoke_unused()} ${m.apikeys_revoke_final()}`, ...belongs];
	const locale = getLocale();
	const total = key.requests.reduce((sum, day) => sum + day.requests, 0);
	const used = m.apikeys_revoke_used({
		date: formatDateTime(key.lastUsedAt, locale, timeZone),
		count: total
	});
	// An expired key gives no access that could be lost.
	const access = key.expired ? '' : `${m.apikeys_revoke_loses_access()} `;
	return [access + m.apikeys_revoke_final(), ...belongs, used];
}
