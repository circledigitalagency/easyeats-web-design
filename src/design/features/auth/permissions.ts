import type { Role } from './types';

/**
 * Permissions per role.
 *
 * ASSUMPTION: the requirements only state that Store Managers are limited to their assigned store
 * (FR-117, FR-121) and that Franchise Owners see everything they own. The rest of the manager column
 * below is a proposal. Confirm it with the Product Owner, then edit this one table.
 */
export const PERMISSIONS = [
  'dashboard.view',
  'orders.view',
  'orders.act',
  'menu.view',
  'menu.manage',
  'promotions.view',
  'promotions.manage',
  'reviews.view',
  'reviews.reply',
  'reports.view',
  'payments.view',
  'franchise.view',
  'franchise.manage',
  'users.manage',
  'users.invite',
  'support.view',
  'settings.view',
  'admin.tools',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const MANAGER: Permission[] = [
  'dashboard.view',
  'orders.view',
  'orders.act',
  'menu.view',
  'menu.manage', // sold-out switching is a daily kitchen job
  'promotions.view',
  'promotions.manage', // BR-P-051 and BR-P-065: managers create and manage promotions for their own store
  'reviews.view',
  'reviews.reply',
  'reports.view', // their Sidebar gives managers Reports
  'users.invite', // sales users only, for their own store. Enforced again on the server
  'support.view', // every signed-in person may ask for help
  'settings.view',
];

/** Sales works one store's Transactions (accept, decline, ready, complete), plus Support and their own Settings. Nothing else, and no exports. */
const SALES: Permission[] = ['orders.view', 'orders.act', 'support.view', 'settings.view'];

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  owner: new Set(PERMISSIONS.filter((p) => p !== 'admin.tools')),
  /** EasyEats staff. Everything an owner has except Payments (their Sidebar gives admins none), plus the admin tools (enquiries and audits). */
  admin: new Set(PERMISSIONS.filter((p) => p !== 'payments.view')),
  manager: new Set(MANAGER),
  sales: new Set(SALES),
};

export const ROLE_LABEL: Record<Role, string> = {
  owner: 'Franchise Owner',
  manager: 'Store Manager',
  sales: 'Sales',
  admin: 'Administrator',
};

export function can(role: Role | undefined, permission: Permission): boolean {
  return !!role && ROLE_PERMISSIONS[role].has(permission);
}

/** Route -> permission needed to open it. Used by the router guard and the side menu. */
export const ROUTE_PERMISSION: Record<string, Permission> = {
  '/': 'dashboard.view',
  '/orders': 'orders.view',
  '/menu': 'menu.view',
  '/promotions': 'promotions.view',
  '/reviews': 'reviews.view',
  '/reports': 'reports.view',
  '/payments': 'payments.view',
  '/franchise': 'franchise.view',
  '/users': 'users.invite',
  '/cases': 'support.view',
  '/settings': 'settings.view',
  '/enquiries': 'admin.tools',
  '/audits': 'admin.tools',
};
