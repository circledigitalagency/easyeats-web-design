import type { Review, ReplyActor } from './types';

/**
 * Reviews arrive from the WhatsApp webhook, the portal only reads them and replies (FR-456 to FR-458).
 * The server owns the 2-hour window, the WhatsApp delivery with its 3 retries, the immutable audit trail and
 * the delivery-status webhooks (FR-478 to FR-485). Errors are thrown as ReviewError.
 *
 * `list` returns every review for the store. Sorting, filtering and paging happen in the page for now, move
 * them behind query parameters when the list gets large (FR-486 to FR-488).
 */
export interface ReviewsApi {
  list(storeId: string): Promise<Review[]>;
  /** One reply per review. `actor` is only here because the mock has no session. */
  reply(storeId: string, actor: ReplyActor, reviewId: string, text: string): Promise<Review>;
}
