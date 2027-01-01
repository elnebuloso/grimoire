import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';
import { sha256 } from '../sha256.ts';
import { promisify } from 'node:util';
import type { DatabaseSync } from 'node:sqlite';
// With its extension: the scripts in `scripts/` load this file with plain node.
import { inTransaction } from '../db/transaction.ts';
import { logAlways } from '../log.ts';
import { createLimiter } from '../limiter.ts';
import { clientKey, createAttemptLimit } from './attempt-limit.ts';

export const SESSION_COOKIE = 'grimoire_session';
// Every page shows whether the admin is logged in, so the cookie goes to the whole site; no
// other site may send it along.
export const sessionCookieOptions = { path: '/', httpOnly: true, sameSite: 'strict' } as const;

export const MIN_PASSWORD_LENGTH = 12;

/** What a user may do; `admin` manages everything in the management area. */
export const ROLES = ['admin'] as const;
export type Role = (typeof ROLES)[number];

/** The user a session belongs to. */
export interface SessionUser {
	id: number;
	email: string;
	roles: Role[];
}
// A session ends after an hour without a request, and 12 hours after the login whatever happens.
const SESSION_IDLE_MINUTES = 60;
const SESSION_MAX_HOURS = 12;
// A client that failed this often within the window is refused until the oldest failure leaves it:
// for one account, which stops guessing its password, and for all accounts together, which
// colleagues behind one office address share.
const MAX_FAILED_LOGINS_PER_ACCOUNT = 5;
const MAX_FAILED_LOGINS_PER_CLIENT = 50;
export const FAILED_LOGIN_MINUTES = 15;

/**
 * Why a setup, login or password change was refused. A code rather than a text: `scripts/` load
 * this file with plain Node, where the translated messages are not available.
 */
export type AuthProblem =
	| 'admin-exists'
	| 'setup-token-missing'
	| 'wrong-setup-token'
	| 'email-invalid'
	| 'password-too-short'
	| 'blocked'
	| 'password-missing'
	| 'current-password-missing'
	| 'wrong-credentials'
	| 'wrong-current-password'
	| 'new-password-too-short'
	| 'new-password-is-current'
	| 'reset-blocked'
	| 'reset-link-invalid'
	| 'invite-link-invalid'
	| 'account-exists'
	| 'invitation-exists'
	| 'oidc-claims'
	| 'oidc-email-taken'
	| 'oidc-no-email'
	| 'oidc-not-allowed'
	| 'oidc-unavailable'
	| 'oidc-misconfigured'
	| 'oidc-cancelled'
	| 'oidc-failed'
	| 'oidc-identity-taken'
	| 'oidc-blocked'
	| 'last-sign-in';

// Kept in memory only: it exists solely to prove access to the server log, so it is never stored.
let setupTokenValue: string | undefined;
const failedLogins = createAttemptLimit(MAX_FAILED_LOGINS_PER_CLIENT, FAILED_LOGIN_MINUTES);
const failedAccountLogins = createAttemptLimit(MAX_FAILED_LOGINS_PER_ACCOUNT, FAILED_LOGIN_MINUTES);

// An address has at most 320 characters; a longer email must not make a larger key.
const accountKey = (client: string, email: string) =>
	`${clientKey(client)} ${normalizeEmail(email).slice(0, 320)}`;

/**
 * Counts a password check of `client` for `email` as failed before it runs: requests sent in
 * parallel would otherwise all pass the limit while their hashes run. False when it is refused.
 */
function takeAttempt(client: string, email: string, now: Date): boolean {
	if (pendingHashes >= MAX_PENDING_HASHES) return false;
	// The client first: a client it refuses must not leave a key for every email it names.
	if (!failedLogins.take(clientKey(client), now)) return false;
	if (failedAccountLogins.take(accountKey(client, email), now)) return true;
	failedLogins.giveBack(clientKey(client));
	return false;
}

/**
 * A password check that matched: its attempt does not count, and the failures of `client` for this
 * account are forgotten. Those for other accounts stay, so one known password cannot reset the
 * count against another account.
 */
function attemptSucceeded(client: string, email: string) {
	failedLogins.giveBack(clientKey(client));
	forgetFailures(client, email);
}

