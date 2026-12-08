export type PayoutCycle = 'daily' | 'weekly' | 'monthly';
export type OrderPayoutStatus = 'paid' | 'pending' | 'refunded';

export interface CycleInfo {
  label: string;
  /** One line under the name. */
  blurb: string;
  /** Percent taken from each order by the payment gateway. */
  ratePct: number;
  frequency: string;
  window: string;
  minimum: string;
}

/**
 * ASSUMPTION: only the weekly figures (1.5%, 7-day rolling, no minimum) come from the screens we were given.
 * The daily and monthly rates are placeholders until Finance confirms them. The server should own this table.
 */
export const CYCLES: Record<PayoutCycle, CycleInfo> = {
  daily: { label: 'Daily', blurb: 'Paid every business day', ratePct: 2, frequency: 'Every business day at 23:59 SAST', window: 'Previous business day', minimum: 'No minimum' },
  weekly: { label: 'Weekly', blurb: 'Paid every Wednesday at 23:59 SAST', ratePct: 1.5, frequency: 'Every Wednesday at 23:59 SAST', window: '7-day rolling', minimum: 'No minimum' },
  monthly: { label: 'Monthly', blurb: 'Paid on the last day of the month', ratePct: 1, frequency: 'Last day of the month at 23:59 SAST', window: 'Calendar month', minimum: 'No minimum' },
};
export const CYCLE_ORDER: PayoutCycle[] = ['daily', 'weekly', 'monthly'];

/** What EasyEats charges on every completed order, on top of the gateway rate. */
export const PLATFORM_FEE_CENTS = 200;
export const VAT_RATE = 0.15;

/** A weekly settlement period. Weeks run Thursday to Wednesday and are paid on the Wednesday. */
export interface Period {
  /** First day, ISO. Also the id. */
  id: string;
  from: string;
  to: string;
  open: boolean;
}

export interface PayoutOrder {
  id: string;
  /** "WA-290" */
  ref: string;
  /** ISO timestamp. */
  at: string;
  /** First name and initial only. */
  customer: string;
  storeId: string;
  storeName: string;
  grossCents: number;
  platformCents: number;
  gatewayCents: number;
  deliveryCents: number;
  status: OrderPayoutStatus;
}

export interface PayoutsReport {
  period: Period;
  /** The day this period is paid out. */
  payDate: string;
  orders: PayoutOrder[];
}

export type InvoiceStatus = 'paid' | 'unpaid';
export interface Invoice {
  id: string;
  number: string;
  /** "October 2026" */
  periodLabel: string;
  issued: string;
  due: string;
  netCents: number;
  vatCents: number;
  totalCents: number;
  status: InvoiceStatus;
}

export interface BankAccount {
  bankName: string;
  country: string;
  accountLast4: string;
  branchCode: string;
  accountType: string;
  verifiedOn: string;
}

export interface Banking {
  account: BankAccount;
  lastPayout: { date: string; cents: number } | null;
  nextPayout: { date: string; cents: number };
  /** Null until the owner has chosen one (a brand-new account). */
  cycle: PayoutCycle | null;
  /** A change waiting for the current period to end. */
  pending: { cycle: PayoutCycle; effective: string } | null;
}

export type PaymentsErrorCode = 'same_cycle' | 'no_pending';
export class PaymentsError extends Error {
  constructor(public code: PaymentsErrorCode) {
    super(code);
  }
}

export const STATUS_STYLE: Record<OrderPayoutStatus, { label: string; bg: string; fg: string; icon: string }> = {
  paid: { label: 'Paid', bg: '#DCFCE7', fg: '#166534', icon: 'M5 12.5l4.5 4.5L19 7.5' },
  pending: { label: 'Pending', bg: '#FEF0D3', fg: '#7A3E06', icon: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.5V12l3 2' },
  refunded: { label: 'Refunded', bg: '#FDE8E8', fg: '#B42318', icon: 'M9 14l-4-4 4-4M5 10h9a5 5 0 010 10h-3' },
};
