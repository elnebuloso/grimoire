import { error, fail, redirect, type Cookies } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { INSTANCE_TITLE, TZ } from '$app/env/private';
import { database } from '#lib/server/db/index.js';
import { authRefusal } from '#lib/server/auth/auth-messages.js';
import {
	accountExists,
	checkCurrentPassword,
	hasPassword,
	looksLikeEmail,
	normalizeEmail,
	SESSION_COOKIE
} from '#lib/server/auth/auth.js';
import {
	invitationRole,
	inviteUser,
	listInvitations,
	resendInvitation,
	revokeInvitation,
	vouchedInvitations,
	type Invitation,
	type InvitationLink
} from '#lib/server/admin/invitations.js';
import {
	deleteUser,
	isAdmin,
	listUsers,
	setAdmin,
	type UserRefusal,
	type UserSummary
} from '#lib/server/admin/users.js';
import { mailer } from '#lib/server/mail/index.js';
import { createPasswordLink } from '#lib/server/auth/password-reset.js';
import { log } from '#lib/server/log.js';
import { describeLinks, providerByIssuer, type OidcProvider } from '#lib/server/oidc/index.js';
import { removeIdentity } from '#lib/server/oidc/identities.js';
import { publicOrigin } from '#lib/server/public-origin.js';
import { m } from '#lib/paraglide/messages.js';
import { dateIn } from '#lib/time-zone.js';
import { canLogIn } from '#lib/user-actions.js';
import { listPage, readListParams, type ListSpec } from '#lib/list.js';

type User = Omit<UserSummary, 'issuers'> & {
	links: ReturnType<typeof describeLinks>;
	/** A provider the user is linked to creates accounts: deleted, they may come back. */
	mayReturn: boolean;
	/** Open invitations that give the admin role only while this user has it. */
	adminInvitations: number;
};
/** A row of the list: an account, or an invitation nobody accepted yet. */
type Row =
	| ({ kind: 'user' } & User)
	| ({ kind: 'invitation'; daysAgo: number; expired: boolean; expiresOn: string } & Invitation);

/** Under both where an invitation names the admin role but no longer gives it. */
function rolesOf(row: Row) {
	if (row.kind === 'invitation' && row.roleLapsed) return ['admin', 'user'];
	const admin = row.kind === 'user' ? row.roles.includes('admin') : row.role === 'admin';
	return admin ? 'admin' : 'user';
}

const USER_LIST: ListSpec<Row> = {
	search: (row) => row.email,
	filters: {
		role: rolesOf,
		state: (row) => {
			if (row.kind === 'invitation') {
				return [row.expired ? 'expired' : 'open', ...(row.roleLapsed ? ['lapsed'] : [])];
			}
			return canLogIn(row) ? 'account' : ['account', 'no-login'];
		},
		// By the whole address: one may be part of another.
		email: (row) => row.email
	},
	sorts: {
		email: (row) => row.email,
		keys: (row) => (row.kind === 'user' ? row.keys : null)
	},
	// Invitations have no keys: sorted by them, the accounts are what is asked for.
	first: (row, sort) => (row.kind === 'invitation') !== (sort === 'keys')
};

export const load: PageServerLoad = ({ locals, url }) => {
	const db = database();
	const now = new Date();
	const vouched = vouchedInvitations(db, now);
	const users = listUsers(db, now).map(({ issuers, passwordLinkUntil, ...user }) => {
		const links = describeLinks(issuers);
		return {
			kind: 'user' as const,
			...user,
			links,
			mayReturn: issuers.some((issuer) => createsAccounts(providerByIssuer(issuer))),
			// Only where it is the way in: nobody else's link is the page's business.
			passwordLinkUntil: canLogIn({ ...user, links }) ? null : passwordLinkUntil,
			adminInvitations: vouched.get(user.id) ?? 0
		};
	});
	const invitations = listInvitations(db).map((invitation) => ({
		kind: 'invitation' as const,
		...invitation,
		daysAgo: calendarDays(new Date(invitation.sentAt), now),
		expired: invitation.expiresAt <= now.toISOString(),
		expiresOn: dateIn(TZ, new Date(invitation.expiresAt))
	}));
	const rows: Row[] = [...invitations, ...users];
	const params = readListParams(url, USER_LIST);
	const listed = listPage(rows, params, USER_LIST);
	const address = normalizeEmail(params.search);
	return {
		users: listed,
		search: params.search,
		/** The address searched for, when nobody has it yet. */
		invitable:
			listed.total === 0 && looksLikeEmail(address) && !rows.some((row) => row.email === address)
				? address
				: undefined,
		/** Whose expired invitation was for an admin: one as a user in its place takes that away. */
		expiredAdmins: invitations
			.filter((invitation) => invitation.expired && invitation.role === 'admin')
			.map((invitation) => invitation.email),
		// Before search and filters, so the heads of the list do not come and go with them.
		hasInvitations: invitations.length > 0,
		// The own account offers no delete: an admin cannot delete themselves.
		me: locals.user!.id,
		// Counted over all users, not those listed; the page is an admin's, so the last one is its reader.
		lastAdmin: users.filter((user) => user.roles.includes('admin')).length === 1,
		// Without one, the page says so in place of asking for it.
		hasPassword: hasPassword(db, locals.user!.id),
		timeZone: TZ,
		// Only whether there is one: the page names its actions after it.
		mailConfigured: mailer() !== undefined
	};
};

