import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import AuditsPage from '../features/audits/AuditsPage';
import EnquiriesPage from '../features/enquiries/EnquiriesPage';
import CasePage from '../features/cases/CasePage';
import CasesPage from '../features/cases/CasesPage';
import DashboardPage from '../features/dashboard/DashboardPage';
import EditPage from '../features/franchise/EditPage';
import FranchisePage from '../features/franchise/FranchisePage';
import HoursPage from '../features/franchise/HoursPage';
import MenuPage from '../features/menu/MenuPage';
import { homePath } from '../features/navigation/navConfig';
import OrdersPage from '../features/orders/OrdersPage';
import PaymentsPage from '../features/payments/PaymentsPage';
import PromotionFormPage from '../features/promotions/PromotionFormPage';
import PromotionsPage from '../features/promotions/PromotionsPage';
import ReportsPage from '../features/reports/ReportsPage';
import ReviewsPage from '../features/reviews/ReviewsPage';
import SettingsPage from '../features/settings/SettingsPage';
import UsersPage from '../features/users/UsersPage';
import { useAuth } from '../features/auth/AuthContext';
import { RequirePermission } from '../features/auth/guards';
import type { Permission } from '../features/auth/permissions';
import ApiNeeded from './ApiNeeded';
import './dashboardApi';
import { dash } from './routes';

/**
 * One element per route, for their MainContent to use. Each checks the person's permission and wraps the
 * screen in the "API needed" tag for the feature it runs on.
 */
const wrap = (permission: Permission, feature: string, page: ReactNode) => (
  <RequirePermission permission={permission}>
    <ApiNeeded feature={feature}>{page}</ApiNeeded>
  </RequirePermission>
);

/** The dashboard for roles that have one. Sales has none, so it goes straight to Transactions. */
export function DesignDashboard() {
  const { can } = useAuth();
  if (!can('dashboard.view')) return <Navigate to={dash(homePath(can))} replace />;
  return wrap('dashboard.view', 'dashboard', <DashboardPage />);
}
export const DesignOrders = () => wrap('orders.view', 'orders', <OrdersPage />);
export const DesignMenu = () => wrap('menu.view', 'menu', <MenuPage />);
export const DesignPromotions = () => wrap('promotions.view', 'promotions', <PromotionsPage />);
export const DesignPromotionForm = () => wrap('promotions.manage', 'promotions', <PromotionFormPage />);
export const DesignReviews = () => wrap('reviews.view', 'reviews', <ReviewsPage />);
export const DesignReports = () => wrap('reports.view', 'reports', <ReportsPage />);
export const DesignFranchise = ({ mode }: { mode?: 'new' | 'reapply' }) => wrap(mode ? 'franchise.manage' : 'franchise.view', 'franchise', <FranchisePage mode={mode} />);
export const DesignFranchiseEdit = () => wrap('franchise.manage', 'franchise', <EditPage />);
export const DesignFranchiseHours = () => wrap('franchise.manage', 'franchise', <HoursPage />);
export const DesignPayments = () => wrap('payments.view', 'payments', <PaymentsPage />);
export const DesignCases = () => wrap('support.view', 'cases', <CasesPage />);
export const DesignCase = () => wrap('support.view', 'cases', <CasePage />);
export const DesignUsers = () => wrap('users.invite', 'users', <UsersPage />);
export const DesignSettings = () => wrap('settings.view', 'settings', <SettingsPage />);
export const DesignEnquiries = () => wrap('admin.tools', 'enquiries', <EnquiriesPage />);
export const DesignAudits = () => wrap('admin.tools', 'audits', <AuditsPage />);
