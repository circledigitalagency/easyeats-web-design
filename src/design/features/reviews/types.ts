/** Fixed for every franchise, not configurable (BR-P-111). */
export const REPLY_WINDOW_MS = 2 * 60 * 60 * 1000;
export const REPLY_MAX = 1000;
export const PAGE_SIZE = 10;
export const REFRESH_MS = 60_000;

export type DeliveryStatus = 'sent' | 'delivered' | 'read' | 'failed';

export interface ReviewReply {
  text: string;
  sentAt: string; // ISO
  /** Name of the manager or owner who replied (FR-483). */
  by: string;
  delivery: DeliveryStatus;
}

export interface Review {
  id: string;
  storeId: string;
  stars: 1 | 2 | 3 | 4 | 5;
  /** The portal never receives the full number (BR-P-117). */
  contactLast4: string;
  comment: string;
  orderRef: string;
  /** YYYY-MM-DD */
  orderDate: string;
  totalCents: number;
  createdAt: string; // ISO
  /** createdAt + 2 hours, fixed at ingestion (FR-459). */
  windowEnd: string; // ISO
  reply?: ReviewReply;
}

export type ReviewStatus = 'pending' | 'responded' | 'expired';

export interface ReplyActor {
  id: string;
  name: string;
}

export type ReviewErrorCode =
  | 'empty' // VAL-REV-001
  | 'expired' // VAL-REV-004
  | 'already_replied' // VAL-REV-005
  | 'delivery_failed' // WhatsApp failed after 3 tries (FR-480)
  | 'forbidden'
  | 'failed';

export class ReviewError extends Error {
  constructor(
    public code: ReviewErrorCode,
    message?: string,
  ) {
    super(message ?? code);
  }
}

/** Message texts from the use cases, kept in one place. */
export const MESSAGES = {
  'VAL-REV-001': 'Write a reply before sending.',
  'VAL-REV-003': "This review's response window has expired.",
  'VAL-REV-004': 'The response window has closed.',
  'VAL-REV-005': 'This review already has a reply. Only one reply can be sent.',
  delivery_failed: 'We could not deliver your reply on WhatsApp after three tries. It has been logged.',
} as const;
