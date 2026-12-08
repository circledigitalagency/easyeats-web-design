import { newAccountDemo } from '../../lib/newAccount';
import { delay } from '../../lib/delay';
import { blankHours, cloneHours } from './format';
import type { FranchiseApi } from './franchiseApi';
import { hasHalalAlcoholConflict, hoursProblems } from './validate';
import { FranchiseError, type ApplicationInput, type ApplicationZone, type Bank, type DocZone, type Franchise, type FranchiseDocument, type FranchiseDetails, type SubmitReceipt, type WeeklyHours } from './types';

/** Stand-in for the approved, versioned bank mapping (FR-567). Sorted by name. */
export const BANKS: Bank[] = [
  { id: 'absa', name: 'ABSA', branchCode: '632005' },
  { id: 'african-bank', name: 'African Bank', branchCode: '430000' },
  { id: 'capitec', name: 'Capitec Bank', branchCode: '470010' },
  { id: 'discovery', name: 'Discovery Bank', branchCode: '679000' },
  { id: 'fnb', name: 'FNB', branchCode: '250655' },
  { id: 'investec', name: 'Investec', branchCode: '580105' },
  { id: 'nedbank', name: 'Nedbank', branchCode: '198765' },
  { id: 'standard-bank', name: 'Standard Bank', branchCode: '051001' },
  { id: 'tymebank', name: 'TymeBank', branchCode: '678910' },
];

/** What FR-592 asks the server to record. Kept here so tests can check it. */
export interface AuditEntry {
  at: string;
  action: 'CREATE_APPLICATION' | 'UPLOAD_DOCUMENT' | 'SUBMIT_APPLICATION' | 'JIRA_TICKET_RAISED' | 'EMAIL_SENT' | 'STATUS_CHANGED' | 'EDIT_HOURS' | 'SET_SPECIAL_HOURS' | 'EDIT_DETAILS' | 'REMOVE_OWNER_LINK';
  franchiseId?: string;
  detail?: string;
}

const week = (from: string, to: string): WeeklyHours => blankHours().map((d) => ({ open: true, slots: [{ ...d.slots[0], from, to }] }));

const details = (o: Partial<FranchiseDetails> & Pick<FranchiseDetails, 'restaurantName' | 'address'>): FranchiseDetails => ({
  foodType: 'Italian',
  companyName: 'Pizza Palace (Pty) Ltd',
  companyAddress: '1 Main Street, Midrand',
  regNo: '2019/123456/07',
  taxNo: '9012345678',
  bankId: 'standard-bank',
  accountNo: '1234567890',
  accountType: 'Business Current / Cheque',
  alcohol: false,
  halal: false,
  licenceNo: '',
  ...o,
});

function seed(): Franchise[] {
  const f = (id: string, name: string, address: string, status: Franchise['status'], reference: string, submittedAt: string, updatedAt: string, extra: Partial<Franchise> = {}): Franchise => ({
    id,
    name,
    address,
    status,
    hours: null,
    specials: [],
    reference,
    submittedAt,
    updatedAt,
    details: details({ restaurantName: name, address }),
    ...extra,
  });
  return [
    f('f1', 'Pizza Palace Midrand', '14 Old Pretoria Road, Midrand', 'active', 'EE-FRN-2026-0012', '2026-03-02T09:00:00+02:00', '2026-10-28T14:12:00+02:00', {
      hours: newAccountDemo() ? null : week('10:00', '22:00'),
      details: details({ restaurantName: 'Pizza Palace Midrand', address: '14 Old Pretoria Road, Midrand', halal: true }),
      specials: newAccountDemo() ? [] : [
        { id: 's1', date: '2026-12-25', closed: true, from: '10:00', to: '22:00' },
        { id: 's2', date: '2026-12-31', closed: false, from: '10:00', to: '18:00' },
      ],
    }),
    f('f2', 'Pizza Palace Sandton', 'Sandton City, Rivonia Rd, Sandton', 'active', 'EE-FRN-2026-0023', '2026-05-11T10:30:00+02:00', '2026-10-30T09:40:00+02:00', { details: details({ restaurantName: 'Pizza Palace Sandton', address: 'Sandton City, Rivonia Rd, Sandton', alcohol: true, licenceNo: 'GP/L/2024/0457' }) }),
    f('f3', 'Pizza Palace Rosebank', '42 Oxford Road, Rosebank', 'pending', 'EE-FRN-2026-0049', '2026-11-02T16:05:00+02:00', '2026-11-02T16:05:00+02:00'),
    f('f4', 'Pizza Palace Pretoria East', '8 Atterbury Road, Menlo Park', 'rejected', 'EE-FRN-2026-0044', '2026-10-21T11:30:00+02:00', '2026-10-21T11:30:00+02:00', { supersedes: 'EE-FRN-2026-0031' }),
    f('f5', 'Pizza Palace Pretoria East', '8 Atterbury Road, Menlo Park', 'rejected', 'EE-FRN-2026-0031', '2026-10-03T10:02:00+02:00', '2026-10-03T10:02:00+02:00', { supersededBy: 'EE-FRN-2026-0044' }),
  ];
}

