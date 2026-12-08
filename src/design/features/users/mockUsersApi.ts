import { newAccountDemo } from '../../lib/newAccount';
import { delay } from '../../lib/delay';
import { normaliseZaPhone } from '../../lib/phone';
import { todayISO } from '../promotions/dates';
import { UsersError, type MemberInput, type TeamMember } from './types';
import type { UsersApi } from './usersApi';

const seed = (): TeamMember[] => [
  { id: 'm1', firstName: 'Kagiso', surname: 'Mokoena', email: 'kagiso@pizzapalace.co.za', phone: '+27825550147', role: 'owner', storeId: null, status: 'active', addedAt: '2026-01-12' },
  { id: 'm2', firstName: 'Thabo', surname: 'Nkosi', email: 'thabo@pizzapalace.co.za', phone: '+27715550192', role: 'manager', storeId: 'midrand', status: 'active', addedAt: '2026-06-19' },
  { id: 'm3', firstName: 'Mike', surname: 'Tyson', email: 'mike@pizzapalace.co.za', phone: '+27835550111', role: 'manager', storeId: 'sandton', status: 'active', addedAt: '2026-06-19' },
  { id: 'm4', firstName: 'Kevin', surname: 'Hart', email: 'kevin.hart@example.com', phone: '+27845550122', role: 'owner', storeId: 'sandton', status: 'expired', addedAt: '2026-10-22' },
  { id: 'm5', firstName: 'Lauren', surname: 'Jones', email: 'lauren.jones@example.com', phone: '+27765550133', role: 'manager', storeId: 'rosebank', status: 'expired', addedAt: '2026-08-31' },
  { id: 'm6', firstName: 'Test Manager', surname: 'QA', email: 'testmanager@example.com', phone: null, role: 'manager', storeId: null, status: 'expired', addedAt: '2026-08-27' },
  { id: 'm7', firstName: 'Sipho', surname: 'Dlamini', email: 'sipho@pizzapalace.co.za', phone: '+27725550144', role: 'manager', storeId: 'rosebank', status: 'pending', addedAt: '2026-11-19' },
  { id: 'm8', firstName: 'Jim', surname: 'Carrey', email: 'jim.carrey@example.com', phone: '+27735550155', role: 'manager', storeId: null, status: 'inactive', addedAt: '2026-08-28' },
  { id: 'm10', firstName: 'Lerato', surname: 'Sales', email: 'lerato@pizzapalace.co.za', phone: '+27815550177', role: 'sales', storeId: 'midrand', status: 'active', addedAt: '2026-11-02' },
  { id: 'm9', firstName: 'Aisha', surname: 'Patel', email: 'aisha@pizzapalace.co.za', phone: '+27795550166', role: 'manager', storeId: 'midrand', status: 'inactive', addedAt: '2026-05-04' },
];

/** The new-account demo starts with only the person signed in, who is the owner. */
const justTheOwner = (): TeamMember[] => [{ id: 'me', firstName: 'Thandi', surname: 'Mokoena', email: 'demo@easyeats.example', phone: null, role: 'owner', storeId: null, status: 'active', addedAt: todayISO() }];
let members = seed();
let isNew = false;
const sync = () => {
  if (newAccountDemo() === isNew) return;
  isNew = !isNew;
  members = isNew ? justTheOwner() : seed();
};
let counter = 100;
/** Tests call this to start from the same people every time. */
export const resetMockUsers = () => {
  isNew = false;
  members = seed();
  counter = 100;
};

const clone = (m: TeamMember): TeamMember => ({ ...m });
const find = (id: string) => {
  const m = members.find((x) => x.id === id);
  if (!m) throw new UsersError('not_found');
  return m;
};
const activeOwners = () => members.filter((m) => m.role === 'owner' && m.status === 'active');
const wouldOrphan = (m: TeamMember) => m.role === 'owner' && m.status === 'active' && activeOwners().length === 1;
const needsStore = (role: MemberInput['role'], storeId: string | null) => role !== 'owner' && !storeId;
const sendLink = (m: TeamMember) => console.info(`[demo] Activation link for ${m.email}: https://portal.example/activate/${m.id}-${Date.now()}`);

export const mockUsersApi: UsersApi = {
  async list() {
    await delay();
    sync();
    return members.map(clone);
  },

  async create(input) {
    await delay();
    if (needsStore(input.role, input.storeId)) throw new UsersError('store_required');
    if (members.some((m) => m.email.toLowerCase() === input.email.trim().toLowerCase())) throw new UsersError('email_taken');
    const m: TeamMember = {
      id: `m${++counter}`,
      firstName: input.firstName.trim(),
      surname: input.surname.trim(),
      email: input.email.trim(),
      phone: normaliseZaPhone(input.phone),
      role: input.role,
      storeId: input.storeId,
      status: 'pending',
      addedAt: todayISO(),
    };
    members.push(m);
    sendLink(m);
    return clone(m);
  },

  async update(id, input) {
    await delay();
    const m = find(id);
    if (needsStore(input.role, input.storeId)) throw new UsersError('store_required');
    if (m.role === 'owner' && input.role !== 'owner' && wouldOrphan(m)) throw new UsersError('last_owner');
    Object.assign(m, { firstName: input.firstName.trim(), surname: input.surname.trim(), phone: normaliseZaPhone(input.phone), role: input.role, storeId: input.storeId });
    return clone(m);
  },

  async setActive(id, active) {
    await delay();
    const m = find(id);
    if (!active && wouldOrphan(m)) throw new UsersError('last_owner');
    m.status = active ? 'active' : 'inactive';
    return clone(m);
  },

  async remove(id) {
    await delay();
    const m = find(id);
    if (m.status !== 'inactive') throw new UsersError('not_inactive');
    members = members.filter((x) => x.id !== id);
  },

  async resendActivation(ids) {
    await delay();
    const sent = ids.map(find).filter((m) => m.status === 'pending' || m.status === 'expired');
    sent.forEach((m) => {
      m.status = 'pending';
      sendLink(m);
    });
    return sent.map(clone);
  },
};
