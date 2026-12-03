import type { Banking, Invoice, Period, PayoutCycle, PayoutsReport } from './types';

/**
 * Money owed to the franchise. Amounts are cents. Payouts can be limited to some stores, but invoices and banking
 * belong to the whole franchise. Only owners reach any of this.
 */
export interface PaymentsApi {
  /** Newest first. The first one is the period still in progress. */
  periods(): Promise<Period[]>;
  payouts(storeIds: string[], periodId: string): Promise<PayoutsReport>;
  invoices(storeId: string): Promise<Invoice[]>;
  banking(storeId: string): Promise<Banking>;
  /** Takes effect when the current period ends. Choosing the current cycle is refused with `same_cycle`. */
  scheduleCycle(storeId: string, cycle: PayoutCycle): Promise<Banking>;
  /** Drops a waiting change. `no_pending` if there is none. */
  cancelCycleChange(storeId: string): Promise<Banking>;
}
