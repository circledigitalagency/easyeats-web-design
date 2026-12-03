export type Role = 'owner' | 'manager' | 'sales' | 'admin';

export type AccountStatus = 'active' | 'locked' | 'suspended' | 'unapproved';

export interface Store {
  id: string;
  name: string;
  initials: string;
}

export interface User {
  id: string;
  firstName: string;
  surname: string;
  email: string;
  /** E.164, for example +27821110147. */
  phone: string | null;
  role: Role;
  /** The business name, shown in the side menu. */
  organisation?: string;
  status: AccountStatus;
  /** Owners: every store they own. Managers and sales: only their one assigned store (FR-117). */
  stores: Store[];
}

export interface Session {
  user: User;
  token: string;
  /** Epoch ms. Long-lived (30 days) only when "Remember me" was chosen (FR-602). */
  expiresAt: number;
  remember: boolean;
}

export interface SignInInput {
  email: string;
  password: string;
  remember: boolean;
}

/** Machine-readable reasons the UI maps to non-revealing messages (BR-P-158). */
export type AuthErrorCode =
  | 'invalid_credentials'
  | 'password_expired'
  | 'account_locked'
  | 'account_inactive'
  | 'rate_limited'
  | 'token_invalid'
  | 'sms_unavailable'
  | 'code_invalid'
  | 'code_expired'
  | 'code_locked'
  | 'resend_cooldown'
  | 'resend_limit'
  | 'email_taken'
  | 'weak_password'
  | 'recovery_session_expired';

export class AuthError extends Error {
  constructor(
    public code: AuthErrorCode,
    public meta: { attemptsLeft?: number; retryAfterSec?: number } = {},
  ) {
    super(code);
    this.name = 'AuthError';
  }
}

export interface RecoveryChallenge {
  /** Epoch ms when the SMS code stops working (5 minutes, FR-621). */
  expiresAt: number;
  /** Epoch ms when "Resend code" unlocks (60 seconds, FR-623). */
  resendAvailableAt: number;
  resendsLeft: number;
}

export type RecoveryStart = { status: 'sent'; challenge: RecoveryChallenge } | { status: 'no_phone' };