/** Forgets the failures of `client` for this account. Those of other clients stay: they may guess. */
export function forgetFailures(client: string, email: string) {
	failedAccountLogins.forget(accountKey(client, email));
}

function sameText(a: string, b: string): boolean {
	return timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
}

// Asynchronous, so the thread pool hashes while the server keeps answering other requests.
const scryptAsync = promisify(scrypt) as (
	password: string,
	salt: Buffer,
	keyLength: number,
	options: ScryptOptions
) => Promise<Buffer>;

// OWASP's minimum for scrypt. The hash carries its parameters, so raising them later leaves the
// stored hashes verifiable.
const COST = { N: 2 ** 17, r: 8, p: 1 };

// Every hash takes 128 MiB and a thread of the pool that file and DNS calls wait on too (4 by
// default). The failed-login count is per client, so without a limit across clients, logins
// from many addresses would take all of both.
const PARALLEL_HASHES = 2;
// Beyond this many waiting or running hashes a login is refused rather than queued.
const MAX_PENDING_HASHES = 16;
const hashing = createLimiter(PARALLEL_HASHES);
let pendingHashes = 0;

async function scryptWith(password: string, salt: Buffer, keyLength: number, cost: typeof COST) {
	pendingHashes++;
	try {
		// Node refuses more than 32 MiB by default; scrypt needs 128 * N * r bytes.
		const maxmem = 2 * 128 * cost.N * cost.r;
		return await hashing(() => scryptAsync(password, salt, keyLength, { ...cost, maxmem }));
	} finally {
		pendingHashes--;
	}
}

export async function hashPassword(password: string, cost = COST): Promise<string> {
	const salt = randomBytes(16);
	const hash = await scryptWith(password, salt, 64, cost);
	return ['scrypt', cost.N, cost.r, cost.p, salt.toString('base64'), hash.toString('base64')].join(
		'$'
	);
}

async function passwordMatches(password: string, stored: string): Promise<boolean> {
	const [, N, r, p, salt, hash] = stored.split('$');
	const expected = Buffer.from(hash, 'base64');
	const cost = { N: Number(N), r: Number(r), p: Number(p) };
	return timingSafeEqual(
		await scryptWith(password, Buffer.from(salt, 'base64'), expected.length, cost),
		expected
	);
}

// Compared against when an email address is unknown, so a login takes as long as with a known one.
let unknownUserHash: string | undefined;

// Addresses are compared and stored in lowercase: nobody expects their login to depend on it.
export function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

