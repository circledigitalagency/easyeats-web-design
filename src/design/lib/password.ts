/**
 * Password rules. Their screens do not all ask for the same thing, so each screen names the policy theirs uses:
 *  - 'owner'    12+ characters, upper, lower, digit, special. Owner activation.
 *  - 'staff'    8+ characters, upper, lower, digit, special. Staff activation.
 *  - 'recovery' 8+ characters, upper and lower case, digit. Account recovery.
 *  - 'basic'    8+ characters. Reset link, first sign-in, and Settings (the server has the final say).
 */
export type PasswordPolicy = 'owner' | 'staff' | 'recovery' | 'basic';

export interface PasswordRule {
  id: 'length' | 'upper' | 'lower' | 'digit' | 'special' | 'case' | 'match' | 'different';
  label: string;
  ok: boolean;
}

const MIN: Record<PasswordPolicy, number> = { owner: 12, staff: 8, recovery: 8, basic: 8 };
export const MIN_PASSWORD_LENGTH = MIN.owner;

export function checkPassword(password: string, confirm: string, current?: string, policy: PasswordPolicy = 'owner'): PasswordRule[] {
  const rules: PasswordRule[] = [{ id: 'length', label: `At least ${MIN[policy]} characters`, ok: password.length >= MIN[policy] }];
  if (policy === 'owner' || policy === 'staff') {
    rules.push(
      { id: 'upper', label: 'An uppercase letter', ok: /[A-Z]/.test(password) },
      { id: 'lower', label: 'A lowercase letter', ok: /[a-z]/.test(password) },
      { id: 'digit', label: 'A number', ok: /\d/.test(password) },
      { id: 'special', label: 'A special character, like ! or #', ok: /[^A-Za-z0-9]/.test(password) },
    );
  } else if (policy === 'recovery') {
    rules.push(
      { id: 'case', label: 'Upper and lower case letters', ok: /[A-Z]/.test(password) && /[a-z]/.test(password) },
      { id: 'digit', label: 'A number', ok: /\d/.test(password) },
    );
  }
  rules.push({ id: 'match', label: 'Both passwords match', ok: password.length > 0 && password === confirm });
  if (current !== undefined) {
    rules.push({ id: 'different', label: 'Different from your current password', ok: password.length > 0 && password !== current });
  }
  return rules;
}

export const isPasswordValid = (password: string, confirm: string, current?: string, policy: PasswordPolicy = 'owner') =>
  checkPassword(password, confirm, current, policy).every((r) => r.ok);
