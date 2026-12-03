import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authStorage } from "../../lib/authStorage";

const OwnerRoute = ({ children }) => {
  const { user } = useAuth();

  const role = (
    user?.role ||
    authStorage.get("role") ||
    ""
  ).toUpperCase();

  if (role !== "STOREOWNER") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default OwnerRoute;