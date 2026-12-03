import api from '../../../lib/api';
import type { FranchiseApi } from '../../features/franchise/franchiseApi';
import { BANK_RULES, HALAL_DOCUMENT_TYPE } from '../../../components/franchise/redesign/franchiseData';
import { FranchiseError, type Bank, type DayHours, type DocZone, type ApplicationInput, type CoreFields, type FranchiseDetails, type Franchise, type FranchiseDocument, type OwnerProfile, type FranchiseStatus, type SpecialDay, type WeeklyHours } from '../../features/franchise/types';

/** Their franchise row, as /api/franchises returns it. */
interface ApiFranchise {
  id: number | string;
  name?: string;
  status?: string;
  operating_status?: string;
  operatingStatus?: string;
  full_address?: string;
  street?: string;
  suburb?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  postalCode?: string;
  mon_fri_open?: string | null;
  mon_fri_close?: string | null;
  saturday_open?: string | null;
  saturday_close?: string | null;
  sunday_open?: string | null;
  sunday_close?: string | null;
  submissionReference?: string;
  reference?: string;
  submittedAt?: string;
  lastUpdated?: string;
  updatedAt?: string;
  supersededReference?: string;
}

function statusOf(f: ApiFranchise): FranchiseStatus {
  const v = String(f.status ?? '').toUpperCase();
  if (v) return v === 'ACTIVE' ? 'active' : v === 'REJECTED' ? 'rejected' : 'pending';
  const raw = String(f.operating_status ?? f.operatingStatus ?? '').toLowerCase();
  return ['active', 'open', 'approved'].includes(raw) ? 'active' : ['rejected', 'declined'].includes(raw) ? 'rejected' : 'pending';
}

const day = (open?: string | null, close?: string | null): DayHours => ({ open: !!open && !!close, slots: open && close ? [{ from: open.slice(0, 5), to: close.slice(0, 5) }] : [] });

export function toFranchise(f: ApiFranchise): Franchise {
  const status = statusOf(f);
  const wd = day(f.mon_fri_open, f.mon_fri_close);
  const hours: WeeklyHours | null =
    status === 'active' && (wd.open || f.saturday_open || f.sunday_open) ? [wd, wd, wd, wd, wd, day(f.saturday_open, f.saturday_close), day(f.sunday_open, f.sunday_close)] : null;
  const address = f.full_address || [f.street, f.suburb, f.city, f.province, f.postal_code || f.postalCode].filter(Boolean).join(', ');
  const now = new Date().toISOString();
  const blank = { restaurantName: f.name ?? '', foodType: '', address, companyName: '', companyAddress: '', regNo: '', taxNo: '', bankId: '', accountNo: '', accountType: '', alcohol: false, halal: false, licenceNo: '', certifier: '', halalExpiry: '' };
  return {
    id: String(f.id),
    name: f.name || 'Unnamed franchise',
    address,
    status,
    hours,
    specials: [],
    reference: f.submissionReference ?? f.reference ?? '',
    submittedAt: f.submittedAt ?? now,
    updatedAt: f.lastUpdated ?? f.updatedAt ?? now,
    supersedes: f.supersededReference,
    details: blank,
  };
}

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

const list = (): Promise<Franchise[]> => api.get('/api/franchises').then((r) => (Array.isArray(r.data) ? (r.data as ApiFranchise[]).map(toFranchise) : []));

/** Their document types for the three kinds of proof we ask for. */
const DOC_TYPE: Record<DocZone, string> = { food: 'FOOD_COMPLIANCE', licence: 'ALCOHOL_LICENSE', halal: HALAL_DOCUMENT_TYPE };
const ZONE_OF = Object.fromEntries(Object.entries(DOC_TYPE).map(([zone, type]) => [type, zone])) as Record<string, DocZone>;

interface ApiOwner {
  id?: number | string;
  name?: string;
  firstName?: string;
  surname?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  phoneNumber?: string;
}
/** "+27825550147" to "82 555 0147" */
const nationalPhone = (v?: string) => {
  const d = String(v ?? '').replace(/\D/g, '').replace(/^27/, '').replace(/^0/, '');
  return d.length === 9 ? `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}` : d;
};
export function toOwner(o: ApiOwner, primary = false): OwnerProfile {
  return { id: String(o.id ?? o.email ?? ''), name: o.name ?? o.firstName ?? '', surname: o.surname ?? o.lastName ?? '', email: o.email ?? '', phone: nationalPhone(o.phone ?? o.phoneNumber), primary };
}

