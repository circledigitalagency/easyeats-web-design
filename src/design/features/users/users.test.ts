import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../lib/delay', () => ({ delay: () => Promise.resolve() }));
import { mockUsersApi as api, resetMockUsers } from './mockUsersApi';
import { canManageMember, type MemberInput } from './types';

const manager: MemberInput = { firstName: 'Naledi', surname: 'Zulu', email: 'naledi@example.com', phone: '82 555 0100', role: 'manager', storeId: 'midrand' };
beforeEach(resetMockUsers);

describe('users', () => {
  it('lists everyone with a status', async () => {
    const all = await api.list();
    expect(all).toHaveLength(10);
    const by = (s: string) => all.filter((m) => m.status === s).length;
    expect([by('active'), by('pending'), by('expired'), by('inactive')]).toEqual([4, 1, 3, 2]);
  });

  it('a new person starts as awaiting activation with a clean phone number', async () => {
    const m = await api.create(manager);
    expect(m.status).toBe('pending');
    expect(m.phone).toBe('+27825550100');
    expect(await api.list()).toHaveLength(11);
  });

  it('deletes only people who are inactive', async () => {
    const all = await api.list();
    const off = all.find((m) => m.status === 'inactive')!;
    const on = all.find((m) => m.status === 'active')!;
    await expect(api.remove(on.id)).rejects.toMatchObject({ code: 'not_inactive' });
    await api.remove(off.id);
    expect((await api.list()).some((m) => m.id === off.id)).toBe(false);
  });

  it('refuses a duplicate email, and a manager with no store', async () => {
    await expect(api.create({ ...manager, email: 'THABO@pizzapalace.co.za' })).rejects.toMatchObject({ code: 'email_taken' });
    await expect(api.create({ ...manager, storeId: null })).rejects.toMatchObject({ code: 'store_required' });
  });

  it('an additional owner may cover every store', async () => {
    const m = await api.create({ ...manager, role: 'owner', storeId: null });
    expect(m.role).toBe('owner');
    expect(m.storeId).toBeNull();
  });

  it('editing changes the details but never the email', async () => {
    const m = await api.update('m2', { firstName: 'Thabo', surname: 'Mokoena', phone: '71 555 0192', role: 'manager', storeId: 'sandton' });
    expect(m.surname).toBe('Mokoena');
    expect(m.storeId).toBe('sandton');
    expect(m.email).toBe('thabo@pizzapalace.co.za');
  });

  it('deactivates and reactivates, but never leaves the franchise without an active owner', async () => {
    expect((await api.setActive('m3', false)).status).toBe('inactive');
    expect((await api.setActive('m3', true)).status).toBe('active');
    await expect(api.setActive('m1', false)).rejects.toMatchObject({ code: 'last_owner' });
    await expect(api.update('m1', { firstName: 'Kagiso', surname: 'Mokoena', phone: '82 555 0147', role: 'manager', storeId: 'midrand' })).rejects.toMatchObject({ code: 'last_owner' });
  });

  it('a new link turns an expired invite back into awaiting activation, and ignores people who are already in', async () => {
    const sent = await api.resendActivation(['m4', 'm5', 'm2']);
    expect(sent.map((m) => m.id)).toEqual(['m4', 'm5']);
    expect(sent.every((m) => m.status === 'pending')).toBe(true);
    expect((await api.list()).filter((m) => m.status === 'expired')).toHaveLength(1);
  });

  it('an unknown person is not found', async () => {
    await expect(api.setActive('nope', true)).rejects.toMatchObject({ code: 'not_found' });
  });
});

describe('who may manage whom', () => {
  const sales = { role: 'sales' as const, storeId: 'midrand' };
  it('an owner manages everyone', () => expect(canManageMember('owner', ['midrand'], { role: 'manager', storeId: 'sandton' })).toBe(true));
  it('a manager manages only sales people at their own store', () => {
    expect(canManageMember('manager', ['midrand'], sales)).toBe(true);
    expect(canManageMember('manager', ['midrand'], { ...sales, storeId: 'sandton' })).toBe(false);
    expect(canManageMember('manager', ['midrand'], { role: 'manager', storeId: 'midrand' })).toBe(false);
    expect(canManageMember('manager', ['midrand'], { role: 'owner', storeId: null })).toBe(false);
  });
  it('sales manages no one', () => expect(canManageMember('sales', ['midrand'], sales)).toBe(false));
  it('a sales person needs a store', async () => {
    await expect(api.create({ ...manager, role: 'sales', storeId: null })).rejects.toMatchObject({ code: 'store_required' });
    expect((await api.create({ ...manager, role: 'sales' })).role).toBe('sales');
  });
});
