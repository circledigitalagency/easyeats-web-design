import api from '../../../lib/api';
import type { EnquiriesApi } from '../../features/enquiries/enquiriesApi';
import { EnquiryError, type Enquiry, type EnquiryStatus } from '../../features/enquiries/types';

interface ApiEnquiry {
  id?: number | string;
  trackingId?: string;
  enquiryReference?: string;
  subject?: string;
  status?: string;
  owner?: string | null;
  ageSeconds?: number | null;
  jiraSynced?: boolean;
  jiraIssueKey?: string | null;
  hasAttachment?: boolean;
}

export function toEnquiry(e: ApiEnquiry): Enquiry {
  return {
    id: String(e.id ?? ''),
    trackingId: e.trackingId ?? e.enquiryReference ?? '',
    subject: e.subject ?? '',
    status: (String(e.status ?? 'OPEN').toUpperCase() as EnquiryStatus),
    owner: e.owner ?? '',
    ageSeconds: Number(e.ageSeconds ?? 0),
    jiraSynced: !!e.jiraSynced,
    jiraIssueKey: e.jiraIssueKey ?? '',
    hasAttachment: !!e.hasAttachment,
  };
}

const failure = (e: unknown, fallback = 'failed' as const) => {
  const r = (e as { response?: { status?: number; data?: { message?: string } } }).response;
  return new EnquiryError(r?.status === 400 || r?.status === 409 || r?.status === 422 ? 'invalid' : fallback, r?.data?.message);
};

export const live: Partial<EnquiriesApi> = {
  async list() {
    const r = await api.get('/api/v1/enquiries/queue');
    return (Array.isArray(r.data) ? (r.data as ApiEnquiry[]) : []).map(toEnquiry);
  },
  async assignOwner(id, owner) {
    await api.post(`/api/v1/enquiries/${id}/owner`, { owner: owner.trim() }).catch((e) => Promise.reject(failure(e)));
  },
  async addNote(id, note) {
    await api.post(`/api/v1/enquiries/${id}/notes`, { note: note.trim() }).catch((e) => Promise.reject(failure(e)));
  },
  async replayJira(id) {
    const r = await api.post(`/api/v1/enquiries/${id}/replay-jira`).catch((e) => Promise.reject(failure(e)));
    const d = (r.data ?? {}) as ApiEnquiry;
    return { status: String(d.status ?? 'OPEN').toUpperCase() as EnquiryStatus, jiraSynced: !!d.jiraSynced, jiraIssueKey: d.jiraIssueKey ?? '' };
  },
  async transition(id, to, reason, owner) {
    await api.post(`/api/v1/enquiries/${id}/transition`, { targetStatus: to, owner: owner || undefined, reason: reason || undefined }).catch((e) => Promise.reject(failure(e)));
  },
};
