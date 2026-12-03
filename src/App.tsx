import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import ComingSoon from './components/ComingSoon';
import { StoreProvider } from './components/StoreContext';
import { useAuth } from './features/auth/AuthContext';
import { PublicOnly, RequireAuth, RequirePermission } from './features/auth/guards';
import ForgotPasswordPage from './features/auth/pages/ForgotPasswordPage';
import LoginPage from './features/auth/pages/LoginPage';
import RecoverAccountPage from './features/auth/pages/RecoverAccountPage';
import ResetPasswordPage from './features/auth/pages/ResetPasswordPage';
import type { Permission } from './features/auth/permissions';
import { homePath } from './features/navigation/navConfig';
import CasePage from './features/cases/CasePage';
import CasesPage from './features/cases/CasesPage';
import PaymentsPage from './features/payments/PaymentsPage';
import DashboardPage from './features/dashboard/DashboardPage';
import EditPage from './features/franchise/EditPage';
import FranchisePage from './features/franchise/FranchisePage';
import HoursPage from './features/franchise/HoursPage';
import PromotionFormPage from './features/promotions/PromotionFormPage';
import PromotionsPage from './features/promotions/PromotionsPage';
import ReportsPage from './features/reports/ReportsPage';
import SettingsPage from './features/settings/SettingsPage';
import ReviewsPage from './features/reviews/ReviewsPage';
import MenuPage from './features/menu/MenuPage';
import OrdersPage from './features/orders/OrdersPage';
import SupportPage from './features/support/SupportPage';
import UsersPage from './features/users/UsersPage';
import BecomeMemberPage from './features/membership/BecomeMemberPage';
import AboutPage from './features/website/AboutPage';
import MarketingLayout from './features/website/MarketingLayout';
import PrivacyPage from './features/website/PrivacyPage';

const guard = (permission: Permission, page: ReactNode) => <RequirePermission permission={permission}>{page}</RequirePermission>;

/** The dashboard for roles that have one. Sales has none, so it goes straight to Transactions. */
function Landing() {
  const { can } = useAuth();
  return can('dashboard.view') ? <DashboardPage /> : <Navigate to={homePath(can)} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password/:token" element={<ResetPasswordPage />} />
        <Route path="recover" element={<RecoverAccountPage />} />
      </Route>
      <Route element={<MarketingLayout />}>
        <Route path="about" element={<AboutPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="become-a-member" element={<BecomeMemberPage />} />
      </Route>
      <Route path="support" element={<SupportPage />} />
      <Route path="terms" element={<ComingSoon title="Terms" />} />
      <Route path="popia" element={<ComingSoon title="POPIA notice" />} />

      <Route element={<RequireAuth />}>
        <Route
          element={
            <StoreProvider>
              <AppShell />
            </StoreProvider>
          }
        >
          <Route index element={<Landing />} />
          <Route path="orders" element={guard('orders.view', <OrdersPage />)} />
          <Route path="menu" element={guard('menu.view', <MenuPage />)} />
          <Route path="promotions" element={guard('promotions.view', <PromotionsPage />)} />
          <Route path="promotions/new" element={guard('promotions.manage', <PromotionFormPage />)} />
          <Route path="promotions/:id/edit" element={guard('promotions.manage', <PromotionFormPage />)} />
          <Route path="reviews" element={guard('reviews.view', <ReviewsPage />)} />
          <Route path="reports" element={guard('reports.view', <ReportsPage />)} />
          <Route path="franchise" element={guard('franchise.view', <FranchisePage />)} />
          <Route path="franchise/new" element={guard('franchise.manage', <FranchisePage mode="new" />)} />
          <Route path="franchise/:id/reapply" element={guard('franchise.manage', <FranchisePage mode="reapply" />)} />
          <Route path="franchise/:id/edit" element={guard('franchise.manage', <EditPage />)} />
          <Route path="franchise/:id/hours" element={guard('franchise.manage', <HoursPage />)} />
          <Route path="payments" element={guard('payments.view', <PaymentsPage />)} />
          <Route path="cases" element={guard('support.view', <CasesPage />)} />
          <Route path="cases/:id" element={guard('support.view', <CasePage />)} />
          <Route path="users" element={guard('users.invite', <UsersPage />)} />
          <Route path="settings" element={guard('settings.view', <SettingsPage />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
