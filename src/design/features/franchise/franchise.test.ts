import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/delay', () => ({ delay: () => Promise.resolve() }));

import { blankHours, summarizeHours } from './format';
import { BANKS, mockAuditLog, mockFranchiseApi as api, resetMockFranchises } from './mockFranchiseApi';
import { FranchiseError } from './types';
import { blankDraft, draftFromRejected, firstBadStep, toInput, validateStep, type Draft } from './wizard/draft';
import { documentProblem, hoursProblems, pictureProblem, specialProblem, validateCore } from './validate';

const pdf = (name = 'cert.pdf') => new File(['x'], name, { type: 'application/pdf' });

async function filledDraft(over: Partial<Draft> = {}): Promise<Draft> {
  const ctx = await api.loadWizardContext();
  return {
    ...blankDraft(ctx.owners),
    restaurantName: 'Pizza Palace Fourways',
    foodType: 'Italian',
    address: '1 Fourways Blvd, Fourways',
    companyName: ctx.company.name,
    companyAddress: ctx.company.address,
    regNo: '2019/123456/07',
    bankId: 'standard-bank',
    accountNo: '1234567890',
    accountType: 'Business Savings',
    documents: { food: [pdf()], licence: [], halal: [], tax: [], cipc: [], banking: [] },
    accurate: true,
    terms: true,
    ...over,
  };
}

beforeEach(() => resetMockFranchises());

describe('hours summary', () => {
  it('joins neighbouring days with the same times', () => {
    const h = blankHours().map(() => ({ open: true, slots: [{ from: '10:00', to: '22:00' }] }));
    expect(summarizeHours(h)).toBe('Mon to Sun, 10:00 to 22:00');
    h[6] = { open: true, slots: [{ from: '09:00', to: '17:00' }] };
    expect(summarizeHours(h)).toBe('Mon to Sat, 10:00 to 22:00. Sun, 09:00 to 17:00');
  });
  it('says so when every day is closed', () => expect(summarizeHours(blankHours())).toBe('Closed all week'));
});

describe('hours validation (FR-581)', () => {
  it('flags closing at or before opening, only on open days', () => {
    const h = blankHours();
    h[0].slots[0] = { from: '10:00', to: '10:00' };
    expect(hoursProblems(h)).toEqual({});
    h[0].open = true;
    expect(hoursProblems(h)[0]).toBe('Closing time must be after opening time');
  });
  it('wants the second window after the first', () => {
    const h = blankHours();
    h[2] = { open: true, slots: [{ from: '09:00', to: '14:00' }, { from: '13:00', to: '20:00' }] };
    expect(hoursProblems(h)[2]).toMatch(/second window/i);
  });
  it('checks special days', () => {
    expect(specialProblem({ date: '', closed: true, from: '', to: '' }, [])).toBe('Choose a date');
    expect(specialProblem({ date: '2026-12-25', closed: true, from: '', to: '' }, [{ id: 'a', date: '2026-12-25', closed: true, from: '', to: '' }])).toMatch(/already/);
    expect(specialProblem({ date: '2026-12-26', closed: false, from: '18:00', to: '10:00' }, [])).toMatch(/Closing time/);
    expect(specialProblem({ date: '2026-12-26', closed: true, from: '', to: '' }, [])).toBeNull();
  });
});

describe('documents (FR-568)', () => {
  it('accepts a PDF and rejects other types and big files', () => {
    expect(documentProblem({ name: 'a.pdf', type: 'application/pdf', size: 100 })).toBeNull();
    expect(documentProblem({ name: 'a.png', type: 'image/png', size: 100 })).toBe('Only PDF files are accepted.');
    expect(documentProblem({ name: 'a.pdf.exe', type: '', size: 100 })).toBe('Only PDF files are accepted.');
    expect(documentProblem({ name: 'a.pdf', type: 'application/pdf', size: 10 * 1024 * 1024 + 1 })).toBe('This file is over 10 MB. Choose a smaller file.');
  });
});

describe('core field validation', () => {
  it('requires everything except the tax number, with the field name in the message (FR-569)', async () => {
    const e = validateCore(['restaurantName', 'taxNo', 'regNo'], { ...(await filledDraft()), restaurantName: ' ', regNo: '', taxNo: '' }, BANKS);
    expect(e).toEqual({ restaurantName: 'Restaurant name is required', regNo: 'Company registration number is required' });
  });
  it('only accepts a bank from the list and digits for the account', async () => {
    const d = await filledDraft();
    expect(validateCore(['bankId'], { ...d, bankId: 'made-up' }, BANKS).bankId).toBeTruthy();
    expect(validateCore(['accountNo'], { ...d, accountNo: '12ab' }, BANKS).accountNo).toBeTruthy();
  });
});

