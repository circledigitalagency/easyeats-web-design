import type { Role } from '../auth/types';

/**
 * active: signed in at least once and allowed in.
 * pending: invited, the activation link is still valid.
 * expired: invited, the link ran out before they used it. A new link must be sent.
 * inactive: switched off by an owner. Cannot sign in until reactivated.
 */
export type MemberStatus = 'active' | 'pending' | 'expired' | 'inactive';

export interface TeamMember {
  id: string;
  firstName: string;
  surname: string;
  email: string;
  /** E.164. */
  phone: string | null;
  role: Role;
  /** The one store a manager works at. Null for an owner means every store, null for a manager means not assigned yet. */
  storeId: string | null;
  status: MemberStatus;
  /** YYYY-MM-DD */
  addedAt: string;
}

export interface MemberInput {
  firstName: string;
  surname: string;
  /** Fixed once the person is created. It is their login. */
  email: string;
  phone: string;
  role: Role;
  storeId: string | null;
}

export type UsersErrorCode = 'email_taken' | 'not_found' | 'last_owner' | 'store_required' | 'not_inactive';
export class UsersError extends Error {
  constructor(public code: UsersErrorCode) {
    super(code);
  }
}

/** How long an activation link works. */
export const ACTIVATION_DAYS = 7;

export const STATUS_LABEL: Record<MemberStatus, string> = {
  active: 'Active',
  pending: 'Awaiting activation',
  expired: 'Link expired',
  inactive: 'Inactive',
};
export const ROLE_NAME: Record<Role, string> = { owner: 'Owner', manager: 'Store manager', sales: 'Sales', admin: 'Administrator' };

/**
 * Who may change whom. Owners manage everyone they own. A manager manages only sales people at their own store.
 * The server enforces the same rule. This only decides what the page offers.
 */
export function canManageMember(actorRole: Role | undefined, actorStoreIds: string[], member: Pick<TeamMember, 'role' | 'storeId'>): boolean {
  if (actorRole === 'owner') return true;
  if (actorRole === 'manager') return member.role === 'sales' && !!member.storeId && actorStoreIds.includes(member.storeId);
  return false;
}
