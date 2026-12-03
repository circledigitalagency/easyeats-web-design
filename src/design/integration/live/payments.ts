import api from '../../../lib/api';
import { weeklyPeriods } from '../../features/payments/calc';
import type { PaymentsApi } from '../../features/payments/paymentsApi';
import { PaymentsError, type Banking, type Invoice, type OrderPayoutStatus, type PayoutCycle, type PayoutOrder } from '../../features/payments/types';

/** Their payments responses. Amounts arrive in rands, ours are whole cents. */
const cents = (rands: unknown) => Math.round(Number(rands ?? 0) * 100);
const day = (v: unknown) => String(v ?? '').slice(0, 10);

interface ApiOrder {
  orderId?: number | string;
  orderRef?: string;
  dateTime?: string;
  customerName?: string;
  storeName?: string;
  storeId?: number | string;
  orderValue?: number;
  status?: string;
  feeBreakdown?: { marketplaceFee?: number; gatewayFee?: number; deliveryFee?: number };
}

const orderStatus = (s?: string): OrderPayoutStatus => {
  const v = String(s ?? '').toUpperCase();
  return v.includes('REFUND') ? 'refunded' : v.startsWith('PAID') || v === 'COMPLETED' || v === 'SETTLED' ? 'paid' : 'pending';
};

export function toPayoutOrder(o: ApiOrder, storeId: string): PayoutOrder {
  return {
    id: String(o.orderId ?? o.orderRef ?? ''),
    ref: o.orderRef ?? '',
    at: o.dateTime ? new Date(o.dateTime).toISOString() : new Date().toISOString(),
    customer: o.customerName ?? '',
    storeId: String(o.storeId ?? storeId),
    storeName: o.storeName ?? '',
    grossCents: cents(o.orderValue),
    platformCents: cents(o.feeBreakdown?.marketplaceFee),
    gatewayCents: cents(o.feeBreakdown?.gatewayFee),
    deliveryCents: cents(o.feeBreakdown?.deliveryFee),
    status: orderStatus(o.status),
  };
}

interface ApiInvoice {
  id?: number | string;
  invoiceNumber?: string;
  period?: string;
  issueDate?: string;
  dueDate?: string;
  netAmount?: number;
  vatAmount?: number;
  totalPayable?: number;
  status?: string;
}

export function toInvoice(i: ApiInvoice): Invoice {
  const issued = day(i.issueDate);
  const due = day(i.dueDate) || (issued ? new Date(new Date(`${issued}T00:00:00Z`).getTime() + 30 * 86_400_000).toISOString().slice(0, 10) : '');
  return {
    id: String(i.id ?? i.invoiceNumber ?? ''),
    number: i.invoiceNumber ?? '',
    periodLabel: i.period ?? '',
    issued,
    due,
    netCents: cents(i.netAmount),
    vatCents: cents(i.vatAmount),
    totalCents: cents(i.totalPayable),
    status: String(i.status ?? '').toUpperCase() === 'PAID' ? 'paid' : 'unpaid',
  };
}

interface ApiBanking {
  bankAccount?: { bankName?: string; maskedAccountNumber?: string; branchCode?: string; accountType?: string; verifiedDate?: string };
  cycle?: { activeCycle?: string; pendingCycle?: string | null; pendingEffectiveDate?: string | null; nextPayoutDate?: string; nextPayoutAmount?: number; lastPayoutDate?: string | null; lastPayoutAmount?: number | null };
}

const cycleOf = (c?: string | null): PayoutCycle => (String(c ?? 'WEEKLY').toLowerCase() as PayoutCycle);

export function toBanking(b: ApiBanking): Banking {
  const a = b.bankAccount ?? {};
  const c = b.cycle ?? {};
  return {
    account: {
      bankName: a.bankName ?? '',
      country: 'South Africa',
      accountLast4: String(a.maskedAccountNumber ?? '').replace(/\D/g, '').slice(-4),
      branchCode: a.branchCode ?? '',
      accountType: a.accountType ?? '',
      verifiedOn: day(a.verifiedDate),
    },
    lastPayout: c.lastPayoutDate ? { date: day(c.lastPayoutDate), cents: cents(c.lastPayoutAmount) } : null,
    nextPayout: { date: day(c.nextPayoutDate), cents: cents(c.nextPayoutAmount) },
    cycle: cycleOf(c.activeCycle),
    pending: c.pendingCycle ? { cycle: cycleOf(c.pendingCycle), effective: day(c.pendingEffectiveDate) } : null,
  };
}

const banking = (storeId: string): Promise<Banking> => api.get('/api/payments/banking', { params: { franchiseId: storeId } }).then((r) => toBanking(r.data as ApiBanking));

export const live: Partial<PaymentsApi> = {
  // Weeks run Thursday to Wednesday. There is nothing to ask the backend for, so they are worked out here.
  periods: async () => weeklyPeriods(new Date().toISOString().slice(0, 10), 12),
  async payouts(storeIds, periodId) {
    const period = weeklyPeriods(new Date().toISOString().slice(0, 10), 12).find((p) => p.id === periodId) ?? weeklyPeriods(new Date().toISOString().slice(0, 10), 1)[0];
    // Their endpoint returns every order for one franchise. The week is picked here.
    const per = await Promise.all(storeIds.map((id) => api.get('/api/payments/payouts', { params: { franchiseId: id } }).then((r) => ((r.data?.orders ?? []) as ApiOrder[]).map((o) => toPayoutOrder(o, id)))));
    const orders = per.flat().filter((o) => o.at.slice(0, 10) >= period.from && o.at.slice(0, 10) <= period.to).sort((a, b) => b.at.localeCompare(a.at));
    return { period, payDate: period.to, orders };
  },
  async invoices(storeId) {
    const r = await api.get('/api/payments/invoices', { params: { franchiseId: storeId } });
    return ((r.data?.invoices ?? []) as ApiInvoice[]).map(toInvoice);
  },
  banking,
  async scheduleCycle(storeId, cycle) {
    try {
      await api.post('/api/payments/cycle-change', { franchiseId: storeId, newCycle: cycle.toUpperCase() });
    } catch (e) {
      const msg = String((e as { response?: { data?: { message?: string } } }).response?.data?.message ?? '').toLowerCase();
      if (msg.includes('same') || msg.includes('already')) throw new PaymentsError('same_cycle');
      throw e;
    }
    return banking(storeId);
  },
};
