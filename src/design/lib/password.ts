/** Password policy, FR-611: 12+ characters, upper, lower, digit, special, confirmation match, different from current. */
export interface PasswordRule {
  id: 'length' | 'upper' | 'lower' | 'digit' | 'special' | 'match' | 'different';
  label: string;
  ok: boolean;
}

export const MIN_PASSWORD_LENGTH = 12;

export function checkPassword(password: string, confirm: string, current?: string): PasswordRule[] {
  const rules: PasswordRule[] = [
    { id: 'length', label: `At least ${MIN_PASSWORD_LENGTH} characters`, ok: password.length >= MIN_PASSWORD_LENGTH },
    { id: 'upper', label: 'An uppercase letter', ok: /[A-Z]/.test(password) },
    { id: 'lower', label: 'A lowercase letter', ok: /[a-z]/.test(password) },
    { id: 'digit', label: 'A number', ok: /\d/.test(password) },
    { id: 'special', label: 'A special character, like ! or #', ok: /[^A-Za-z0-9]/.test(password) },
    { id: 'match', label: 'Both passwords match', ok: password.length > 0 && password === confirm },
  ];
  if (current !== undefined) {
    rules.push({ id: 'different', label: 'Different from your current password', ok: password.length > 0 && password !== current });
  }
  return rules;
}

export const isPasswordValid = (password: string, confirm: string, current?: string) =>
  checkPassword(password, confirm, current).every((r) => r.ok);
