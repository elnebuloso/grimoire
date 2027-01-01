import { randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { inTransaction } from '../db/transaction.ts';
import { insertLinkedUser, linkedUser } from '../oidc/identities.ts';
import {
	accountExists,
	hashPassword,
	insertUser,
	looksLikeEmail,
	MIN_PASSWORD_LENGTH,
	normalizeEmail,
	type AuthProblem,
	type Role
} from '../auth/auth.ts';
import { sha256 } from '../sha256.ts';
import { isAdmin } from './users.ts';

// Long enough to reach someone back from a week away; anyone holding the mail can use the link,
// so it does not stay valid for good.
const LINK_DAYS = 7;

export interface Invitation {
	id: number;
	email: string;
	/** What the account gets on acceptance; null for no role. */
	role: Role | null;
	/** The admin who invited is none any more: accepted now, the account gets no role. */
	roleLapsed: boolean;
	/** The address of the admin who sent it last; null once that account is gone. */
	invitedBy: string | null;
	/** When the current link was sent. */
	sentAt: string;
	expiresAt: string;
}

/** Where the link of an invitation goes, and the token it carries; shown or sent only once. */
export interface InvitationLink {
	to: string;
	token: string;
}

/** An invitation just made, and the role of the expired one it replaced; null for none of either. */
type NewInvitation = InvitationLink & { replacedRole: Role | null };

function newLink(now: Date) {
	const token = randomBytes(32).toString('base64url');
	return {
		token,
		hash: sha256(token),
		sentAt: now.toISOString(),
		expiresAt: new Date(now.getTime() + LINK_DAYS * 86_400_000).toISOString()
	};
}

/**
 * Invites `email` on behalf of `invitedBy`, to an account with `role`. Refused for an address that is not one, that already
 * has an account, or that has an invitation waiting: that one is sent again instead. An expired one
 * is replaced, and nothing of it is kept, its role least of all, which is only told.
 */
export function inviteUser(
	db: DatabaseSync,
	email: string,
	invitedBy: number,
	now = new Date(),
	role: Role | null = null
): NewInvitation | { error: AuthProblem } {
	const address = normalizeEmail(email);
	if (!looksLikeEmail(address)) return { error: 'email-invalid' };
	return inTransaction(db, () => {
		if (accountExists(db, address)) {
			return { error: 'account-exists' as const };
		}
		const replaced = db
			.prepare('DELETE FROM invitations WHERE email = ? AND expires_at <= ? RETURNING role')
			.get(address, now.toISOString()) as { role: Role | null } | undefined;
		if (db.prepare('SELECT 1 FROM invitations WHERE email = ?').get(address)) {
			return { error: 'invitation-exists' as const };
		}
		const link = newLink(now);
		db.prepare(
			`INSERT INTO invitations (email, token_hash, invited_by, sent_at, expires_at, role)
			VALUES (?, ?, ?, ?, ?, ?)`
		).run(address, link.hash, invitedBy, link.sentAt, link.expiresAt, role);
		return { to: address, token: link.token, replacedRole: replaced?.role ?? null };
	});
}

/**
 * Replaces the link of an invitation, which voids the one sent before; undefined when it is gone.
 * `sentBy` is the admin who vouches for its role from now on.
 */
export function resendInvitation(
	db: DatabaseSync,
	id: number,
	sentBy: number,
	now = new Date()
): InvitationLink | undefined {
	const link = newLink(now);
	const row = db
		.prepare(
			`UPDATE invitations SET token_hash = ?, sent_at = ?, expires_at = ?, invited_by = ?
			WHERE id = ? RETURNING email`
		)
		.get(link.hash, link.sentAt, link.expiresAt, sentBy, id) as { email: string } | undefined;
	return row && { to: row.email, token: link.token };
}

/** The role an invitation gives; null for none, also when the invitation is gone. */
export function invitationRole(db: DatabaseSync, id: number): Role | null {
	const row = db.prepare('SELECT role FROM invitations WHERE id = ?').get(id) as
		{ role: Role | null } | undefined;
	return row?.role ?? null;
}

export function revokeInvitation(db: DatabaseSync, id: number): boolean {
	return db.prepare('DELETE FROM invitations WHERE id = ?').run(id).changes > 0;
}

/** The invitations nobody accepted yet, expired ones included, the latest sent first. */
export function listInvitations(db: DatabaseSync): Invitation[] {
	const rows = db
		.prepare(
			`SELECT invitations.id, invitations.email, role, sent_at AS sentAt, expires_at AS expiresAt,
				invited_by AS inviterId, users.email AS invitedBy
			FROM invitations LEFT JOIN users ON users.id = invited_by
			ORDER BY sent_at DESC, invitations.id DESC`
		)
		.all() as unknown as (Omit<Invitation, 'roleLapsed'> & { inviterId: number | null })[];
	return rows.map(({ inviterId, ...invitation }) => ({
		...invitation,
		roleLapsed:
			invitation.role !== null && grantedRoles(db, invitation.role, inviterId).length === 0
	}));
}

/**
 * The roles an accepted invitation gives. An admin who lost the role or the account no longer
 * vouches for another one.
 */
function grantedRoles(db: DatabaseSync, role: Role | null, invitedBy: number | null): Role[] {
	return role !== null && invitedBy !== null && isAdmin(db, invitedBy) ? [role] : [];
}

/**
 * How many invitations still open give a role only while the user who sent them is an admin, by the
 * ID of that user.
 */
export function vouchedInvitations(db: DatabaseSync, now = new Date()): Map<number, number> {
	const rows = db
		.prepare(
			`SELECT role, invited_by AS invitedBy FROM invitations
			WHERE role IS NOT NULL AND invited_by IS NOT NULL AND expires_at > ?`
		)
		.all(now.toISOString()) as { role: Role; invitedBy: number }[];
	const counts = new Map<number, number>();
	for (const { role, invitedBy } of rows) {
		if (grantedRoles(db, role, invitedBy).length === 0) continue;
		counts.set(invitedBy, (counts.get(invitedBy) ?? 0) + 1);
	}
	return counts;
}

/** Uses up the link, inside the caller's transaction, so two submits of it create one account. */
function takeInvitation(
	db: DatabaseSync,
	token: string,
	now: Date
): { email: string; roles: Role[] } | undefined {
	const used = db
		.prepare(
			`DELETE FROM invitations WHERE token_hash = ? AND expires_at > ?
			RETURNING email, role, invited_by AS invitedBy`
		)
		.get(sha256(token), now.toISOString()) as
		{ email: string; role: Role | null; invitedBy: number | null } | undefined;
	return used && { email: used.email, roles: grantedRoles(db, used.role, used.invitedBy) };
}

/** The address a link still invites: issued, not replaced, revoked, used or expired. */
export function invitedEmail(
	db: DatabaseSync,
	token: string,
	now = new Date()
): string | undefined {
	const row = db
		.prepare('SELECT email FROM invitations WHERE token_hash = ? AND expires_at > ?')
		.get(sha256(token), now.toISOString()) as { email: string } | undefined;
	return row?.email;
}

/**
 * Creates the account the link invites to, with its role and `password`, and uses up the link.
 * Returns the address, or why nothing was created.
 */
export async function acceptInvitation(
	db: DatabaseSync,
	token: string,
	password: string,
	now = new Date()
): Promise<{ userId: number } | { error: AuthProblem }> {
	if (!invitedEmail(db, token, now)) return { error: 'invite-link-invalid' };
	if (password.length < MIN_PASSWORD_LENGTH) return { error: 'password-too-short' };
	// Hashed before the transaction: other requests share the connection while it is awaited.
	const passwordHash = await hashPassword(password);
	return inTransaction(db, () => {
		const used = takeInvitation(db, token, now);
		if (!used) return { error: 'invite-link-invalid' as const };
		if (accountExists(db, used.email)) return { error: 'account-exists' as const };
		return { userId: insertUser(db, used.email, passwordHash, used.roles) };
	});
}

/**
 * Creates the account the link invites to, with its role and without password, linked to the identity a
 * provider confirmed, and uses up the link. Holding the link proves the invitation; the invited
 * address is kept, whatever the provider reports.
 */
export function acceptInvitationWithIdentity(
	db: DatabaseSync,
	token: string,
	identity: { issuer: string; subject: string },
	now = new Date()
): { userId: number } | { error: AuthProblem } {
	return inTransaction(db, () => {
		if (linkedUser(db, identity.issuer, identity.subject) !== undefined) {
			return { error: 'oidc-identity-taken' as const };
		}
		const used = takeInvitation(db, token, now);
		if (!used) return { error: 'invite-link-invalid' as const };
		if (accountExists(db, used.email)) return { error: 'account-exists' as const };
		return {
			userId: insertLinkedUser(db, used.email, identity.issuer, identity.subject, used.roles)
		};
	});
}
