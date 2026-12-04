/**
 * What the dashboard reads. These match their /api/dashboard/* responses, so connecting is a plain GET.
 * `change` is a percentage against the previous period.
 */
export interface DashboardParams {
  /** Days back from today. 0 when startDate and endDate are given. */
  days: number;
  franchiseId?: string;
  startDate?: string;
  endDate?: string;
}

export interface Summary {
  sales?: { value?: number; change?: number };
  orderVolume?: { value?: number; change?: number };
  ticketSize?: { value?: number; change?: number };
  cancelledOrders?: { count?: number; rate?: number; change?: number; health?: string };
}
export interface Sales {
  dailyTrend?: { date: string; sales: number }[];
  priorTrend?: { date: string; sales: number }[];
}
export interface OrdersStats {
  dailyVolume?: { date: string; count: number }[];
  /** [weekday 0 = Sunday .. 6][hour 0..23] = number of orders. */
  heatmap?: number[][];
}
export interface TicketSize {
  avgTicketSize?: number;
  dailyTrend?: { date: string; avg: number }[];
  priorTrend?: { date: string; avg: number }[];
}
export interface Cancellations {
  byParty?: { customer?: number; restaurant?: number; unknown?: number };
  rateTrend?: { date: string; rate: number }[];
}

export interface DashboardApi {
  summary(p: DashboardParams): Promise<Summary>;
  sales(p: DashboardParams): Promise<Sales>;
  orders(p: DashboardParams): Promise<OrdersStats>;
  ticketSize(p: DashboardParams): Promise<TicketSize>;
  cancellations(p: DashboardParams): Promise<Cancellations>;
  /** The dashboard for the range and stores as a CSV file. Their backend has no export. */
  exportReport(p: DashboardParams): Promise<Blob>;
}

export interface DashboardData {
  summary: Summary;
  sales: Sales;
  orders: OrdersStats;
  ticket: TicketSize;
  cancellations: Cancellations;
}
