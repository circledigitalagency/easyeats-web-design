import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import api, { clearSession } from "../../lib/api";
import { authStorage } from "../../lib/authStorage";

const AuthContext = createContext(null);

const safeDisplayName = (name, username, email) => {
  const val = name || username || email || "User";
  const s = String(val).trim();

  if (!s) return "User";
  if (/^\d+$/.test(s)) return "User";

  return s;
};

const getStoredUser = () => {
  const token = authStorage.get("token");
  const role = authStorage.get("role");
  const userId = authStorage.get("userId");
  const name = authStorage.get("name");
  const username = authStorage.get("username");
  const email = authStorage.get("email");
  const firstLogin = authStorage.get("firstLogin") === "true";

  if (!token || !role || !userId) return null;

  return {
    token,
    role,
    userId: String(userId),
    name: safeDisplayName(name, username, email),
    username: username || "",
    email: email || "",
    firstLogin,
  };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => getStoredUser());
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    // localStorage is synchronous, but this gives consumers a clear
    // signal that session restoration has completed.
    setUser(getStoredUser());
    setAuthReady(true);
  }, []);

  const login = async (identifier, password, rememberMe = false) => {
    // Select the storage backend BEFORE any session key is written so every
    // authStorage.set(...) below (first attempt AND retry) lands in the correct
    // store: localStorage for a remembered session, sessionStorage otherwise.
    authStorage.setPersistent(rememberMe);

    const attemptLogin = async () => {
      const res = await api.post("/api/auth/login", {
        identifier,
        password,
        rememberMe,
      });

      const data = res?.data || {};

      const token = data.token;
      const role = data.role;
      const userId = data.userId;
      const username = data.username || "";
      const email = data.email || "";
      const name = safeDisplayName(data.name, username, email);
      const firstLogin = Boolean(data.firstLogin);

      if (!token || !role || !userId) {
        return {
          success: false,
          status: 401,
          message: data.message || "Invalid credentials",
          firstLogin: false,
        };
      }

      authStorage.set("token", token);
      authStorage.set("role", role);
      authStorage.set("userId", String(userId));
      authStorage.set("name", name);
      authStorage.set("username", username);
      authStorage.set("email", email);
      authStorage.set("firstLogin", String(firstLogin));

      const nextUser = {
        token,
        role,
        userId: String(userId),
        name,
        username,
        email,
        firstLogin,
      };

      setUser(nextUser);

      return {
        success: true,
        message: data.message || "Login successful",
        firstLogin,
        role,
        user: nextUser,
      };
    };

    try {
      return await attemptLogin();
    } catch (error) {
      const status = error?.response?.status || 0;

      // Retry once on server errors or network failures (stale DB connection, cold start)
      if (status === 500 || status === 0 || !error.response) {
        try {
          await new Promise((resolve) => setTimeout(resolve, 800));
          return await attemptLogin();
        } catch (retryError) {
          const retryStatus = retryError?.response?.status || 500;
          const retryMessage =
            retryError?.response?.data?.message ||
            retryError?.message ||
            "Login failed. Please try again.";

          clearSession();
          setUser(null);

          return {
            success: false,
            status: retryStatus,
            message: retryMessage,
            firstLogin: false,
            recoveryMode: retryError?.response?.data?.recoveryMode || null,
          };
        }
      }

      // For 401/403 (bad credentials, account issues), don't retry
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Login failed. Please check your details.";

      clearSession();
      setUser(null);

      return {
        success: false,
        status,
        message,
        firstLogin: false,
        recoveryMode: error?.response?.data?.recoveryMode || null,
      };
    }
  };

  const logout = () => {
    clearSession();
    setUser(null);
    window.location.href = "/";
  };

  const hasRole = (roles = []) => {
    return !!user?.role && roles.includes(user.role);
  };

 const value = useMemo(
  () => ({
    user,
    setUser,
    authReady,
    login,
    logout,
    hasRole,
  }),
  [user, authReady]
);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return ctx;
};