interface ApiDocument {
  id?: number | string;
  documentType?: string;
  originalFilename?: string;
  fileName?: string;
  sizeBytes?: number;
  fileSize?: number;
  size?: number;
  uploadedAt?: string;
  createdAt?: string;
  url?: string;
}
export function toDocument(d: ApiDocument): FranchiseDocument | null {
  const zone = ZONE_OF[String(d.documentType ?? '').toUpperCase()];
  if (!zone) return null;
  return { id: String(d.id ?? ''), zone, name: d.originalFilename ?? d.fileName ?? 'Document', size: Number(d.sizeBytes ?? d.fileSize ?? d.size ?? 0), uploadedAt: d.uploadedAt ?? d.createdAt ?? new Date().toISOString(), url: d.url };
}

/** What their submission endpoint takes (FranchiseSubmissionRequest), from what the wizard collected. */
export function toSubmission(input: ApplicationInput, bankName: string, branchCode: string) {
  const parts = input.addressParts;
  return {
    restaurantName: input.restaurantName,
    foodType: input.foodType,
    alcoholService: input.alcohol ? 'Alcohol' : 'Non-alcohol',
    address: { street: parts?.street ?? input.address, suburb: parts?.suburb ?? '', city: parts?.city ?? '', province: parts?.province ?? '', postalCode: parts?.postalCode ?? '', fullAddress: input.address, latitude: null, longitude: null },
    company: { companyName: input.companyName, companyFullAddress: input.companyAddress },
    registrationNumber: input.regNo,
    taxNumber: input.taxNo,
    alcoholLicense: input.alcohol ? input.licenceNo : '',
    banking: { bankName, bankAccountNumber: input.accountNo, bankAccountType: input.accountType, bankBranchCode: branchCode },
    numberOfOwners: input.keepOwnerIds.length + input.newOwners.length + 1,
    additionalOwners: input.newOwners.map((o) => ({ name: o.name.trim(), surname: o.surname.trim(), email: o.email.trim(), phoneNumber: o.phone ? `+27${o.phone.replace(/\D/g, '').replace(/^0/, '')}` : '' })),
    removedOwnerIds: [] as string[],
    accuracyDeclared: true,
    termsAccepted: true,
  };
}

/** One franchise, as GET /api/franchises/{id} returns it. */
interface ApiDetail {
  name?: string;
  food_type?: string;
  alcohol_service?: string;
  street?: string;
  suburb?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  full_address?: string;
  address?: string;
  companyDetails?: { companyName?: string; companyFullAddress?: string; registrationNumber?: string; businessLicense?: string; taxNumber?: string; alcoholLicense?: string };
  bankDetails?: { bankName?: string; bankAccountNumber?: string; bankAccountType?: string; bankBranchCode?: string };
}

export function toDetails(d: ApiDetail): FranchiseDetails {
  const c = d.companyDetails ?? {};
  const b = d.bankDetails ?? {};
  return {
    restaurantName: d.name ?? '',
    foodType: d.food_type ?? '',
    address: d.full_address ?? d.address ?? d.street ?? '',
    companyName: c.companyName ?? '',
    companyAddress: c.companyFullAddress ?? '',
    regNo: c.registrationNumber ?? c.businessLicense ?? '',
    taxNo: c.taxNumber ?? '',
    bankId: b.bankName ?? '',
    accountNo: b.bankAccountNumber ?? '',
    accountType: b.bankAccountType ?? '',
    alcohol: String(d.alcohol_service ?? '').toLowerCase() === 'alcohol',
    halal: false,
    licenceNo: c.alcoholLicense ?? '',
    certifier: '',
    halalExpiry: '',
  };
}

/** What PUT /api/franchises/{id} takes. Whatever the form does not edit is sent back as it was. */
export function toUpdate(id: string, current: ApiDetail, patch: CoreFields, branchCode: string) {
  const was = current.full_address ?? current.address ?? '';
  const moved = patch.address.trim() !== was.trim();
  const c = current.companyDetails ?? {};
  return {
    id,
    name: patch.restaurantName.trim(),
    food_type: patch.foodType,
    alcohol_service: current.alcohol_service,
    // A new address replaces the parts. An unchanged one keeps them.
    street: moved ? patch.address.trim() : current.street,
    suburb: moved ? '' : current.suburb,
    city: moved ? '' : current.city,
    province: moved ? '' : current.province,
    postal_code: moved ? '' : current.postal_code,
    full_address: patch.address.trim(),
    companyDetails: { companyName: patch.companyName.trim(), companyFullAddress: patch.companyAddress.trim(), registrationNumber: patch.regNo.trim(), taxNumber: patch.taxNo.trim(), alcoholLicense: c.alcoholLicense ?? '' },
    bankDetails: { bankName: patch.bankId, bankAccountNumber: patch.accountNo.trim(), bankAccountType: patch.accountType, bankBranchCode: branchCode },
  };
}

