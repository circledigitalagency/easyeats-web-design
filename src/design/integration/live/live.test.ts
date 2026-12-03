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
import { toDetails, toDocument, toOwner, toSubmission, toUpdate } from './franchise';
import { maskEmail, settingsErrorFrom } from './settings';
import { challengeOf } from './auth';
import { toRegistration } from './membership';
import type { ApplicationInput } from '../../features/franchise/types';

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

describe('franchise', () => {
  const input = {
    restaurantName: 'Pizza Palace Soweto', foodType: 'Fast Food', address: '1 Vilakazi St, Soweto, Gauteng', companyName: 'PP Pty', companyAddress: '2 Main Rd', regNo: '2020/1', taxNo: '123',
    bankId: 'Nedbank', accountNo: '1234567890', accountType: 'Business Current / Cheque', alcohol: true, halal: false, licenceNo: 'GP/L/1', certifier: '', halalExpiry: '',
    keepOwnerIds: ['1'], newOwners: [{ name: ' Thandi ', surname: 'N', email: 'a@b.co', phone: '82 555 0147' }], documents: { food: [], licence: [], halal: [], tax: [], cipc: [], banking: [] }, acceptance: { accurate: true, terms: true, termsVersion: 'x' },
    addressParts: { street: '1 Vilakazi St', suburb: 'Orlando', city: 'Soweto', province: 'Gauteng', postalCode: '1804' }, idempotencyKey: 'k',
  } as ApplicationInput;
  it('builds their submission request', () => {
    const r = toSubmission(input, 'Nedbank', '198765');
    expect(r).toMatchObject({ restaurantName: 'Pizza Palace Soweto', alcoholService: 'Alcohol', alcoholLicense: 'GP/L/1', numberOfOwners: 3, registrationNumber: '2020/1' });
    expect(r.address).toMatchObject({ street: '1 Vilakazi St', suburb: 'Orlando', postalCode: '1804', fullAddress: '1 Vilakazi St, Soweto, Gauteng' });
    expect(r.banking).toEqual({ bankName: 'Nedbank', bankAccountNumber: '1234567890', bankAccountType: 'Business Current / Cheque', bankBranchCode: '198765' });
    expect(r.additionalOwners[0]).toEqual({ name: 'Thandi', surname: 'N', email: 'a@b.co', phoneNumber: '+27825550147' });
  });
  it('reads a franchise into the edit form and back', () => {
    const api = { name: 'PP', food_type: 'Italian', alcohol_service: 'Alcohol', street: '1 A', suburb: 'S', city: 'C', province: 'P', postal_code: '1', full_address: '1 A, S', companyDetails: { companyName: 'Co', alcoholLicense: 'L1' }, bankDetails: { bankName: 'ABSA', bankAccountNumber: '99' } };
    const d = toDetails(api);
    expect(d).toMatchObject({ restaurantName: 'PP', alcohol: true, licenceNo: 'L1', bankId: 'ABSA', accountNo: '99' });
    const same = toUpdate('5', api, { ...d }, '632005');
    expect(same).toMatchObject({ street: '1 A', suburb: 'S', alcohol_service: 'Alcohol', full_address: '1 A, S' });
    const moved = toUpdate('5', api, { ...d, address: '9 New Rd' }, '632005');
    expect(moved).toMatchObject({ street: '9 New Rd', suburb: '', full_address: '9 New Rd' });
    expect(moved.companyDetails.alcoholLicense).toBe('L1');
  });
  it('maps owners and documents', () => {
    expect(toOwner({ id: 7, name: 'A', surname: 'B', email: 'a@b.co', phoneNumber: '+27825550147' })).toMatchObject({ id: '7', phone: '82 555 0147', primary: false });
    expect(toDocument({ id: 1, documentType: 'HALAL_CERTIFICATE', originalFilename: 'h.pdf', url: 'u' })).toMatchObject({ zone: 'halal', name: 'h.pdf' });
    expect(toDocument({ id: 2, documentType: 'TAX_CERTIFICATE' })).toMatchObject({ zone: 'tax' });
    expect(toDocument({ id: 3, documentType: 'ID_DOCUMENT' })).toMatchObject({ zone: 'id' });
    expect(toDocument({ id: 4, documentType: 'SOMETHING_ELSE' })).toBeNull();
  });
});