/** A tiny valid PDF so "View" has something real to open in the demo. */
function demoPdf(title: string): string | undefined {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return undefined;
  const text = title.replace(/[()\\]/g, '');
  const body = `BT /F1 20 Tf 60 740 Td (${text}) Tj ET BT /F1 11 Tf 60 710 Td (Demo document. The real file comes from the server.) Tj ET`;
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', `<< /Length ${body.length} >>\nstream\n${body}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let out = '%PDF-1.4\n';
  const at: number[] = [];
  objs.forEach((o, i) => ((at[i] = out.length), (out += `${i + 1} 0 obj\n${o}\nendobj\n`)));
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return URL.createObjectURL(new Blob([out], { type: 'application/pdf' }));
}

const seedDocs = (): Map<string, FranchiseDocument[]> => {
  const d = (id: string, zone: DocZone, name: string, size: number, uploadedAt: string): FranchiseDocument => ({ id, zone, name, size, uploadedAt, url: demoPdf(name) });
  return new Map([
    ['f1', [d('d1', 'food', 'midrand-food-certificate.pdf', 842_000, '2026-03-02T08:58:00+02:00'), d('d2', 'halal', 'sanha-halal-certificate.pdf', 1_310_000, '2026-03-02T08:59:00+02:00')]],
    ['f2', [d('d3', 'food', 'sandton-coa.pdf', 655_000, '2026-05-11T10:26:00+02:00'), d('d4', 'licence', 'gauteng-liquor-licence.pdf', 1_920_000, '2026-05-11T10:28:00+02:00')]],
    ['f3', [d('d5', 'food', 'rosebank-food-certificate.pdf', 910_000, '2026-11-02T16:01:00+02:00')]],
    ['f4', [d('d6', 'food', 'pretoria-east-coa-2026.pdf', 770_000, '2026-10-21T11:26:00+02:00')]],
    ['f5', [d('d7', 'food', 'pretoria-east-coa.pdf', 770_000, '2026-10-03T09:58:00+02:00')]],
  ]);
};

let db: Franchise[] = seed();
let docs = seedDocs();
let audit: AuditEntry[] = [];
const receipts = new Map<string, SubmitReceipt>();
let counter = 100;

/** Test helper. */
export function resetMockFranchises() {
  db = seed();
  docs = seedDocs();
  audit = [];
  receipts.clear();
  counter = 100;
}
export const mockAuditLog = () => audit.slice();

const log = (action: AuditEntry['action'], franchiseId?: string, detail?: string) => audit.push({ at: new Date().toISOString(), action, franchiseId, detail });
const copy = (f: Franchise): Franchise => ({ ...f, hours: f.hours && cloneHours(f.hours), specials: f.specials.map((s) => ({ ...s })), details: { ...f.details } });
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

function nextReference(): string {
  const year = new Date().getFullYear();
  const top = Math.max(0, ...db.map((f) => Number(f.reference.slice(-4))));
  return `EE-FRN-${year}-${String(top + 1).padStart(4, '0')}`;
}

function checkBank(bankId: string) {
  // The server derives the code from the id, so there is nothing to tamper with from the portal.
  if (!BANKS.some((b) => b.id === bankId)) throw new FranchiseError('invalid', 'Unknown bank');
}

