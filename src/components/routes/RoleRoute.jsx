import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const RoleRoute = ({ allow = [], children }) => {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  const ok = allow.includes(user?.role);
  if (!ok) return <Navigate to="/dashboard" replace />;

  return children;
};

export default RoleRoute;