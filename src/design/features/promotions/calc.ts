/** The promotion maths from the requirements, in cents. The server owns these, they live here so the mock and tests share one reading. */

/** FR-204: never more than the order is worth. */
export const percentageDiscountCents = (subtotalCents: number, pct: number) => Math.max(0, Math.min(Math.round((pct / 100) * subtotalCents), subtotalCents));

/** FR-215 */
export const freeItems = (quantity: number, x: number, y: number) => (x >= 1 ? Math.floor(quantity / x) * y : 0);

/** FR-231: 0 when there were no orders. */
export const redemptionRatePct = (withPromo: number, totalOrders: number) => (totalOrders > 0 ? (withPromo / totalOrders) * 100 : 0);

/** FR-232: baseline is the same number of days straight before the start (FR-234). */
export const revenueImpactCents = (revenueDuring: number, baseline: number) => revenueDuring - baseline;

/** FR-233: 0 when no discount was given. */
export const roiPct = (incrementalRevenue: number, discountGiven: number) => (discountGiven > 0 ? ((incrementalRevenue - discountGiven) / discountGiven) * 100 : 0);
