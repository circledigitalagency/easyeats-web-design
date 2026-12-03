import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const PrivateRoute = ({ children }) => {
  const { user, authReady } = useAuth();

  // Wait until the stored session has been restored.
  if (!authReady) {
    return null;
  }

  // No valid authenticated session.
  if (!user?.token) {
    return <Navigate to="/" replace />;
  }

  // EES-2052:
  // A user authenticated with temporary credentials must not access
  // any protected portal route until first-login password setup is complete.
  if (user.firstLogin) {
    return <Navigate to="/change-password" replace />;
  }

  return children;
};

export default PrivateRoute;