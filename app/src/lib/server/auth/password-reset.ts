import { randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { inTransaction } from '../db/transaction.ts';
import {
	forgetFailures,
	hashPassword,
	MIN_PASSWORD_LENGTH,
	normalizeEmail,
	setPasswordHash,
	type AuthProblem
} from './auth.ts';
import { sha256 } from '../sha256.ts';
import { clientKey, createAttemptLimit } from './attempt-limit.ts';

/** How long a link lives that somebody requested for the own account. */
export const LINK_MINUTES = 60;
// Handed over by an admin, often by chat: it has to last until it is read, but it takes over an
// existing account, possibly an admin's.
const ADMIN_LINK_MINUTES = 24 * 60;
// Enough for a typo and a second try; more from one client or for one address floods a mailbox.
const MAX_REQUESTS_PER_CLIENT = 5;
const MAX_REQUESTS_PER_ADDRESS = 3;
export const REQUEST_WINDOW_MINUTES = 60;

const clientRequests = createAttemptLimit(MAX_REQUESTS_PER_CLIENT, REQUEST_WINDOW_MINUTES);
const addressRequests = createAttemptLimit(MAX_REQUESTS_PER_ADDRESS, REQUEST_WINDOW_MINUTES);

/**
 * Starts a reset for the user with `email`: returns the token for the link to send, undefined
 * when there is nothing to send (unknown address, or too many requests for it), so the answer
 * does not tell whether the address has an account. The error `reset-blocked` when `client` asked
 * too often.
 */
export function requestPasswordReset(
	db: DatabaseSync,
	client: string,
	email: string,
	now = new Date()
): { to: string; token: string } | { error: 'reset-blocked' } | undefined {
	if (!clientRequests.take(clientKey(client), now)) return { error: 'reset-blocked' };
	const address = normalizeEmail(email);
	const user = db.prepare('SELECT id FROM users WHERE email = ?').get(address) as
		{ id: number } | undefined;
	if (!user || !addressRequests.take(address, now)) return undefined;
	return { to: address, token: issueLink(db, user.id, LINK_MINUTES, now) };
}

/**
 * Withdraws a link of `requestPasswordReset` whose mail could not be sent: it stops working and no
 * longer counts against the requests for its address. The client's request still counts.
 */
export function withdrawPasswordReset(db: DatabaseSync, link: { to: string; token: string }) {
	db.prepare('DELETE FROM password_resets WHERE token_hash = ?').run(sha256(link.token));
	addressRequests.giveBack(link.to);
}

/**
 * A link an admin creates for the account `userId` to set its password, for an account without
 * one or when no mail server can send the reset. Voids the account's earlier links; the current
 * password stays valid until the link is used. Undefined for an unknown account.
 */
export function createPasswordLink(
	db: DatabaseSync,
	userId: number,
	now = new Date()
): { to: string; token: string } | undefined {
	const user = db.prepare('SELECT email FROM users WHERE id = ?').get(userId) as
		{ email: string } | undefined;
	if (!user) return undefined;
	db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(userId);
	return { to: user.email, token: issueLink(db, userId, ADMIN_LINK_MINUTES, now) };
}

function issueLink(db: DatabaseSync, userId: number, minutes: number, now: Date): string {
	db.prepare('DELETE FROM password_resets WHERE expires_at <= ?').run(now.toISOString());
	const token = randomBytes(32).toString('base64url');
	const expiresAt = new Date(now.getTime() + minutes * 60_000).toISOString();
	db.prepare('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
		sha256(token),
		userId,
		expiresAt
	);
	return token;
}

/** Whether `token` still sets a password: issued, not used and not expired. */
export function resetLinkValid(db: DatabaseSync, token: string, now = new Date()): boolean {
	return (
		db
			.prepare('SELECT 1 FROM password_resets WHERE token_hash = ? AND expires_at > ?')
			.get(sha256(token), now.toISOString()) !== undefined
	);
}

/**
 * Sets the password of the user `token` was issued for, ends all their sessions and voids their
 * other reset links. Returns why when nothing was changed. The link proves that `client` is the
 * user, so what it guessed wrong before no longer keeps it from logging in.
 */
export async function resetPassword(
	db: DatabaseSync,
	client: string,
	token: string,
	password: string,
	now = new Date()
): Promise<{ error: AuthProblem } | undefined> {
	if (!resetLinkValid(db, token, now)) return { error: 'reset-link-invalid' };
	if (password.length < MIN_PASSWORD_LENGTH) return { error: 'password-too-short' };
	// Hashed before the transaction: other requests share the connection while it is awaited.
	const passwordHash = await hashPassword(password);
	const email = inTransaction(db, () => {
		// Taken inside the transaction, so two requests with the same link cannot both use it.
		const used = db
			.prepare(
				'DELETE FROM password_resets WHERE token_hash = ? AND expires_at > ? RETURNING user_id'
			)
			.get(sha256(token), now.toISOString()) as { user_id: number } | undefined;
		if (!used) return undefined;
		setPasswordHash(db, used.user_id, passwordHash);
		const user = db.prepare('SELECT email FROM users WHERE id = ?').get(used.user_id);
		return (user as { email: string }).email;
	});
	if (email === undefined) return { error: 'reset-link-invalid' };
	forgetFailures(client, email);
	return undefined;
}
