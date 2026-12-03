import type { Acquisition, CohortReport, FulfilmentReport, Range, RetentionReport, RevenueReport } from './types';

/**
 * Everything here is computed on the server from completed orders only (BRULE-ANL-001, 004). The portal never
 * calculates from raw orders. `storeIds` is the franchises the person picked, the server must still intersect it
 * with what they may see (BRULE-ANL-003).
 */
export interface ReportsApi {
  retention(storeIds: string[], range: Range): Promise<RetentionReport>;
  /** First-time customers grouped by the month they first ordered, last 6 months, newest first. */
  cohorts(storeIds: string[], acquisition: Acquisition): Promise<CohortReport>;
  /** Always one calendar month, `month` is YYYY-MM (FR-401). */
  revenue(storeIds: string[], month: string): Promise<RevenueReport>;
  /** Averages follow the range, the hourly breakdown is always today (FR-450). */
  fulfilment(storeIds: string[], range: Range): Promise<FulfilmentReport>;
}
