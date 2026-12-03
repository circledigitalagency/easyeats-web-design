import api from '../../../lib/api';
import type { CasesApi } from '../../features/cases/casesApi';
import { CasesError, type Author, type CaseDetail, type CaseMessage, type CaseStatus, type Category, type SupportCase } from '../../features/cases/types';

/** Their case, as /api/v1/cases returns it. */
interface ApiAttachment {
  fileName?: string;
  name?: string;
  size?: number;
  fileSize?: number;
}
interface ApiMessage {
  id: number | string;
  authorType?: string;
  authorName?: string;
  authorRoleLabel?: string;
  message?: string;
  createdAt?: string;
  attachments?: ApiAttachment[];
}
interface ApiCase {
  id: number | string;
  caseReference?: string;
  reference?: string;
  subject?: string;
  category?: string;
  description?: string;
  franchiseId?: number | string;
  franchise?: { id?: number | string };
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  lastUpdatedAt?: string;
  resolvedAt?: string | null;
  messages?: ApiMessage[];
}

const CATEGORY_FROM: Record<string, Category> = {
  POS_AND_SYSTEMS: 'POS & Systems',
  HARDWARE: 'POS & Systems',
  EQUIPMENT: 'POS & Systems',
  BILLING: 'Payments & Payouts',
  OPERATIONS: 'Orders & Menu',
  ACCOUNTS: 'Account & Users',
  OTHER: 'Something else',
};
const CATEGORY_TO: Record<Category, string> = {
  'POS & Systems': 'POS_AND_SYSTEMS',
  'Payments & Payouts': 'BILLING',
  'Orders & Menu': 'OPERATIONS',
  'Account & Users': 'ACCOUNTS',
  'Something else': 'OTHER',
};

function statusOf(s?: string): CaseStatus {
  const v = String(s ?? '').toUpperCase();
  if (v === 'IN_PROGRESS') return 'in_progress';
  if (v.startsWith('WAITING')) return 'waiting';
  if (v.startsWith('RESOLVED')) return 'resolved';
  if (v === 'CLOSED') return 'closed';
  return 'open';
}

const isSupport = (t?: string) => ['ADMIN', 'SUPPORT'].includes(String(t ?? '').toUpperCase());

function toMessage(m: ApiMessage): CaseMessage {
  const system = String(m.authorType ?? '').toUpperCase() === 'SYSTEM';
  const author: Author | undefined = system
    ? undefined
    : { name: m.authorName ?? '', role: isSupport(m.authorType) ? 'support' : 'franchise', title: m.authorRoleLabel ?? (isSupport(m.authorType) ? 'Support Specialist' : 'Franchise') };
  return {
    id: String(m.id),
    kind: system ? 'event' : 'message',
    author,
    text: m.message ?? '',
    at: m.createdAt ?? new Date().toISOString(),
    files: m.attachments?.length ? m.attachments.map((a) => ({ name: a.fileName ?? a.name ?? 'Attachment', size: Number(a.size ?? a.fileSize ?? 0) })) : undefined,
  };
}

export function toCase(c: ApiCase): SupportCase {
  const msgs = (c.messages ?? []).filter((m) => String(m.authorType).toUpperCase() !== 'SYSTEM');
  const last = msgs[msgs.length - 1];
  const created = c.createdAt ?? new Date().toISOString();
  return {
    id: String(c.id),
    ref: c.caseReference ?? c.reference ?? String(c.id),
    title: c.subject ?? '',
    category: CATEGORY_FROM[String(c.category ?? '').toUpperCase()] ?? 'Something else',
    storeId: String(c.franchiseId ?? c.franchise?.id ?? ''),
    status: statusOf(c.status),
    createdAt: created,
    updatedAt: c.updatedAt ?? c.lastUpdatedAt ?? created,
    resolvedAt: c.resolvedAt ?? null,
    preview: { by: last?.authorName ?? '', text: last?.message ?? c.description ?? '' },
  };
}

export function toDetail(c: ApiCase): CaseDetail {
  const messages = (c.messages ?? []).map(toMessage);
  if (!messages.length && c.description) messages.push({ id: 'first', kind: 'message', text: c.description, at: c.createdAt ?? new Date().toISOString() });
  return { ...toCase(c), messages };
}

const fail = (e: unknown): never => {
  if (e instanceof CasesError) throw e;
  const status = (e as { response?: { status?: number } }).response?.status;
  throw new CasesError(status === 404 ? 'not_found' : status === 409 ? 'closed' : 'not_resolved');
};

async function upload(caseId: string | number, files: File[], messageId?: string | number) {
  if (!files.length) return;
  const f = new FormData();
  files.forEach((file) => f.append('files', file));
  if (messageId !== undefined) f.append('messageId', String(messageId));
  await api.post(`/api/v1/cases/${caseId}/attachments`, f, { headers: { 'Content-Type': 'multipart/form-data' } });
}

const get = (id: string): Promise<CaseDetail> => api.get(`/api/v1/cases/${id}`).then((r) => toDetail(r.data as ApiCase));

export const live: Partial<CasesApi> = {
  list: (storeId) => api.get('/api/v1/cases').then((r) => (Array.isArray(r.data) ? (r.data as ApiCase[]).map(toCase).filter((c) => !c.storeId || c.storeId === String(storeId)) : [])),
  get: (id) => get(id).catch(fail),
  async create(input) {
    try {
      const res = await api.post('/api/v1/cases', {
        subject: input.title.trim(),
        category: CATEGORY_TO[input.category],
        description: input.description.trim(),
        franchiseId: Number(input.storeId),
        idempotencyKey: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36),
      });
      const created = res.data as ApiCase;
      await upload(created.id, input.files);
      return toCase({ ...created, subject: created.subject ?? input.title, franchiseId: created.franchiseId ?? input.storeId });
    } catch (e) {
      return fail(e);
    }
  },
  async reply(id, text, files) {
    try {
      const res = await api.post(`/api/v1/cases/${id}/messages`, { message: text.trim() });
      await upload(id, files, res.data?.id);
      return await get(id);
    } catch (e) {
      return fail(e);
    }
  },
  async confirmResolved(id) {
    try {
      await api.post(`/api/v1/cases/${id}/confirm-done`);
      return await get(id);
    } catch (e) {
      return fail(e);
    }
  },
};