describe('wizard steps', () => {
  it('step 1 checks only the owners who are new', async () => {
    const d = await filledDraft();
    expect(validateStep(1, d, BANKS)).toEqual({});
    d.owners.push({ kind: 'new', key: 'n1', data: { name: '', surname: 'X', email: 'nope', phone: '12' } });
    const e = validateStep(1, d, BANKS);
    expect(Object.keys(e).sort()).toEqual(['owner:n1:email', 'owner:n1:name', 'owner:n1:phone']);
  });
  it('blocks halal + alcohol whichever was chosen first (VAL-FRN-020)', async () => {
    expect(validateStep(2, await filledDraft({ alcohol: true, halal: true }), BANKS).conflict).toMatch(/halal certified/i);
    expect(validateStep(2, await filledDraft({ alcohol: false, halal: true }), BANKS).conflict).toBeUndefined();
  });
  it('asks for licence proof only with alcohol, and halal proof only with halal (FR-621)', async () => {
    const plain = validateStep(3, await filledDraft(), BANKS);
    expect(plain).toEqual({});
    const alc = validateStep(3, await filledDraft({ alcohol: true }), BANKS);
    expect(alc.licenceNo).toBeTruthy();
    expect(alc.licenceDoc).toBeTruthy();
    const hal = validateStep(3, await filledDraft({ halal: true }), BANKS);
    expect(hal.certifier && hal.halalExpiry && hal.halalDoc).toBeTruthy();
  });
  it('requires the food certificate', async () => {
    expect(validateStep(3, await filledDraft({ documents: { food: [], licence: [], halal: [], tax: [], cipc: [], banking: [] } }), BANKS).foodDoc).toBeTruthy();
  });
  it('manual address needs every part', async () => {
    const e = validateStep(2, await filledDraft({ manualAddress: true, street: '1 Main' }), BANKS);
    expect(Object.keys(e).sort()).toEqual(['city', 'postal', 'province', 'suburb']);
  });
  it('sends the owner back to the first step with a problem', async () => {
    expect(firstBadStep(await filledDraft(), BANKS)).toBeNull();
    expect(firstBadStep(await filledDraft({ regNo: '' }), BANKS)).toBe(3);
    expect(firstBadStep(await filledDraft({ restaurantName: '' }), BANKS)).toBe(2);
  });
  it('does not send proof for options that are switched off', async () => {
    const d = await filledDraft({ documents: { food: [pdf()], licence: [pdf('l.pdf')], halal: [pdf('h.pdf')], tax: [], cipc: [], banking: [] } });
    const i = toInput(d, 'k');
    expect(i.documents.licence).toHaveLength(0);
    expect(i.documents.halal).toHaveLength(0);
  });
});

describe('submitting (FR-574, FR-575, FR-585)', () => {
  it('creates a Pending Review franchise with no hours, a reference, and an audit trail', async () => {
    const r = await api.submit(toInput(await filledDraft(), 'key-1'));
    expect(r.reference).toMatch(/^EE-FRN-\d{4}-\d{4}$/);
    const mine = (await api.list()).find((f) => f.id === r.franchiseId)!;
    expect(mine.status).toBe('pending');
    expect(mine.hours).toBeNull();
    const actions = mockAuditLog().map((a) => a.action);
    expect(actions).toEqual(expect.arrayContaining(['CREATE_APPLICATION', 'UPLOAD_DOCUMENT', 'SUBMIT_APPLICATION', 'JIRA_TICKET_RAISED', 'EMAIL_SENT', 'STATUS_CHANGED']));
  });
  it('is safe to retry: the same key never makes two applications', async () => {
    const input = toInput(await filledDraft(), 'same');
    const a = await api.submit(input);
    const b = await api.submit(input);
    expect(b).toEqual(a);
    expect((await api.list()).filter((f) => f.name === 'Pizza Palace Fourways')).toHaveLength(1);
  });
  it('blocks a duplicate name + address (FR-573)', async () => {
    const d = await filledDraft({ restaurantName: ' pizza palace  MIDRAND ', address: '14 old pretoria road, midrand' });
    await expect(api.submit(toInput(d, 'dup'))).rejects.toMatchObject({ code: 'duplicate' });
  });
  it('rejects an unknown bank and the halal + alcohol conflict on the server too', async () => {
    await expect(api.submit(toInput(await filledDraft({ bankId: 'nope' }), 'b'))).rejects.toMatchObject({ code: 'invalid' });
    const conflict = toInput(await filledDraft({ alcohol: true, halal: true, licenceNo: '1', documents: { food: [pdf()], licence: [pdf()], halal: [pdf()], tax: [], cipc: [], banking: [] } }), 'c');
    await expect(api.submit(conflict)).rejects.toMatchObject({ code: 'invalid' });
  });
  it('fails cleanly with the demo trigger', async () => {
    const e = await api.submit(toInput(await filledDraft({ restaurantName: 'demo-fail' }), 'f')).catch((x) => x);
    expect(e).toBeInstanceOf(FranchiseError);
    expect(e.code).toBe('failed');
  });
});

