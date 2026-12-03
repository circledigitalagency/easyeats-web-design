import { Routes, Route, Navigate } from "react-router-dom";
import OwnerRoute from "./routes/OwnerRoute";
import RoleRoute from "./routes/RoleRoute";

import PayoutsByOrderPage from "./pages/payments/PayoutsByOrderPage";
import InvoicesPage from "./pages/payments/InvoicesPage";
import BankingPage from "./pages/payments/BankingPage";
import AnalyticsDashboardPage from "./pages/AnalyticsDashboardPage";
import FranchisePage from "./pages/FranchisePage";
import FranchiseRedesign from "./franchise/redesign/FranchiseRedesign";
import MenuPage from "./pages/MenuPage";
import PromotionsPage from "./pages/PromotionsPage";
import TransactionsPage from "./pages/TransactionsPage";
import UsersPage from "./pages/UsersPage";
import ReportsPage from "./pages/ReportsPage";
import CohortAnalysisPage from "./pages/CohortAnalysisPage";
import SettingsPage from "./pages/SettingsPage";
import ReviewsPage from "./pages/ReviewsPage";
import SupportCasesPage from "./pages/SupportCasesPage";
import LegacyAudits from "./pages/AuditsPage";
import LegacyEnquiries from "./pages/EnquiryQueuePage";
import {
  DesignDashboard,
  DesignOrders,
  DesignMenu,
  DesignPromotions,
  DesignPromotionForm,
  DesignReviews,
  DesignReports,
  DesignFranchise,
  DesignFranchiseEdit,
  DesignFranchiseHours,
  DesignPayments,
  DesignCases,
  DesignCase,
  DesignUsers,
  DesignSettings,
  DesignEnquiries,
  DesignAudits,
} from "../design/integration/DesignPages";

const MainContent = () => {
  return (
    <main className="min-h-screen min-w-0 flex-1 overflow-auto bg-page">
      <Routes>
        {/* New design (src/design). Each screen shows an "API needed" tag until its backend calls are connected. */}
        <Route index element={<DesignDashboard />} />
        <Route path="transactions" element={<DesignOrders />} />
        <Route path="menu" element={<DesignMenu />} />
        <Route path="promotions" element={<DesignPromotions />} />
        <Route path="promotions/new" element={<DesignPromotionForm />} />
        <Route path="promotions/:id/edit" element={<DesignPromotionForm />} />
        <Route path="reviews" element={<DesignReviews />} />
        <Route path="reports" element={<DesignReports />} />
        <Route path="franchise" element={<DesignFranchise />} />
        <Route path="franchise/new" element={<DesignFranchise mode="new" />} />
        <Route path="franchise/:id/reapply" element={<DesignFranchise mode="reapply" />} />
        <Route path="franchise/:id/edit" element={<DesignFranchiseEdit />} />
        <Route path="franchise/:id/hours" element={<DesignFranchiseHours />} />
        <Route path="payments" element={<DesignPayments />} />
        <Route path="support" element={<DesignCases />} />
        <Route path="support/:id" element={<DesignCase />} />
        <Route path="users" element={<DesignUsers />} />
        <Route path="settings" element={<DesignSettings />} />

        {/* Their previous screens, still reachable under /dashboard/legacy/... until the new ones are connected. */}
        <Route path="legacy/dashboard" element={<AnalyticsDashboardPage />} />
        <Route path="legacy/franchise" element={<FranchiseRedesign />} />
        <Route path="franchise-legacy" element={<FranchisePage />} />
        <Route path="legacy/menu" element={<MenuPage />} />
        <Route path="legacy/transactions" element={<TransactionsPage />} />
        <Route path="legacy/promotions" element={<PromotionsPage />} />
        <Route path="legacy/users" element={<UsersPage />} />
        <Route path="legacy/reports" element={<ReportsPage />} />
        <Route path="legacy/reviews" element={<ReviewsPage />} />
        <Route path="legacy/support" element={<SupportCasesPage />} />
        <Route path="legacy/settings" element={<SettingsPage />} />
        <Route path="legacy/audits" element={<LegacyAudits />} />
        <Route path="legacy/enquiries" element={<RoleRoute allow={["ADMINISTRATOR"]}><LegacyEnquiries /></RoleRoute>} />

        <Route path="audits" element={<DesignAudits />} />
        <Route path="enquiries" element={<DesignEnquiries />} />
        <Route path="cohort" element={<CohortAnalysisPage />} />
        <Route path="payments/payouts-by-order"element={<OwnerRoute><PayoutsByOrderPage /></OwnerRoute>}/>
        <Route path="payments/invoices" element={<OwnerRoute><InvoicesPage /></OwnerRoute>}/>
        <Route path="payments/banking"  element={<OwnerRoute><BankingPage /></OwnerRoute>}/>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </main>
  );
};

export default MainContent;