import type { SupportReceipt, SupportRequestInput } from './types';

/**
 * Public support intake. The server must persist the request, tracking ID and the Jira and email
 * jobs in one transaction before returning a receipt (FR-689). The browser never talks to Jira.
 */
export interface SupportApi {
  /** `key` is an idempotency key generated once per request context (FR-688, FR-690). */
  submit(input: SupportRequestInput, key: string): Promise<SupportReceipt>;
  /** After an uncertain timeout: look up the outcome for the same key (FR-691). */
  resolve(key: string): Promise<SupportReceipt | null>;
}
