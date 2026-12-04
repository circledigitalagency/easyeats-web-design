import type { DeclineInput, Order } from './types';

export interface OrdersApi {
  list(storeId: string): Promise<Order[]>;
  accept(id: string): Promise<unknown>;
  /** Declines the whole order. Rejects with OrdersError: 'taken' when someone else already acted on it, 'failed' when the call did not go through. */
  decline(id: string, reason: DeclineInput): Promise<unknown>;
  ready(id: string): Promise<unknown>;
  /** The manual fallback: closes a Ready order without a number. Audited as manual. */
  complete(id: string): Promise<unknown>;
  /** Closes a Ready order after checking the collection number. Rejects with OrdersError code_wrong on a mismatch. */
  completeWithCode(id: string, code: string): Promise<unknown>;
}
