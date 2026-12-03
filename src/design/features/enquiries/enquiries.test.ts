import { beforeEach, describe, expect, it } from 'vitest';
import { toEnquiry } from '../../integration/live/enquiries';
import { toAudit } from '../../integration/live/audits';
import { mockEnquiriesApi, resetMockEnquiries } from './mockEnquiriesApi';
import { mockAuditsApi, resetMockAudits } from '../audits/mockAuditsApi';
import { age } from './EnquiriesPage';

beforeEach(() => {
  resetMockEnquiries();
  resetMockAudits();
});

describe('enquiries', () => {
  it('maps the backend row', () => {
    const e = toEnquiry({ id: 7, trackingId: 'T1', subject: 'S', status: 'in_progress', jiraSynced: true, jiraIssueKey: 'K-1', ageSeconds: 90 });
    expect(e).toMatchObject({ id: '7', trackingId: 'T1', status: 'IN_PROGRESS', jiraSynced: true, owner: '' });
  });
  it('only allows the transitions the backend allows', async () => {
    await expect(mockEnquiriesApi.transition('1', 'CLOSED')).rejects.toMatchObject({ code: 'invalid' });
    await mockEnquiriesApi.transition('1', 'IN_PROGRESS', undefined, 'Sam');
    const e = (await mockEnquiriesApi.list()).find((x) => x.id === '1');
    expect(e).toMatchObject({ status: 'IN_PROGRESS', owner: 'Sam' });
  });
  it('replays to Jira', async () => {
    const r = await mockEnquiriesApi.replayJira('4');
    expect(r.jiraSynced).toBe(true);
    expect(r.jiraIssueKey).not.toBe('');
  });
  it('formats ages', () => {
    expect([age(30), age(600), age(7200), age(200_000)]).toEqual(['30s', '10m', '2h', '2d']);
  });
});

describe('audits', () => {
  it('maps the backend row', () => {
    expect(toAudit({ id: 1, eventType: 'X', actorId: null, createdAt: '2026-01-01T00:00:00Z' })).toMatchObject({ id: '1', actor: '', at: '2026-01-01T00:00:00Z' });
  });
  it('clears', async () => {
    expect((await mockAuditsApi.list()).length).toBeGreaterThan(10);
    await mockAuditsApi.clear();
    expect(await mockAuditsApi.list()).toEqual([]);
  });
});