export const mockFranchiseApi: FranchiseApi = {
  async list() {
    await delay();
    // A newly approved owner has the one franchise they applied for.
    return (newAccountDemo() ? db.filter((f) => f.status === 'active').slice(0, 1) : db).map(copy);
  },

  async listBanks() {
    await delay(150);
    return BANKS.map((b) => ({ ...b }));
  },

  async loadWizardContext() {
    await delay(150);
    return {
      owners: [
        { id: 'o1', name: 'Kagiso', surname: 'Mokoena', email: 'kagiso@pizzapalace.co.za', phone: '82 555 0147', primary: true },
        { id: 'o2', name: 'Lerato', surname: 'Dlamini', email: 'lerato@pizzapalace.co.za', phone: '71 555 0192', primary: false },
      ],
      company: { name: 'Pizza Palace (Pty) Ltd', address: '1 Main Street, Midrand' },
    };
  },

  async submit(input: ApplicationInput) {
    await delay(900);
    const again = receipts.get(input.idempotencyKey);
    if (again) return again;

    // Demo trigger so the failure path can be seen: put "demo-fail" in the restaurant name.
    if (input.restaurantName.toLowerCase().includes('demo-fail')) throw new FranchiseError('failed');
    if (input.restaurantName.toLowerCase().includes('demo-banks-down')) throw new FranchiseError('unavailable');

    checkBank(input.bankId);
    if (hasHalalAlcoholConflict(input.alcohol, input.halal)) throw new FranchiseError('invalid', 'VAL-FRN-020');
    if (input.alcohol && (!input.licenceNo.trim() || !input.documents.licence.length)) throw new FranchiseError('invalid', 'VAL-FRN-019');
    if (input.halal && !input.documents.halal.length) throw new FranchiseError('invalid', 'VAL-FRN-018');
    if (!input.documents.food.length) throw new FranchiseError('invalid', 'Missing food compliance certificate');

    // FR-573 / FR-602: same name + address on this profile, ignoring the application being replaced.
    const dup = db.some((f) => f.reference !== input.supersedes && norm(f.name) === norm(input.restaurantName) && norm(f.address) === norm(input.address) && !f.supersededBy);
    if (dup) throw new FranchiseError('duplicate');

    const reference = nextReference();
    const id = `f${++counter}`;
    const now = new Date().toISOString();
    const { keepOwnerIds: _k, newOwners: _n, documents: _d, acceptance: _a, supersedes, idempotencyKey: _i, ...rest } = input;
    const row: Franchise = { id, name: input.restaurantName.trim(), address: input.address.trim(), status: 'pending', hours: null, specials: [], reference, submittedAt: now, updatedAt: now, supersedes, details: rest };
    db.unshift(row);
    if (supersedes) {
      const old = db.find((f) => f.reference === supersedes);
      if (old) old.supersededBy = reference;
    }

    const stored: FranchiseDocument[] = [];
    (Object.keys(input.documents) as ApplicationZone[]).forEach((zone) =>
      input.documents[zone].forEach((file, i) => stored.push({ id: `${id}-${zone}-${i}`, zone, name: file.name, size: file.size, uploadedAt: now, url: typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : undefined })),
    );
    docs.set(id, stored);

    log('CREATE_APPLICATION', id);
    (Object.keys(input.documents) as (keyof typeof input.documents)[]).forEach((z) => input.documents[z].forEach((f) => log('UPLOAD_DOCUMENT', id, `${z}: ${f.name}`)));
    log('SUBMIT_APPLICATION', id, `terms ${input.acceptance.termsVersion}`);
    log('JIRA_TICKET_RAISED', id);
    log('EMAIL_SENT', id, 'submission confirmation');
    log('STATUS_CHANGED', id, 'pending');

    const receipt = { franchiseId: id, reference };
    receipts.set(input.idempotencyKey, receipt);
    return receipt;
  },

  async details(id) {
    await delay(150);
    const f = db.find((x) => x.id === id);
    if (!f) throw new FranchiseError('failed');
    return { ...f.details };
  },
  async updateDetails(id, patch) {
    await delay(500);
    if (patch.restaurantName.toLowerCase().includes('demo-fail')) throw new FranchiseError('failed');
    const f = db.find((x) => x.id === id);
    if (!f || f.status !== 'active') throw new FranchiseError('invalid', 'Only Active franchises can be edited');
    checkBank(patch.bankId);
    f.details = { ...f.details, ...patch };
    f.name = patch.restaurantName.trim();
    f.address = patch.address.trim();
    f.updatedAt = new Date().toISOString();
    log('EDIT_DETAILS', id);
    return copy(f);
  },

  async setImage(id, file) {
    await delay(500);
    const f = db.find((x) => x.id === id);
    if (!f || f.status !== 'active') throw new FranchiseError('invalid', 'Pictures can only be added once a franchise is approved');
    f.image = file ? URL.createObjectURL(file) : undefined; // lasts for this browser session only
    f.updatedAt = new Date().toISOString();
    log('EDIT_DETAILS', id, file ? 'picture set' : 'picture removed');
    return copy(f);
  },

  async listDocuments(id) {
    await delay(200);
    return (docs.get(id) ?? []).map((x) => ({ ...x }));
  },

  async saveHours(id, hours, specials) {
    await delay(500);
    const f = db.find((x) => x.id === id);
    if (!f || f.status !== 'active') throw new FranchiseError('invalid', 'Hours can only be set on Active franchises');
    if (Object.keys(hoursProblems(hours)).length) throw new FranchiseError('invalid', 'Closing time must be after opening time');
    f.hours = cloneHours(hours);
    f.specials = specials.map((s) => ({ ...s }));
    f.updatedAt = new Date().toISOString();
    log('EDIT_HOURS', id);
    if (specials.length) log('SET_SPECIAL_HOURS', id, String(specials.length));
    return copy(f);
  },
};

export type { SubmitReceipt };