// Only what tells a typo from an address; whether mail arrives there only sending can tell.
export function looksLikeEmail(email: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function findUser(db: DatabaseSync, email: string) {
	return db
		.prepare('SELECT id, email, password_hash FROM users WHERE email = ?')
		.get(normalizeEmail(email)) as
		{ id: number; email: string; password_hash: string | null } | undefined;
}

export function accountExists(db: DatabaseSync, email: string): boolean {
	return findUser(db, email) !== undefined;
}

function adminExists(db: DatabaseSync): boolean {
	return db.prepare("SELECT 1 FROM user_roles WHERE role = 'admin'").get() !== undefined;
}

/**
 * Stores a user with an already hashed password, or none for an account that logs in through an
 * identity provider; callers check the address and run it in a transaction.
 */
export function insertUser(
	db: DatabaseSync,
	email: string,
	passwordHash: string | null,
	roles: Role[]
): number {
	const { lastInsertRowid } = db
		.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
		.run(normalizeEmail(email), passwordHash);
	for (const role of roles) {
		db.prepare('INSERT INTO user_roles (user_id, role) VALUES (?, ?)').run(lastInsertRowid, role);
	}
	return Number(lastInsertRowid);
}

/**
 * Whether a user with the role `admin` exists. While none does, a setup token is created and
 * written to the log once.
 */
export function checkAdminAccount(db: DatabaseSync): boolean {
	if (adminExists(db)) {
		setupTokenValue = undefined;
		return true;
	}
	if (!setupTokenValue) {
		setupTokenValue = randomBytes(24).toString('base64url');
		logAlways(`No admin account yet. Set it up at /setup with the setup token ${setupTokenValue}`);
	}
	return false;
}

/** Whether `token` opens the setup: no admin exists yet and it is the token in the log. */
export function checkSetupToken(
	db: DatabaseSync,
	token: string
): { error: AuthProblem } | undefined {
	if (checkAdminAccount(db)) return { error: 'admin-exists' };
	if (!token) return { error: 'setup-token-missing' };
	if (!setupTokenValue || !sameText(token, setupTokenValue)) return { error: 'wrong-setup-token' };
	return undefined;
}

/** Creates the first user, with the role `admin`; returns why when it cannot. */
export async function setupAdmin(
	db: DatabaseSync,
	form: { token: string; email: string; password: string }
): Promise<{ error: AuthProblem } | undefined> {
	const refused = checkSetupToken(db, form.token);
	if (refused) return refused;
	if (!looksLikeEmail(normalizeEmail(form.email))) return { error: 'email-invalid' };
	if (form.password.length < MIN_PASSWORD_LENGTH) return { error: 'password-too-short' };
	const passwordHash = await hashPassword(form.password);
	// Checked again: a second submit, a double click say, passed the check above while this one
	// was hashing.
	const problem = inTransaction(db, (): { error: AuthProblem } | undefined => {
		if (adminExists(db)) return { error: 'admin-exists' };
		// Only after a reopen, when the last admin lost the role: the address may have an account.
		if (accountExists(db, form.email)) return { error: 'account-exists' };
		const id = insertUser(db, form.email, passwordHash, ['admin']);
		// Keys that predate owners need someone to manage them.
		db.prepare('UPDATE api_keys SET owner_id = ? WHERE owner_id IS NULL').run(id);
		return undefined;
	});
	checkAdminAccount(db);
	return problem;
}

/**
 * Checks the credentials of one client. Returns a new session token, or why not; a client is
 * blocked for a while after too many failures, and every client while too many hashes wait.
 */
export async function login(
	db: DatabaseSync,
	client: string,
	form: { email: string; password: string },
	now = new Date()
): Promise<{ session: string } | { error: AuthProblem }> {
	// Left empty by mistake: no guess that counts as a failed login.
	if (!form.email.trim()) return { error: 'email-invalid' };
	if (!form.password) return { error: 'password-missing' };
	if (!takeAttempt(client, form.email, now)) return { error: 'blocked' };
	const user = findUser(db, form.email);
	// A password is checked even for an unknown address, so the answer time does not tell which.
	unknownUserHash ??= await hashPassword(randomBytes(16).toString('hex'));
	const matches = await passwordMatches(form.password, user?.password_hash ?? unknownUserHash);
	if (!user || !matches) return { error: 'wrong-credentials' };
	attemptSucceeded(client, form.email);
	return { session: createSession(db, user.id, now) };
}

/**
 * Confirms the user of `session` by their current password, before a change only they may make.
 * A wrong password counts as a failed login of `client`. Returns the user, or why not.
 */
export async function checkCurrentPassword(
	db: DatabaseSync,
	client: string,
	session: string,
	password: string,
	now = new Date()
): Promise<{ userId: number } | { error: AuthProblem }> {
	if (!password) return { error: 'current-password-missing' };
	const user = sessionUser(db, session, now);
	const email = user?.email ?? '';
	if (!takeAttempt(client, email, now)) return { error: 'blocked' };
	const stored = user && findUser(db, user.email);
	// An account without a password has no current one to give; it sets one by a reset.
	unknownUserHash ??= await hashPassword(randomBytes(16).toString('hex'));
	const matches = await passwordMatches(password, stored?.password_hash ?? unknownUserHash);
	if (!stored || !matches) return { error: 'wrong-current-password' };
	attemptSucceeded(client, email);
	return { userId: stored.id };
}

/**
 * Replaces the password of the user of `session` and ends every other session of that user.
 * A wrong current password counts as a failed login of `client`. Returns why when nothing was
 * changed.
 */
export async function changePassword(
	db: DatabaseSync,
	client: string,
	session: string,
	form: { current: string; password: string },
	now = new Date()
): Promise<{ error: AuthProblem } | undefined> {
	const checked = await checkCurrentPassword(db, client, session, form.current, now);
	if ('error' in checked) return checked;
	if (form.password.length < MIN_PASSWORD_LENGTH) return { error: 'new-password-too-short' };
	if (form.password === form.current) return { error: 'new-password-is-current' };
	const passwordHash = await hashPassword(form.password);
	inTransaction(db, () => setPasswordHash(db, checked.userId, passwordHash, session));
	return undefined;
}

/**
 * Sets the password of the user, ends their sessions except `keepSession`, and voids their reset
 * links: a reset mail the user did not ask for is a reason to change the password, and its link
 * must not outlive the change. Runs inside the caller's transaction.
 */
export function setPasswordHash(
	db: DatabaseSync,
	userId: number,
	passwordHash: string,
	keepSession?: string
) {
	db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, userId);
	endSessions(db, userId, keepSession);
	db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(userId);
}

