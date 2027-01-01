import { m } from '#lib/paraglide/messages.js';
import type { Refusal } from '#lib/forms.js';
import { mailer } from '#lib/server/mail/index.js';
import { FAILED_LOGIN_MINUTES, MIN_PASSWORD_LENGTH, type AuthProblem } from './auth';
import { REQUEST_WINDOW_MINUTES } from './password-reset';

const MESSAGES: Record<AuthProblem, () => string> = {
	'admin-exists': () => m.auth_admin_exists(),
	'setup-token-missing': () => m.auth_setup_token_missing(),
	'wrong-setup-token': () => m.auth_wrong_setup_token(),
	'email-invalid': () => m.auth_email_invalid(),
	'password-too-short': () => m.auth_password_too_short({ min: MIN_PASSWORD_LENGTH }),
	blocked: () => m.auth_blocked({ minutes: FAILED_LOGIN_MINUTES }),
	'password-missing': () => m.auth_password_missing(),
	'current-password-missing': () => m.auth_current_password_missing(),
	'wrong-credentials': () => m.auth_wrong_credentials(),
	'wrong-current-password': () =>
		mailer() ? m.auth_wrong_current_password_mailed() : m.auth_wrong_current_password(),
	'new-password-too-short': () => m.auth_new_password_too_short({ min: MIN_PASSWORD_LENGTH }),
	'new-password-is-current': () => m.auth_new_password_is_current(),
	'reset-blocked': () => m.auth_reset_blocked({ minutes: REQUEST_WINDOW_MINUTES }),
	'reset-link-invalid': () => m.auth_reset_link_invalid(),
	'invite-link-invalid': () => m.auth_invite_link_invalid(),
	'account-exists': () => m.auth_account_exists(),
	'invitation-exists': () => m.auth_invitation_exists(),
	'oidc-claims': () => m.auth_oidc_claims(),
	'oidc-email-taken': () =>
		mailer() ? m.auth_oidc_email_taken() : m.auth_oidc_email_taken_ask_admin(),
	'oidc-no-email': () => m.auth_oidc_no_email(),
	'oidc-not-allowed': () => m.auth_oidc_not_allowed(),
	'oidc-unavailable': () => m.auth_oidc_unavailable(),
	'oidc-misconfigured': () => m.auth_oidc_misconfigured(),
	'oidc-cancelled': () => m.auth_oidc_cancelled(),
	'oidc-failed': () => m.auth_oidc_failed(),
	'oidc-identity-taken': () => m.auth_oidc_identity_taken(),
	'oidc-blocked': () => m.auth_oidc_blocked(),
	'last-sign-in': () => m.auth_last_sign_in()
};

/** Whether `code`, such as one from a query parameter, names a refusal. */
export function isAuthProblem(code: string | null): code is AuthProblem {
	return code !== null && Object.hasOwn(MESSAGES, code);
}

/** The message for the form, in the language of the request. */
export function authMessage(problem: AuthProblem): string {
	return MESSAGES[problem]();
}

/** The message of a refusal by `provider`, by its name: several are offered, and the browser was at another site. */
export function providerMessage(reason: string, provider?: { label: string }): string {
	return provider ? m.account_provider_refused({ provider: provider.label, reason }) : reason;
}

// The field of the account forms each refusal is about; the others concern the whole form.
const FIELDS: Partial<Record<AuthProblem, string>> = {
	'setup-token-missing': 'token',
	'wrong-setup-token': 'token',
	'email-invalid': 'email',
	'account-exists': 'email',
	'invitation-exists': 'email',
	'password-too-short': 'password',
	'new-password-too-short': 'password',
	'new-password-is-current': 'password',
	'password-missing': 'password',
	'current-password-missing': 'current',
	'wrong-current-password': 'current'
};

/** The refusal for the form: the message, and the field it is about. */
export function authRefusal(problem: AuthProblem): Refusal {
	const field = FIELDS[problem];
	return field ? { error: authMessage(problem), field } : { error: authMessage(problem) };
}
