import api from '../../../lib/api';
import type { FranchiseApi } from '../../features/franchise/franchiseApi';
import { FranchiseError, type DayHours, type Franchise, type FranchiseStatus, type SpecialDay, type WeeklyHours } from '../../features/franchise/types';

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

export const live: Partial<FranchiseApi> = {
  list,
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
