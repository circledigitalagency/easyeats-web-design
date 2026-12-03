import api from '../../../lib/api';
import type { Role } from '../../features/auth/types';
import type { UsersApi } from '../../features/users/usersApi';
import { UsersError, type MemberInput, type MemberStatus, type TeamMember } from '../../features/users/types';

/** Their user, as /api/users returns it. */
interface ApiUser {
  id: number | string;
  name?: string;
  surname?: string;
  email?: string;
  username?: string;
  phoneNumber?: string;
  role?: string;
  status?: string | boolean;
  active?: boolean;
  activationState?: string;
  onboardingStatus?: string;
  franchiseId?: number | string | null;
  franchise?: { id?: number | string } | null;
  storeId?: number | string | null;
  createdAt?: string;
}

const FROM_API: Record<string, Role> = { STOREOWNER: 'owner', STOREMANAGER: 'manager', STORESALES: 'sales', ADMINISTRATOR: 'admin' };
const TO_API: Record<Role, string> = { owner: 'STOREOWNER', manager: 'STOREMANAGER', sales: 'STORESALES', admin: 'ADMINISTRATOR' };

/** The same order of checks as their Users page. */
function statusOf(u: ApiUser): MemberStatus {
  if (String(u.status ?? '').toUpperCase() === 'INACTIVE') return 'inactive';
  const activation = String(u.activationState ?? '').toUpperCase();
  if (activation === 'ACTIVATION_EXPIRED') return 'expired';
  if (activation === 'VERIFICATION_IN_PROGRESS') return 'pending';
  if (String(u.role ?? '').toUpperCase() === 'STOREOWNER' && String(u.onboardingStatus ?? '').toUpperCase() === 'EXPIRED') return 'expired';
  const v = u.status ?? u.active;
  if (v === false) return 'inactive';
  return String(v ?? '').toUpperCase() === 'PENDING' ? 'pending' : 'active';
}

export function toMember(u: ApiUser): TeamMember {
  const store = u.franchiseId ?? u.franchise?.id ?? u.storeId ?? null;
  return {
    id: String(u.id),
    firstName: u.name ?? '',
    surname: u.surname ?? '',
    email: u.email ?? u.username ?? '',
    phone: u.phoneNumber || null,
    role: FROM_API[String(u.role ?? '').toUpperCase()] ?? 'manager',
    storeId: store === null || store === undefined ? null : String(store),
    status: statusOf(u),
    addedAt: (u.createdAt ?? new Date().toISOString()).slice(0, 10),
  };
}

const list = (): Promise<TeamMember[]> => api.get('/api/users').then((r) => (Array.isArray(r.data) ? (r.data as ApiUser[]).map(toMember) : []));

/** Their backend wants a first password in the request, and the person must change it on first sign-in. It is never shown. */
const temporaryPassword = () => {
  const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
  const chars = [pick('ABCDEFGHJKLMNPQRSTUVWXYZ'), pick('abcdefghijkmnpqrstuvwxyz'), pick('23456789'), pick('!@#$%'), ...Array.from({ length: 10 }, () => pick('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'))];
  return chars.sort(() => Math.random() - 0.5).join('');
};

const profile = (i: Omit<MemberInput, 'email'> & { email?: string }) => ({
  name: i.firstName.trim(),
  surname: i.surname.trim(),
  username: i.email?.trim(),
  email: i.email?.trim(),
  phoneNumber: i.phone === '+27' ? '' : i.phone,
  role: TO_API[i.role],
  franchiseId: (i.role === 'manager' || i.role === 'sales' || i.role === 'owner') && i.storeId ? Number(i.storeId) : null,
});

const fail = (e: unknown): never => {
  if (e instanceof UsersError) throw e;
  const status = (e as { response?: { status?: number } }).response?.status;
  throw new UsersError(status === 404 ? 'not_found' : 'email_taken');
};

async function assignManager(storeId: string | null, id: string, role: Role) {
  if (role === 'manager' && storeId) await api.post(`/api/franchises/${storeId}/assign-manager`, { managerId: Number(id) });
}

export const live: Partial<UsersApi> = {
  list,
  async create(input) {
    try {
      const res = await api.post('/api/users', { ...profile(input), password: temporaryPassword(), active: true, status: 'ACTIVE', firstLogin: true, firstLoginRequired: true });
      const created = toMember({ ...(res.data ?? {}), role: TO_API[input.role], franchiseId: input.storeId, name: input.firstName, surname: input.surname, email: input.email, phoneNumber: input.phone });
      await assignManager(input.storeId, created.id, input.role);
      return created;
    } catch (e) {
      return fail(e);
    }
  },
  async update(id, input) {
    try {
      const res = await api.put(`/api/users/${id}`, profile({ ...input, email: undefined }));
      await assignManager(input.storeId, id, input.role);
      return toMember({ ...(res.data ?? {}), id, role: TO_API[input.role], franchiseId: input.storeId, name: input.firstName, surname: input.surname });
    } catch (e) {
      return fail(e);
    }
  },
  async setActive(id, active) {
    try {
      const user = (await api.get('/api/users')).data?.find?.((u: ApiUser) => String(u.id) === String(id)) as ApiUser | undefined;
      if (!user) throw new UsersError('not_found');
      // Owners only get the lifecycle flag, like on their page. Others carry their details with it.
      const body =
        String(user.role).toUpperCase() === 'STOREOWNER'
          ? { active }
          : { name: user.name, surname: user.surname ?? '', username: user.username || user.email, email: user.email, phoneNumber: user.phoneNumber ?? '', role: user.role, active, status: active ? 'ACTIVE' : 'INACTIVE', franchiseId: user.franchiseId ?? user.franchise?.id ?? user.storeId ?? null };
      await api.put(`/api/users/${id}`, body);
      return toMember({ ...user, active, status: active ? (String(user.role).toUpperCase() === 'STOREOWNER' ? 'PENDING' : 'ACTIVE') : 'INACTIVE' });
    } catch (e) {
      const msg = String((e as { response?: { data?: { message?: string } } }).response?.data?.message ?? '').toLowerCase();
      if (msg.includes('last') && msg.includes('owner')) throw new UsersError('last_owner');
      return fail(e);
    }
  },
  async resendActivation(ids) {
    await Promise.all(ids.map((id) => api.post(`/api/users/${id}/resend-activation`)));
    const all = await list();
    return all.filter((m) => ids.includes(m.id));
  },
};
