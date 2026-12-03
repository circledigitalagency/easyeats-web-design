import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/delay', () => ({ delay: () => Promise.resolve() }));

import { mockCasesApi as api, resetMockCases } from './mockCasesApi';
import { CasesError, type Author } from './types';

const me: Author = { name: 'Thabo Nkosi', role: 'franchise', title: 'Store Manager' };

describe('cases', () => {
  beforeEach(resetMockCases);

  it('lists only the store asked for, newest activity first', async () => {
    const list = await api.list('midrand');
    expect(list.length).toBeGreaterThan(3);
    expect(list.every((c) => c.storeId === 'midrand')).toBe(true);
    const dates = list.map((c) => c.updatedAt);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it('creates an open case with the description as first message', async () => {
    const c = await api.create({ title: ' Test ', category: 'POS & Systems', storeId: 'midrand', description: 'It broke', files: [] }, me);
    expect(c.status).toBe('open');
    expect(c.title).toBe('Test');
    const d = await api.get(c.id);
    expect(d.messages).toHaveLength(1);
  });

  it('a reply to a waiting case puts it in progress', async () => {
    const d = await api.reply('c20', 'Here you go', [], me);
    expect(d.status).toBe('in_progress');
  });

  it('a reply to a resolved case reopens it', async () => {
    const d = await api.reply('c19', 'Still broken', [], me);
    expect(d.status).toBe('in_progress');
    expect(d.resolvedAt).toBeNull();
    expect(d.messages[d.messages.length - 1].text).toMatch(/Reopened/);
  });

  it('confirming closes a resolved case and only a resolved case', async () => {
    expect((await api.confirmResolved('c19', me)).status).toBe('closed');
    await expect(api.confirmResolved('c21', me)).rejects.toMatchObject({ code: 'not_resolved' });
  });

  it('refuses replies on closed cases and unknown ids', async () => {
    await expect(api.reply('c17', 'hi', [], me)).rejects.toBeInstanceOf(CasesError);
    await expect(api.get('nope')).rejects.toMatchObject({ code: 'not_found' });
  });
});
