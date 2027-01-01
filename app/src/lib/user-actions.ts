import { m } from '#lib/paraglide/messages.js';

/** What deleting a user means, with what they have: API keys, and a login that may bring them back. */
export function deleteConsequence(user: {
	keys: number;
	links: { configured: boolean }[];
	adminInvitations: number;
}): string {
	return [
		m.users_delete_consequence(),
		...(user.keys > 0 ? [m.users_delete_keys({ count: user.keys })] : []),
		...(user.links.some((link) => link.configured) ? [m.users_delete_provider()] : []),
		...lapsing(user.adminInvitations)
	].join(' ');
}

/** What taking the admin role away means, or giving up the `own` one. */
export function demoteConsequence(user: { adminInvitations: number }, own: boolean): string {
	return [
		own ? m.users_give_up_consequence() : m.users_demote_consequence(),
		...lapsing(user.adminInvitations, own)
	].join(' ');
}

/** Invitations give the admin role only while who sent them is an admin. */
function lapsing(count: number, own = false): string[] {
	if (count === 0) return [];
	return [
		own ? m.users_lapsing_invitations_own({ count }) : m.users_lapsing_invitations({ count })
	];
}

type Link = { configured: boolean };

export const canLogIn = (user: { hasPassword: boolean; links: Link[] }) =>
	user.hasPassword || user.links.some((link) => link.configured);

/**
 * What removing the login through `link`, one of the user's `links`, means. With a mail server
 * (`mailed`), who has no other login can still have a link to set a password sent to them.
 */
export function unlinkConsequence(
	user: { hasPassword: boolean; links: (Link & { issuer: string })[] },
	link: Link & { issuer: string },
	mailed: boolean
): string {
	if (!link.configured) return m.users_unlink_consequence_unconfigured({ issuer: link.issuer });
	const others = user.links.filter((other) => other !== link);
	if (canLogIn({ ...user, links: others })) return m.users_unlink_consequence();
	return mailed ? m.users_unlink_consequence_last_mailed() : m.users_unlink_consequence_last();
}

/** The action that makes a password link for a user, named after what becomes of it: mailed or shown. */
export function passwordLinkTexts(
	{ email, hasPassword }: { email: string; hasPassword: boolean },
	mailed: boolean
) {
	const texts = mailed
		? {
				label: m.users_password_link_send(),
				buttonLabel: m.users_password_link_send_named({ email }),
				title: m.users_password_link_send_title({ email }),
				confirmLabel: m.users_password_link_send_confirm()
			}
		: {
				label: m.users_password_link(),
				buttonLabel: m.users_password_link_named({ email }),
				title: m.users_password_link_title({ email }),
				confirmLabel: m.users_password_link_confirm()
			};
	const consequence = [
		mailed ? m.users_password_link_send_mailed({ email }) : m.users_password_link_unmailed(),
		m.users_password_link_consequence(),
		...(hasPassword ? [m.users_password_link_present()] : [])
	].join(' ');
	return { ...texts, consequence };
}