describe('reapplying (FR-601, FR-602)', () => {
  it('is seeded from the rejected record, without documents or declarations', async () => {
    const rejected = (await api.list()).find((f) => f.id === 'f4')!;
    const d = draftFromRejected((await api.loadWizardContext()).owners, rejected);
    expect(d.restaurantName).toBe(rejected.name);
    expect(d.bankId).toBe('standard-bank');
    expect(d.documents).toEqual({ food: [], licence: [], halal: [], tax: [], cipc: [], banking: [] });
    expect(d.accurate || d.terms).toBe(false);
  });
  it('supersedes the old record with a new reference and ignores it in the duplicate check', async () => {
    const rejected = (await api.list()).find((f) => f.id === 'f4')!;
    const d = draftFromRejected((await api.loadWizardContext()).owners, rejected);
    d.documents.food = [pdf()];
    const r = await api.submit(toInput(d, 'again', rejected.reference));
    const list = await api.list();
    expect(list.find((f) => f.id === 'f4')!.supersededBy).toBe(r.reference);
    expect(list.find((f) => f.id === r.franchiseId)!.status).toBe('pending');
    expect(r.reference).not.toBe(rejected.reference);
  });
});

describe('editing details (FR-598 to FR-600)', () => {
  it('changes only the selected franchise', async () => {
    const before = await api.list();
    const f2 = before.find((f) => f.id === 'f2')!;
    await api.updateDetails('f1', { ...before[0].details, restaurantName: 'Pizza Palace Midrand North' });
    const after = await api.list();
    expect(after.find((f) => f.id === 'f1')!.name).toBe('Pizza Palace Midrand North');
    expect(after.find((f) => f.id === 'f2')).toEqual(f2);
  });
  it('refuses franchises that are not Active', async () => {
    const f3 = (await api.list()).find((f) => f.id === 'f3')!;
    await expect(api.updateDetails('f3', f3.details)).rejects.toBeInstanceOf(FranchiseError);
  });
});

describe('saving hours (FR-583, FR-584)', () => {
  it('stores hours on an Active franchise that had none and moves the timestamp', async () => {
    const h = blankHours();
    h[0].open = true;
    const before = (await api.list()).find((f) => f.id === 'f2')!;
    expect(before.hours).toBeNull();
    const saved = await api.saveHours('f2', h, []);
    expect(saved.hours![0].open).toBe(true);
    expect(saved.updatedAt > before.updatedAt).toBe(true);
    expect(mockAuditLog().map((a) => a.action)).toContain('EDIT_HOURS');
  });
  it('never gives hours to Pending or Rejected franchises (FR-554)', async () => {
    await expect(api.saveHours('f3', blankHours(), [])).rejects.toBeInstanceOf(FranchiseError);
    const list = await api.list();
    expect(list.filter((f) => f.status !== 'active').every((f) => f.hours === null)).toBe(true);
  });
});

describe('franchise picture', () => {
  it('uses the menu picture rules', () => {
    expect(pictureProblem(new File(['x'], 'a.png'))).toBeNull();
    expect(pictureProblem(new File(['x'], 'a.gif'))).toMatch(/JPG, PNG or WebP/);
  });
  it('can be set and removed on an Active franchise only', async () => {
    URL.createObjectURL = () => 'blob:test';
    expect((await api.setImage('f1', new File(['x'], 'a.png'))).image).toBe('blob:test');
    expect((await api.setImage('f1', null)).image).toBeUndefined();
    await expect(api.setImage('f3', new File(['x'], 'a.png'))).rejects.toBeInstanceOf(FranchiseError);
  });
});

describe('documents', () => {
  it('lists seeded documents per franchise and nothing for an unknown id', async () => {
    const d = await api.listDocuments('f1');
    expect(d.map((x) => x.zone)).toEqual(['food', 'halal']);
    expect(await api.listDocuments('nope')).toEqual([]);
  });
});
