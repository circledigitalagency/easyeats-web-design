import api from '../../../lib/api';
import type { AuditsApi } from '../../features/audits/auditsApi';
import { AuditError, type AuditEntry } from '../../features/audits/types';

interface ApiAudit {
  id?: number | string;
  eventType?: string;
  eventCategory?: string;
  message?: string;
  actorId?: string | null;
  actorType?: string | null;
  createdAt?: string;
}

export function toAudit(a: ApiAudit, i = 0): AuditEntry {
  return {
    id: String(a.id ?? i),
    eventType: a.eventType ?? '',
    eventCategory: a.eventCategory ?? '',
    message: a.message ?? '',
    actor: a.actorId ?? '',
    actorType: a.actorType ?? '',
    at: a.createdAt ?? '',
  };
}

const failure = (e: unknown) => new AuditError((e as { response?: { status?: number } }).response?.status === 403 ? 'forbidden' : 'failed');

export const live: Partial<AuditsApi> = {
  async list() {
    try {
      const r = await api.get('/api/reports/audit-logs');
      return (Array.isArray(r.data) ? (r.data as ApiAudit[]) : []).map(toAudit).sort((a, b) => b.at.localeCompare(a.at));
    } catch (e) {
      throw failure(e);
    }
  },
  async clear() {
    try {
      await api.delete('/api/reports/audit-logs');
    } catch (e) {
      throw failure(e);
    }
  },
};
