import type { User } from '../auth/types';
import type { CodeChallenge, DeviceSession, Language, PhoneTarget, StoreSettings } from './types';

/**
 * Account and store settings. The server owns: email-change links, SMS codes, password hashing, session
 * revocation and the audit trail (FR-157). Errors are thrown as SettingsError.
 * Everything is scoped to the signed-in person, and a manager may only touch their own store (FR-117).
 */
export interface SettingsApi {
  /** Name changes apply straight away. Returns the fields that changed, merged into the signed-in user. */
  updateName(userId: string, firstName: string, surname: string): Promise<Partial<User>>;

  /** Sends a link to the new address. The email only changes once it is opened (rejects email_taken). */
  requestEmailChange(userId: string, email: string): Promise<{ pendingEmail: string }>;
  cancelEmailChange(userId: string): Promise<void>;
  pendingEmail(userId: string): Promise<string | null>;

  /** Checks the current password before email or cellphone changes (rejects wrong_password). */
  verifyPassword(userId: string, password: string): Promise<void>;

  /**
   * Sends a 6-digit code by SMS to the new number. Nothing changes until `confirmPhoneChange`.
   * Changing your own number needs the current password too (rejects wrong_password).
   */
  requestPhoneChange(userId: string, target: PhoneTarget, phone: string, currentPassword?: string): Promise<CodeChallenge>;
  /** Writes the number to the target. Returns the updated user (profile) or store settings. */
  confirmPhoneChange(userId: string, code: string): Promise<{ user?: Partial<User>; store?: StoreSettings }>;

  getStore(storeId: string): Promise<StoreSettings>;
  setStoreLanguage(storeId: string, language: Language): Promise<StoreSettings>;

  /** Last sign-in and last password change, for the Security section. */
  securityInfo(userId: string): Promise<{ lastLoginAt: string; passwordChangedAt: string }>;

  /** Step 1: checks the current password and emails a token to the registered address (rejects wrong_password). */
  requestPasswordChange(userId: string, current: string): Promise<CodeChallenge>;
  /** Step 2: the emailed token plus the new password (rejects code_invalid, code_expired, weak_password). Signs out every other device (FR-612). */
  changePassword(userId: string, token: string, next: string): Promise<void>;
  listSessions(userId: string): Promise<DeviceSession[]>;
  signOutOthers(userId: string): Promise<void>;
}