const errorMessage = (e: unknown) => (e as { response?: { data?: { message?: string } } }).response?.data?.message;
const statusOf2 = (e: unknown) => (e as { response?: { status?: number } }).response?.status;

export const live: Partial<FranchiseApi> = {
  list,
  // Their wizard keeps this list in the page. It is the same list, with the branch code each bank uses.
  async listBanks(): Promise<Bank[]> {
    return Object.entries(BANK_RULES as Record<string, { branch: string }>).map(([name, rule]) => ({ id: name, name, branchCode: rule.branch }));
  },

  async loadWizardContext() {
    const me = ((await api.get('/api/users/me')).data ?? {}) as ApiOwner & { companyName?: string; companyAddress?: string };
    const others = await api.get('/api/franchises/owners').then((r) => (Array.isArray(r.data) ? (r.data as ApiOwner[]) : [])).catch(() => []);
    return { owners: [toOwner(me, true), ...others.map((o) => toOwner(o))], company: { name: me.companyName ?? '', address: me.companyAddress ?? '' } };
  },

  async submit(input) {
    const bank = (Object.entries(BANK_RULES as Record<string, { branch: string }>).find(([name]) => name === input.bankId) ?? [])[1];
    if (!bank) throw new FranchiseError('invalid', 'Choose a supported bank.');
    // Reapplying sends the rejected franchise's id. We only hold its reference, so find it.
    const replaced = input.supersedes ? (await list()).find((f) => f.reference === input.supersedes) : undefined;
    const url = replaced ? `/api/franchises/${replaced.id}/reapply` : '/api/franchises/submit';
    let franchiseId = '';
    let reference = '';
    try {
      const res = await api.post(url, toSubmission(input, input.bankId, bank.branch));
      franchiseId = String(res.data?.franchiseId ?? res.data?.franchise?.id ?? '');
      reference = String(res.data?.reference ?? '');
    } catch (e) {
      const status = statusOf2(e);
      if (status === 409) throw new FranchiseError('duplicate', errorMessage(e));
      if (status === 503) throw new FranchiseError('unavailable', errorMessage(e));
      if (status === 400 || status === 422) throw new FranchiseError('invalid', errorMessage(e));
      throw new FranchiseError('failed', errorMessage(e));
    }
    // The application is saved at this point. A document that fails to upload is reported, not hidden.
    for (const zone of Object.keys(DOC_TYPE) as DocZone[]) {
      for (const file of input.documents[zone]) {
        const body = new FormData();
        body.append('file', file);
        body.append('documentType', DOC_TYPE[zone]);
        await api.post(`/api/franchises/${franchiseId}/documents`, body, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
    }
    return { franchiseId, reference };
  },

  async details(id) {
    const d = ((await api.get(`/api/franchises/${id}`)).data ?? {}) as ApiDetail;
    return toDetails(d);
  },

  async updateDetails(id, patch) {
    const current = ((await api.get(`/api/franchises/${id}`)).data ?? {}) as ApiDetail;
    const bank = (BANK_RULES as Record<string, { branch: string }>)[patch.bankId];
    if (!bank) throw new FranchiseError('invalid', 'Choose a supported bank.');
    try {
      await api.put(`/api/franchises/${id}`, toUpdate(id, current, patch, bank.branch));
    } catch (e) {
      throw new FranchiseError(statusOf2(e) === 409 ? 'duplicate' : statusOf2(e) === 400 || statusOf2(e) === 422 ? 'invalid' : 'failed', errorMessage(e));
    }
    const f = (await list()).find((x) => x.id === String(id));
    if (!f) throw new FranchiseError('failed');
    return { ...f, details: { ...toDetails(current), ...patch } };
  },

  async listDocuments(id) {
    const r = await api.get(`/api/franchises/${id}/documents`);
    return ((Array.isArray(r.data) ? r.data : []) as ApiDocument[]).map(toDocument).filter((d): d is FranchiseDocument => d !== null);
  },
  async saveHours(id, hours: WeeklyHours, specials: SpecialDay[]) {
    try {
      await api.put(`/api/franchises/${id}/operating-hours`, {
        days: hours.map((d, i) => ({ day: DAYS[i], open: d.open, shifts: d.open ? d.slots.map((s) => ({ open: s.from, close: s.to })) : [] })),
        special: specials.map((s) => ({ date: s.date, open: !s.closed, shifts: s.closed ? [] : [{ open: s.from, close: s.to }] })),
      });
    } catch (e) {
      const msg = (e as { response?: { data?: { message?: string } } }).response?.data?.message;
      throw new FranchiseError('invalid', msg);
    }
    const f = (await list()).find((x) => x.id === String(id));
    if (!f) throw new FranchiseError('failed');
    return { ...f, hours, specials };
  },
};
