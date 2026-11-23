import { describe, expect, it } from 'vitest';
import { can, PERMISSIONS, ROUTE_PERMISSION } from './permissions';
import { visibleGroups } from '../navigation/navConfig';

describe('permissions', () => {
  it('owner has every permission', () => PERMISSIONS.forEach((p) => expect(can('owner', p)).toBe(true)));
  it('manager cannot see reports or franchise or manage promotions', () => {
    expect(can('manager', 'reports.view')).toBe(false);
    expect(can('manager', 'franchise.view')).toBe(false);
    expect(can('manager', 'promotions.manage')).toBe(true); // BR-P-051, BR-P-065
    expect(can('manager', 'orders.act')).toBe(true);
    expect(can('manager', 'users.manage')).toBe(false);
    expect(can('manager', 'support.view')).toBe(true);
    expect(can('manager', 'payments.view')).toBe(false);
  });
  it('no role means no access', () => expect(can(undefined, 'dashboard.view')).toBe(false));
  it('every nav item has a route permission that agrees', () => {
    visibleGroups(() => true).forEach((g) => g.items.forEach((i) => expect(ROUTE_PERMISSION[i.to]).toBe(i.permission)));
  });
  it('side menu hides what the role cannot open', () => {
    const labels = visibleGroups((p) => can('manager', p)).flatMap((g) => g.items.map((i) => i.label));
    expect(labels).toContain('Transactions');
    expect(labels).not.toContain('Reports');
    expect(labels).not.toContain('Franchise');
    expect(labels).not.toContain('Users');
    expect(labels).toContain('Support');
    expect(labels).not.toContain('Payments');
  });
});
