import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./components/context/AuthContext";
import PrivateRoute from "./components/routes/PrivateRoute";
import HomePage from "./components/pages/HomePage";
import DashboardLayout from "./components/DashboardLayout";
import ResetPasswordPage from "./components/pages/ResetPasswordPage";
import ChangePasswordPage from "./components/pages/ChangePasswordPage";
import ActivateAccountPage from "./components/pages/ActivateAccountPage";
import ActivatePage from "./components/pages/ActivatePage";
import TermsAndConditionsPage from "./components/pages/TermsAndConditionsPage";
import AboutUsPage from "./components/pages/AboutUsPage";
import MembershipPage from "./components/pages/MembershipPage";
import PopiaNoticePage from "./components/pages/PopiaNoticePage";
import SupportPage from "./components/pages/SupportPage";

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/manager/activate" element={<ActivateAccountPage />} />
          <Route path="/owners/activate" element={<ActivateAccountPage />} />
          <Route path="/activate" element={<ActivatePage />} />
          <Route path="/terms-and-conditions" element={<TermsAndConditionsPage />} />
          <Route path="/about" element={<AboutUsPage />} />
          <Route path="/membership" element={<MembershipPage />} />
          <Route path="/popia" element={<PopiaNoticePage />} />
          <Route path="/support" element={<SupportPage />} />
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
