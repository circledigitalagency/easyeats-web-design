import type { IconName } from '../../components/Icon';
import type { Permission } from '../auth/permissions';

export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  permission: Permission;
  /** Key into the badge counts, when the item shows one. */
  badge?: { key: 'orders' | 'promotions' | 'reviews' | 'support'; tone: 'brand' | 'good' };
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** One place to add a page to the side menu. Items the user lacks permission for are hidden. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Main',
    items: [
      { to: '/', label: 'Dashboard', icon: 'dashboard', permission: 'dashboard.view' },
      { to: '/orders', label: 'Transactions', icon: 'orders', permission: 'orders.view', badge: { key: 'orders', tone: 'brand' } },
      { to: '/menu', label: 'Menu', icon: 'menu', permission: 'menu.view' },
    ],
  },
  {
    label: 'Marketing',
    items: [
      { to: '/promotions', label: 'Promotions', icon: 'promotions', permission: 'promotions.view', badge: { key: 'promotions', tone: 'good' } },
      { to: '/reviews', label: 'Reviews', icon: 'reviews', permission: 'reviews.view', badge: { key: 'reviews', tone: 'brand' } },
    ],
  },
  { label: 'Reports', items: [{ to: '/reports', label: 'Reports', icon: 'reports', permission: 'reports.view' }] },
  { label: 'Money', items: [{ to: '/payments', label: 'Payments', icon: 'payments', permission: 'payments.view' }] },
  {
    label: 'Admin',
    items: [
      { to: '/enquiries', label: 'Enquiries', icon: 'support', permission: 'admin.tools' },
      { to: '/audits', label: 'Audits', icon: 'reports', permission: 'admin.tools' },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/franchise', label: 'Franchise', icon: 'franchise', permission: 'franchise.view' },
      { to: '/users', label: 'Users', icon: 'users', permission: 'users.invite' },
      { to: '/cases', label: 'Support', icon: 'support', permission: 'support.view', badge: { key: 'support', tone: 'brand' } },
      { to: '/settings', label: 'Settings', icon: 'settings', permission: 'settings.view' },
    ],
  },
];

/** Groups with only the items this role may open. Empty groups are dropped. */
export function visibleGroups(can: (p: Permission) => boolean): NavGroup[] {
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => can(i.permission)) })).filter((g) => g.items.length > 0);
}

/** Where a signed-in person lands. The dashboard when they may open it, otherwise the first page their role has. */
export function homePath(can: (p: Permission) => boolean): string {
  if (can('dashboard.view')) return '/';
  return visibleGroups(can)[0]?.items[0]?.to ?? '/';
}
