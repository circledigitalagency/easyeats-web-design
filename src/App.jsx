import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./components/context/AuthContext";
import PrivateRoute from "./components/routes/PrivateRoute";
import DashboardLayout from "./components/DashboardLayout";
import ResetPasswordPage from "./components/pages/ResetPasswordPage";
import ChangePasswordPage from "./components/pages/ChangePasswordPage";
import ActivateAccountPage from "./components/pages/ActivateAccountPage";
import ActivatePage from "./components/pages/ActivatePage";
import TermsAndConditionsPage from "./components/pages/TermsAndConditionsPage";
import PopiaNoticePage from "./components/pages/PopiaNoticePage";
import {
  PublicFrame,
  DesignHome,
  DesignAnonymousOnly,
  DesignLogin,
  DesignForgotPassword,
  DesignRecover,
  DesignResetPassword,
  DesignMarketing,
  DesignAbout,
  DesignPrivacy,
  DesignTerms,
  DesignBecomeMember,
  DesignSupport,
} from "./design/integration/DesignPublic";
// Their previous public pages are kept for reference and are reachable under /legacy/...
import HomePage from "./components/pages/HomePage";
import AboutUsPage from "./components/pages/AboutUsPage";
import MembershipPage from "./components/pages/MembershipPage";
import SupportPage from "./components/pages/SupportPage";

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public site and sign-in: the redesigned pages. */}
          <Route element={<PublicFrame />}>
            <Route path="/" element={<DesignHome />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route element={<DesignAnonymousOnly />}>
              <Route path="/login" element={<DesignLogin />} />
              <Route path="/forgot-password" element={<DesignForgotPassword />} />
              <Route path="/recover" element={<DesignRecover />} />
              <Route path="/reset-password" element={<DesignResetPassword />} />
              <Route path="/reset-password/:token" element={<DesignResetPassword />} />
            </Route>
            <Route element={<DesignMarketing />}>
              <Route path="/about" element={<DesignAbout />} />
              <Route path="/privacy" element={<DesignPrivacy />} />
              <Route path="/terms" element={<DesignTerms />} />
              <Route path="/terms-and-conditions" element={<DesignTerms />} />
              <Route path="/popia" element={<Navigate to="/privacy" replace />} />
              <Route path="/become-a-member" element={<DesignBecomeMember />} />
            </Route>
            <Route path="/support" element={<DesignSupport />} />
          </Route>
          <Route path="/membership" element={<Navigate to="/become-a-member" replace />} />
          <Route path="/legacy/home" element={<HomePage />} />
          <Route path="/legacy/about" element={<AboutUsPage />} />
          <Route path="/legacy/membership" element={<MembershipPage />} />
          <Route path="/legacy/support" element={<SupportPage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route path="/legacy/reset-password" element={<ResetPasswordPage />} />
          <Route path="/manager/activate" element={<ActivateAccountPage />} />
          <Route path="/owners/activate" element={<ActivateAccountPage />} />
          <Route path="/activate" element={<ActivatePage />} />
          <Route path="/legacy/terms" element={<TermsAndConditionsPage />} />
          <Route path="/legacy/popia" element={<PopiaNoticePage />} />
          <Route
            path="/dashboard/*"
            element={
              <PrivateRoute>
                <DashboardLayout />
              </PrivateRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
