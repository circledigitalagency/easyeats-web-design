import type { AuthErrorCode } from './types';

/** User-facing copy. Deliberately vague about account state (BR-P-158, FR-607, FR-616). */
export const SIGN_IN_MESSAGE: Partial<Record<AuthErrorCode, { tone: 'bad' | 'warn'; text: string }>> = {
  invalid_credentials: { tone: 'bad', text: 'Email or password is incorrect.' },
  account_locked: {
    tone: 'bad',
    text: 'This account is locked after too many failed attempts. Use Recover account to unlock it with a code sent to your cellphone, or contact support.',
  },
  account_inactive: { tone: 'warn', text: 'This account is not active. Please contact support.' },
  password_expired: { tone: 'warn', text: 'Your password has expired. Use Forgot password to set a new one.' },
  rate_limited: { tone: 'warn', text: 'Too many attempts. Please wait a few minutes and try again.' },
};

export const IDLE_NOTICE = 'You were signed out after 30 minutes of inactivity. Please sign in again.';
export const SMS_UNAVAILABLE = 'Unable to send verification code. Please try again later.';