/** Whether a first login through the provider may create an account. */
const createsAccounts = (provider?: OidcProvider) =>
	provider !== undefined && (provider.allowedDomains === '*' || provider.allowedDomains.length > 0);

/** How many midnights of the instance's time zone lie between two moments. */
function calendarDays(from: Date, to: Date): number {
	return (Date.parse(dateIn(TZ, to)) - Date.parse(dateIn(TZ, from))) / 86_400_000;
}

const REFUSALS: Record<Exclude<UserRefusal['error'], 'unknown-user'>, () => string> = {
	'last-admin': m.users_error_last_admin,
	self: m.users_error_self
};

/** What the action was for went in another window: `gone` tells the page that its list is out of date. */
const gone = (text: string) => fail(404, { error: text, gone: true });

/** An invitation went in another window: `account` tells that its address has an account by now. */
function invitationGone(data: FormData) {
	const email = normalizeEmail(String(data.get('email') ?? ''));
	const account = accountExists(database(), email);
	return fail(404, {
		error: account
			? m.invitations_error_account({ email })
			: m.invitations_error_withdrawn({ email }),
		gone: true,
		account,
		email
	});
}

/** The answer to a refused change of a user. */
function refused(refusal: UserRefusal) {
	if (refusal.error === 'unknown-user') return gone(m.users_error_gone());
	return fail(400, { error: REFUSALS[refusal.error]() });
}

/**
 * Why the current password in `data` does not confirm the admin; undefined when it does. A second
 * admin account, or a password link for another admin, would get an open session left behind past
 * the password checks of export and linking.
 */
async function passwordRefusal(data: FormData, cookies: Cookies, client: string) {
	const checked = await checkCurrentPassword(
		database(),
		client,
		cookies.get(SESSION_COOKIE) ?? '',
		String(data.get('current') ?? '')
	);
	return 'error' in checked ? fail(400, authRefusal(checked.error)) : undefined;
}

async function idOf(request: Request): Promise<number> {
	return Number((await request.formData()).get('id'));
}

/**
 * Mails a link to `to`. Without a mail server, or when it refuses the mail, the admin gets the
 * link to pass on themselves: this answer is the only place it is ever shown.
 */
async function deliver(
	to: string,
	path: string,
	url: URL,
	mailText: (link: string) => { subject: string; text: string }
) {
	const mail = mailer();
	if (mail) {
		const sent = await mail.send({ to, ...mailText(mail.link(path)) });
		if (sent) return { email: to, sent: true as const };
		return { email: to, link: mail.link(path), mailFailed: true };
	}
	return { email: to, link: `${publicOrigin(url)}${path}` };
}

/** Mails the link of an invitation in the name of `inviter`, or hands it to the admin. */
function deliverInvitation(link: InvitationLink, inviter: string, url: URL) {
	return deliver(link.to, `/invite/${link.token}`, url, (address) => ({
		subject: m.mail_invite_subject({ name: INSTANCE_TITLE }),
		text: m.mail_invite_text({ inviter, email: link.to, url: address, name: INSTANCE_TITLE })
	}));
}

