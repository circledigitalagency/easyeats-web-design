/** Topics are server-managed identifiers (FR-681). This list is a PROPOSAL until the approved list arrives. */
export const TOPICS = [
  { id: 'general', label: 'General question' },
  { id: 'franchise_partner', label: 'Becoming a franchise partner' },
  { id: 'account_access', label: 'Signing in or account access' },
  { id: 'orders_payouts', label: 'Orders and payouts' },
  { id: 'menu', label: 'Menu and pricing' },
  { id: 'privacy', label: 'Privacy request' },
  { id: 'other', label: 'Something else' },
] as const;
export type TopicId = (typeof TOPICS)[number]['id'];

/** FR-682/683: one file, 10 MB (10,000,000 bytes). The extension list is a PROPOSAL until approved. */
export const MAX_FILE_BYTES = 10_000_000;
export const ALLOWED_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg', 'docx'] as const;

/** Versioned wording the consent tickbox was shown with (FR-684). */
export const CONSENT_VERSION = 'support-consent-v1';

export interface SupportRequestInput {
  fullName: string;
  email: string;
  business?: string;
  topic: TopicId;
  subject: string;
  message: string;
  /** Existing tracking ID, for follow-ups. Optional (FR-677). */
  existingRef?: string;
  attachment?: { name: string; size: number };
  /** The file itself, for the live submit. */
  file?: File;
  consentVersion: string;
}

export interface SupportReceipt {
  /** Unique, non-sequential. Not a credential and not a lookup token (FR-695). */
  trackingId: string;
  email: string;
  acceptedAt: number;
}

export type SupportErrorCode = 'uncertain' | 'rejected' | 'unavailable';
export class SupportError extends Error {
  constructor(public code: SupportErrorCode) {
    super(code);
  }
}
