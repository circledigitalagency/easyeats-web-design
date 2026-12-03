export const LANGUAGES = ['English', 'Afrikaans', 'isiZulu'] as const;
export type Language = (typeof LANGUAGES)[number];

export interface StoreSettings {
  storeId: string;
  /** E.164. We phone this number if nobody answers a new order (FR-107). */
  phone: string;
  /** Language of the reminder call for this store (FR-107). */
  language: Language;
}

export interface DeviceSession {
  id: string;
  device: string;
  where: string;
  /** "Active now" or "Last active 2 hours ago". */
  when: string;
  current: boolean;
}

/** Which record a verified phone number will be written to. Only the signed-in person's own number: a store's number is changed by support. */
export type PhoneTarget = { kind: 'profile' };

export interface CodeChallenge {
  /** Epoch ms. */
  expiresAt: number;
  /** Where the code was sent, masked for display. */
  sentTo: string;
}

export type SettingsErrorCode =
  | 'email_taken'
  | 'invalid' // bad number, name or email
  | 'wrong_password'
  | 'weak_password'
  | 'code_invalid'
  | 'code_expired'
  | 'code_locked'
  | 'forbidden'
  | 'failed';

export class SettingsError extends Error {
  constructor(
    public code: SettingsErrorCode,
    public meta: { attemptsLeft?: number } = {},
  ) {
    super(code);
  }
}

/** The settings of this browser only. The server never sees them (FR-121 alerts are raised in the browser). */
export interface NotificationPrefs {
  /** Browser alert for each new order. */
  push: boolean;
  sound: boolean;
  /** A nudge 30 minutes before the 2-hour review window closes. */
  review: boolean;
}
