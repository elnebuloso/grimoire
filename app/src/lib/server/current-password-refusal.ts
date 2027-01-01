import { m } from '#lib/paraglide/messages.js';
import type { Forgettable } from '#lib/forms.js';
import type { AuthProblem } from './auth/auth.js';
import { authRefusal } from './auth/auth-messages.js';
import { mailer } from './mail/index.js';

/**
 * The refusal for a form that asks for the current password. `forgotten` where a link for a new one
 * can be mailed: who tried until the block has most likely forgotten it.
 */
export function currentPasswordRefusal(problem: AuthProblem): Forgettable {
	const refusal = authRefusal(problem);
	if (!mailer()) return refusal;
	if (problem === 'blocked') return { ...refusal, forgotten: 'blocked' };
	return problem === 'wrong-current-password'
		? { ...refusal, error: m.account_wrong_current_password(), forgotten: 'wrong' }
		: refusal;
}
