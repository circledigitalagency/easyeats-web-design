import type { ActivationDetails, ActivationFlow, RecoveryChallenge, RecoveryStart, Session, SignInInput } from './types';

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
  /**
   * Sets the new password. A new email is only requested here: it changes once the token sent to the new address is
   * confirmed with `confirmRecoveryEmail`. `emailToConfirm` is that address, or null when none was asked for.
   */
  completeRecovery(input: { newEmail?: string; newPassword: string }): Promise<{ emailToConfirm: string | null }>;
  /** The token that was sent to the new address (rejects code_invalid, code_expired). Works without a session. */
  confirmRecoveryEmail(token: string): Promise<void>;

  /** Checks an invite link and says who it is for. Rejects with token_invalid, and meta.reason says why. */
  validateActivation(token: string, flow: ActivationFlow): Promise<ActivationDetails>;
  /** 'code' links only: sends the 6-digit code by email or SMS. */
  sendActivationCode(token: string, channel: 'email' | 'sms'): Promise<RecoveryChallenge>;
  /** Sets the password and switches the account on. 'code' links need the code too (rejects code_invalid, code_expired, weak_password). */
  activate(input: { token: string; flow: ActivationFlow; password: string; code?: string }): Promise<void>;
  /** The first sign-in of a new account has to replace the temporary password. Needs the signed-in session. */
  changeFirstPassword(newPassword: string): Promise<void>;
}