export const actions = {
	invite: async ({ request, locals, url, cookies, getClientAddress }) => {
		const data = await request.formData();
		const email = String(data.get('email') ?? '');
		const role = data.get('role') === 'admin' ? 'admin' : null;
		// Before the password, which it has nothing to do with; what needs the database waits for it.
		if (!looksLikeEmail(normalizeEmail(email))) {
			const several = email.split(/[\s,;]+/).filter(looksLikeEmail).length > 1;
			if (several) return fail(400, { error: m.invite_error_several(), field: 'email' });
			return fail(400, authRefusal('email-invalid'));
		}
		if (role) {
			const refusal = await passwordRefusal(data, cookies, getClientAddress());
			if (refusal) return refusal;
		}
		const invited = inviteUser(database(), email, locals.user!.id, new Date(), role);
		if ('error' in invited) {
			const listed = ['account-exists', 'invitation-exists'].includes(invited.error);
			return fail(400, {
				...authRefusal(invited.error),
				listed: listed ? normalizeEmail(email) : undefined
			});
		}
		return {
			invited: {
				...(await deliverInvitation(invited, locals.user!.email, url)),
				role: role ?? 'user',
				// The page named the expired one an admin's: whoever did not choose that again is told.
				...(!role && invited.replacedRole === 'admin' && { replacesAdmin: true })
			}
		};
	},
	resend: async ({ request, locals, url, cookies, getClientAddress }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		// The new link may be shown here, and whoever opens it becomes an admin.
		const role = invitationRole(database(), id);
		if (role === 'admin') {
			const refusal = await passwordRefusal(data, cookies, getClientAddress());
			if (refusal) return refusal;
		}
		const resent = resendInvitation(database(), id, locals.user!.id);
		if (!resent) return invitationGone(data);
		return {
			invited: {
				...(await deliverInvitation(resent, locals.user!.email, url)),
				role: role ?? 'user'
			}
		};
	},
	withdraw: async ({ request }) => {
		const data = await request.formData();
		if (!revokeInvitation(database(), Number(data.get('id')))) return invitationGone(data);
	},
	promote: async ({ request, cookies, getClientAddress }) => {
		const data = await request.formData();
		const refusal = await passwordRefusal(data, cookies, getClientAddress());
		if (refusal) return refusal;
		const problem = setAdmin(database(), Number(data.get('id')), true);
		if (problem) return refused(problem);
	},
	demote: async ({ request, locals }) => {
		const id = await idOf(request);
		const problem = setAdmin(database(), id, false);
		if (problem) return refused(problem);
		// The own role given up closes this page to its user.
		if (id === locals.user!.id) redirect(303, '/');
	},
	unlink: async ({ request, locals }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		const issuer = String(data.get('issuer') ?? '');
		// Only the account page keeps the last way in: here admins could lock themselves out.
		if (id === locals.user!.id) error(403);
		if (!removeIdentity(database(), id, issuer)) return gone(m.users_error_link_gone());
	},
	passwordLink: async ({ request, locals, url, cookies, getClientAddress }) => {
		const data = await request.formData();
		const id = Number(data.get('id'));
		// The page offers none for the own account: a found session would get past the password
		// checks of export and linking with it. Another admin's account would do the same.
		if (id === locals.user!.id) error(403);
		if (isAdmin(database(), id)) {
			const refusal = await passwordRefusal(data, cookies, getClientAddress());
			if (refusal) return refusal;
		}
		const link = createPasswordLink(database(), id);
		if (!link) return gone(m.users_error_gone());
		log.info(`password link for user ${id} created by user ${locals.user!.id}`);
		const passwordLink = await deliver(link.to, `/login/reset/${link.token}`, url, (address) => ({
			subject: m.mail_password_link_subject({ name: INSTANCE_TITLE }),
			text: m.mail_password_link_text({ email: link.to, url: address, name: INSTANCE_TITLE })
		}));
		return { passwordLink };
	},
	delete: async ({ request, locals }) => {
		const data = await request.formData();
		// The dialog asks for the address too; this holds for any client, and for a key made meanwhile.
		const confirmation = String(data.get('confirmation') ?? '');
		const problem = deleteUser(database(), Number(data.get('id')), locals.user!.id, confirmation);
		if (problem?.error === 'unconfirmed') {
			return fail(400, {
				error: m.users_error_confirmation({ email: problem.email }),
				field: 'confirmation'
			});
		}
		if (problem) return refused(problem);
	}
} satisfies Actions;
