import type { RecoveryStart, Session, SignInInput } from './types';

/**
 * Contract between the UI and the backend for sign-in and recovery.
 * The mock implementation lives in mockAuthApi.ts. To go live, write an HTTP version of this
 * interface (JWT per FR-597) and change the export in ./api.ts. Nothing else needs to change.
 */
export interface AuthApi {
  /** Rejects with AuthError. Never reveals whether an email exists (BR-P-158). */
  signIn(input: SignInInput): Promise<Session>;
  signOut(): Promise<void>;
  /** Returns the current session if the stored token is still valid. */
  restore(): Promise<Session | null>;

  /** Always resolves, whether or not the account exists (FR-607). */
  requestPasswordReset(identifier: string): Promise<void>;
  validateResetToken(token: string): Promise<boolean>;
  resetPassword(token: string, newPassword: string): Promise<void>;

  /** Phone verification, Method 2 (FR-618 to FR-635). */
  /** Their backend also needs the email or username the account was registered with, so it is asked for as well. */
  startPhoneRecovery(phone: string, identifier?: string): Promise<RecoveryStart>;
  resendRecoveryCode(): Promise<NonNullable<Extract<RecoveryStart, { status: 'sent' }>['challenge']>>;
  verifyRecoveryCode(code: string): Promise<void>;
  completeRecovery(input: { newEmail?: string; newPassword: string }): Promise<void>;
}
