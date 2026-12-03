import { describe, expect, it } from 'vitest';
import { toCase, toDetail } from './cases';
import { toFranchise } from './franchise';
import { toPromotion } from './promotions';
import { toReview } from './reviews';
import { toMember } from './users';
import { toOrder } from './orders';

/** Their response shapes, as their own pages read them, turned into what our screens draw. */
describe('live adapters map their responses', () => {
  it('reviews', () => {
    const now = new Date('2026-12-01T10:00:00Z').getTime();
    const r = toReview({ id: 7, status: 'active', starRating: 4, comment: 'Nice', orderNumber: 'A1', price: 'R120.50', hashedPhone: '***4821', reviewedAt: '2026-12-01T09:30:00Z', remainingSeconds: 600 }, 's1', now);
    expect(r).toMatchObject({ id: '7', stars: 4, contactLast4: '4821', totalCents: 12050, storeId: 's1' });
    expect(new Date(r.windowEnd).getTime()).toBe(now + 600_000);
    expect(toReview({ id: 8, status: 'responded', starRating: 5, response: 'Thanks', respondedAt: '2026-12-01T09:40:00Z', reviewedAt: '2026-12-01T09:00:00Z' }, 's1', now).reply?.text).toBe('Thanks');
    expect(new Date(toReview({ id: 9, status: 'expired', starRating: 2 }, 's1', now).windowEnd).getTime()).toBeLessThan(now);
  });

  it('users', () => {
    expect(toMember({ id: 1, name: 'Thandi', surname: 'M', email: 'a@b.co', role: 'STOREMANAGER', franchiseId: 4, status: 'ACTIVE', phoneNumber: '+27821234567' })).toMatchObject({ role: 'manager', storeId: '4', status: 'active', firstName: 'Thandi' });
    expect(toMember({ id: 2, role: 'STOREOWNER', status: 'ACTIVE', onboardingStatus: 'EXPIRED' }).status).toBe('expired');
    expect(toMember({ id: 3, role: 'STORESALES', status: 'INACTIVE' })).toMatchObject({ role: 'sales', status: 'inactive' });
    expect(toMember({ id: 4, role: 'STOREMANAGER', activationState: 'VERIFICATION_IN_PROGRESS' }).status).toBe('pending');
  });

  it('promotions', () => {
    const p = toPromotion({ id: 3, title: 'Lunch', type: 'COUPON_CODE_PERCENTAGE', discountValue: 10, couponCode: 'SAVE10', status: 'SCHEDULED', segment: 'VIP', appliesTo: 'CATEGORIES', categoryIds: ['Pizza'], startDate: '2026-12-01', endDate: '2026-12-31', recurring: true, recurrencePattern: 'MONTHLY' }, 's1');
    expect(p).toMatchObject({ type: 'Coupon', status: 'Scheduled', items: ['Pizza'], repeat: 'monthly', code: 'SAVE10' });
    expect(p.audience).toContain('High-spend');
  });

  it('cases', () => {
    const c = toDetail({ id: 5, caseReference: 'FC-000005', subject: 'POS down', category: 'HARDWARE', franchiseId: 2, status: 'WAITING_FOR_FRANCHISE', messages: [{ id: 1, authorType: 'SYSTEM', message: 'Opened' }, { id: 2, authorType: 'ADMIN', authorName: 'Sam', message: 'Hi', attachments: [{ fileName: 'a.png', size: 10 }] }] });
    expect(c).toMatchObject({ ref: 'FC-000005', status: 'waiting', category: 'POS & Systems', storeId: '2' });
    expect(c.messages[0].kind).toBe('event');
    expect(c.messages[1]).toMatchObject({ kind: 'message', author: { role: 'support' }, files: [{ name: 'a.png', size: 10 }] });
    expect(toCase({ id: 6, status: 'RESOLVED_PENDING_CONFIRMATION' }).status).toBe('resolved');
  });

  it('franchises', () => {
    const f = toFranchise({ id: 9, name: 'Itani', status: 'ACTIVE', street: '1 Main', city: 'Joburg', mon_fri_open: '08:00:00', mon_fri_close: '17:00:00', saturday_open: '09:00', saturday_close: '13:00', submissionReference: 'EE-FRN-2026-0001' });
    expect(f).toMatchObject({ id: '9', status: 'active', reference: 'EE-FRN-2026-0001', address: '1 Main, Joburg' });
    expect(f.hours?.[0]).toEqual({ open: true, slots: [{ from: '08:00', to: '17:00' }] });
    expect(f.hours?.[6].open).toBe(false);
    expect(toFranchise({ id: 1, status: 'PENDING_REVIEW' }).hours).toBeNull();
  });

  it('orders', () => {
    expect(toOrder({ id: 1, status: 'INCOMING', orderTotal: 99, items: [{ itemName: 'Pie', quantity: 2 }] }).status).toBe('incoming');
  });
});

import { toBanking, toInvoice, toPayoutOrder } from './payments';

describe('payments', () => {
  it('maps banking, invoices and payout orders (rands to cents)', () => {
    const b = toBanking({ bankAccount: { bankName: 'FNB', maskedAccountNumber: '****4821', branchCode: '250655', accountType: 'Cheque', verifiedDate: '2026-01-05T00:00:00Z' }, cycle: { activeCycle: 'WEEKLY', pendingCycle: 'MONTHLY', pendingEffectiveDate: '2026-12-10', nextPayoutDate: '2026-12-09', nextPayoutAmount: 1234.5 } });
    expect(b).toMatchObject({ cycle: 'weekly', pending: { cycle: 'monthly', effective: '2026-12-10' }, nextPayout: { date: '2026-12-09', cents: 123450 } });
    expect(b.account.accountLast4).toBe('4821');
    expect(b.lastPayout).toBeNull();
    const i = toInvoice({ id: 1, invoiceNumber: 'INV-1', period: 'October 2026', issueDate: '2026-11-01', netAmount: 100, vatAmount: 15, totalPayable: 115, status: 'PAID' });
    expect(i).toMatchObject({ netCents: 10000, vatCents: 1500, totalCents: 11500, status: 'paid', due: '2026-12-01' });
    const o = toPayoutOrder({ orderId: 5, orderRef: 'WA-1', dateTime: '2026-12-02T10:00:00Z', orderValue: 200, status: 'PAID', feeBreakdown: { marketplaceFee: 2, gatewayFee: 3, deliveryFee: 0 } }, 's1');
    expect(o).toMatchObject({ grossCents: 20000, platformCents: 200, gatewayCents: 300, status: 'paid', storeId: 's1' });
  });
});
