import { delay } from '../../lib/delay';
import type { EnquiriesApi } from './enquiriesApi';
import { EnquiryError, NEXT_STATUS, type Enquiry } from './types';

const seed = (): Enquiry[] => [
  { id: '1', trackingId: 'EE-ENQ-2026-0042', subject: 'Becoming a franchise partner', status: 'NEW', owner: '', ageSeconds: 1800, jiraSynced: true, jiraIssueKey: 'EES-1042', hasAttachment: false },
  { id: '2', trackingId: 'EE-ENQ-2026-0041', subject: 'Orders are not reaching the kitchen', status: 'IN_PROGRESS', owner: 'Thabo', ageSeconds: 14_400, jiraSynced: true, jiraIssueKey: 'EES-1041', hasAttachment: true },
  { id: '3', trackingId: 'EE-ENQ-2026-0040', subject: 'Invoice question', status: 'WAITING_ON_REQUESTER', owner: 'Lauren', ageSeconds: 93_600, jiraSynced: true, jiraIssueKey: 'EES-1040', hasAttachment: false },
  { id: '4', trackingId: 'EE-ENQ-2026-0039', subject: 'Cannot sign in', status: 'OPEN', owner: '', ageSeconds: 200_000, jiraSynced: false, jiraIssueKey: '', hasAttachment: false },
];

let db = seed();
export const resetMockEnquiries = () => (db = seed());
const find = (id: string) => {
  const e = db.find((x) => x.id === id);
  if (!e) throw new EnquiryError('failed');
  return e;
};

export const mockEnquiriesApi: EnquiriesApi = {
  async list() {
    await delay(300);
    return db.map((e) => ({ ...e }));
  },
  async assignOwner(id, owner) {
    await delay(200);
    find(id).owner = owner.trim();
  },
  async addNote(id, note) {
    await delay(200);
    find(id);
    if (!note.trim()) throw new EnquiryError('invalid');
  },
  async replayJira(id) {
    await delay(500);
    const e = find(id);
    e.jiraSynced = true;
    e.jiraIssueKey ||= `EES-${1000 + Number(id)}`;
    return { status: e.status, jiraSynced: true, jiraIssueKey: e.jiraIssueKey };
  },
  async transition(id, to, _reason, owner) {
    await delay(300);
    const e = find(id);
    if (!NEXT_STATUS[e.status].includes(to)) throw new EnquiryError('invalid', 'That change is not allowed from here.');
    e.status = to;
    if (owner?.trim()) e.owner = owner.trim();
  },
};