export function createSession(db: DatabaseSync, userId: number, now: Date): string {
	// Expired sessions are useless; removed here, they cannot pile up over the life of an instance.
	db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now.toISOString());
	const token = randomBytes(32).toString('base64url');
	db.prepare(
		'INSERT INTO sessions (token_hash, user_id, expires_at, ends_at) VALUES (?, ?, ?, ?)'
	).run(
		sha256(token),
		userId,
		new Date(now.getTime() + SESSION_IDLE_MINUTES * 60_000).toISOString(),
		new Date(now.getTime() + SESSION_MAX_HOURS * 3_600_000).toISOString()
	);
	return token;
}

/**
 * Moves the idle end of a live session on, as a request of its user does; never past the end
 * 12 hours after the login.
 */
export function touchSession(db: DatabaseSync, token: string | undefined, now = new Date()) {
	if (!token) return;
	const idleEnd = new Date(now.getTime() + SESSION_IDLE_MINUTES * 60_000);
	// At most one write a minute per session: every page view and form submit comes through here.
	const writtenWithinAMinute = new Date(idleEnd.getTime() - 60_000);
	db.prepare(
		`UPDATE sessions SET expires_at = min(?, ends_at)
		WHERE token_hash = ? AND expires_at > ? AND expires_at < ? AND expires_at < ends_at`
	).run(
		idleEnd.toISOString(),
		sha256(token),
		now.toISOString(),
		writtenWithinAMinute.toISOString()
	);
}

/** Whether the user has a password; an account created through an identity provider has none. */
export function hasPassword(db: DatabaseSync, userId: number): boolean {
	const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as
		{ password_hash: string | null } | undefined;
	return row?.password_hash != null;
}

/** The user of a session that has not expired; undefined for none. */
export function sessionUser(
	db: DatabaseSync,
	token: string | undefined,
	now = new Date()
): SessionUser | undefined {
	if (!token) return undefined;
	const row = db
		.prepare(
			`SELECT users.id, users.email,
				(SELECT json_group_array(role) FROM user_roles WHERE user_id = users.id) AS roles
			FROM sessions JOIN users ON users.id = sessions.user_id
			WHERE sessions.token_hash = ? AND sessions.expires_at > ?`
		)
		.get(sha256(token), now.toISOString()) as
		{ id: number; email: string; roles: string } | undefined;
	return row && { id: row.id, email: row.email, roles: JSON.parse(row.roles) as Role[] };
}

/** Ends every session of the user, except `keepSession`, such as the one changing the password. */
export function endSessions(db: DatabaseSync, userId: number, keepSession?: string) {
	db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(
		userId,
		keepSession ? sha256(keepSession) : ''
	);
}

export function deleteSession(db: DatabaseSync, token: string) {
	deleteSessionByHash(db, sha256(token));
}

/** Ends the session whose token hashes to `hash`, as a flow remembers it. */
export function deleteSessionByHash(db: DatabaseSync, hash: string) {
	db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash);
}

export type GrantResult = 'granted' | 'already-admin' | 'unknown-account';

/**
 * Gives the account of `email` the role `admin`, for when no admin can log in any more. With
 * `passwordHash`, also sets its password and ends its sessions and reset links. Deletes nothing.
 */
export function grantAdmin(db: DatabaseSync, email: string, passwordHash?: string): GrantResult {
	const user = findUser(db, email);
	if (!user) return 'unknown-account';
	return inTransaction(db, () => {
		const { changes } = db
			.prepare("INSERT INTO user_roles (user_id, role) VALUES (?, 'admin') ON CONFLICT DO NOTHING")
			.run(user.id);
		if (passwordHash !== undefined) setPasswordHash(db, user.id, passwordHash);
		return changes ? 'granted' : 'already-admin';
	});
}