describe('settings and recovery helpers', () => {
  it('turns their error text into our codes', () => {
    const e = (status: number, message: string) => ({ response: { status, data: { message } } });
    expect(settingsErrorFrom(e(400, 'Current password is incorrect')).code).toBe('wrong_password');
    expect(settingsErrorFrom(e(400, 'Email is already in use')).code).toBe('email_taken');
    expect(settingsErrorFrom(e(400, 'Code expired')).code).toBe('code_expired');
    expect(settingsErrorFrom(e(429, 'Too many attempts')).code).toBe('code_locked');
    expect(settingsErrorFrom(e(500, 'boom')).code).toBe('failed');
  });
  it('masks an email and gives recovery codes a countdown', () => {
    expect(maskEmail('thandi@example.com')).toBe('t•••@example.com');
    expect(challengeOf(120, 3, 1000)).toEqual({ expiresAt: 121000, resendAvailableAt: 61000, resendsLeft: 3 });
    expect(challengeOf(undefined, 2, 0).expiresAt).toBe(180000);
  });
});

describe('membership', () => {
  it('builds their public registration', () => {
    const r = toRegistration({
      restaurantName: 'Pizza Palace Soweto', foodType: 'Fast Food', address: '1 Vilakazi St, Soweto', companyName: 'PP', companyAddress: '2 Main', regNo: '2020/1', taxNo: '9', bankId: 'ABSA', accountNo: '1', accountType: 'Business Savings',
      alcohol: false, halal: true, licenceNo: '', certifier: 'SANHA', halalExpiry: '2027-01-01', keepOwnerIds: [], newOwners: [{ name: 'A', surname: 'B', email: 'a@b.co', phone: '082 555 0147' }],
      documents: { food: [], licence: [], halal: [], tax: [], cipc: [], banking: [] }, acceptance: { accurate: true, terms: true, termsVersion: 'x' }, idempotencyKey: 'k',
    } as unknown as ApplicationInput, '632005');
    expect(r).toMatchObject({ name: 'Pizza Palace Soweto', email: 'a@b.co', phone_number: '+27825550147', food_compliance: 'Halal', alcohol_service: 'Non-alcohol', street: '1 Vilakazi St, Soweto' });
    expect(r.owners).toHaveLength(1);
    expect(r.bankDetails.bankBranchCode).toBe('632005');
    expect(r.companyDetails.businessLicense).toBe('2020/1');
  });
});

import { toImportResult } from './menu';
describe('menu import', () => {
  it('reads their counts and their report', () => {
    expect(toImportResult('menu', { itemsCreated: 4 })).toEqual({ kind: 'menu', added: 4, updated: 0, errors: [] });
    expect(toImportResult('groups', { report: [{ row: 3, message: 'Price missing' }, { error: 'Bad row' }] }, true)).toEqual({ kind: 'groups', added: 0, updated: 0, errors: [{ row: 3, message: 'Price missing' }, { row: 2, message: 'Bad row' }] });
    expect(toImportResult('menu', { message: 'Nope' }, true).errors).toEqual([{ row: 1, message: 'Nope' }]);
  });
});

import { linkProblem, toActivation } from './auth';
describe('activation', () => {
  it('reads who an invite is for', () => {
    expect(toActivation({ name: 'Naledi', surname: 'K', email: 'n@x.co', phoneNumber: '', role: 'STOREMANAGER', franchiseName: 'Midrand' })).toEqual({ name: 'Naledi', surname: 'K', email: 'n@x.co', phone: undefined, role: 'Store manager', store: 'Midrand' });
  });
  it('says why a link failed', () => {
    const e = (reason?: string) => ({ response: { data: { reason } } });
    expect(linkProblem(e('EXPIRED'))).toBe('expired');
    expect(linkProblem(e('USED'))).toBe('used');
    expect(linkProblem(e('INVALIDATED'))).toBe('invalidated');
    expect(linkProblem(e())).toBe('not_found');
  });
});
