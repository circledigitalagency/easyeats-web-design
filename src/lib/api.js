import axios from "axios";
import { v4 as uuidv4 } from "uuid";
import { authStorage } from "./authStorage";

const AUTH_ROUTES = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/refresh",
  // EES-614 session inactivity timeout: server-side invalidation is called during
  // onTimeout, which then redirects to /?reason=timeout itself. Treat it as an auth
  // route so a 401 here does not trigger the interceptor's global logout + redirect
  // to "/" and swallow the intended timeout redirect.
  "/api/auth/session/invalidate",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  // Email change via SMS account recovery is initiated while logged OUT: it carries a
  // temporary recovery-session Bearer token set explicitly by AccountRecoveryModal. Treat
  // it as an auth route so the interceptor neither overrides that header with a stale
  // session token nor force-logs-out + redirects on a 401 (the modal handles 401 itself).
  "/api/auth/request-email-change",
];

const STORAGE_KEY = "platform_trace_id";

export const clearSession = () => {
  authStorage.clear();

  console.log("%c [TRACE] Session & TraceID wiped.", "color: red; font-weight: bold");
};

export const getBaseURL = () => {
  // If the .env HAS a value (like during local dev), use it.
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }

  // If .env is BLANK (like on the server), detect automatically.
  const protocol = window.location.protocol;
  const hostname = window.location.hostname;

  // HTTPS environments use a reverse proxy — no port needed (443 is implicit).
  // HTTP environments (local dev / legacy IP-based) still need :8080.
  if (protocol === "https:") {
    return `${protocol}//${hostname}`;
  }

  return `${protocol}//${hostname}:8080`;
};

const getSessionTraceId = () => {
  let traceId = authStorage.get(STORAGE_KEY);

  if (!traceId) {
    traceId = uuidv4();
    authStorage.set(STORAGE_KEY, traceId);
    console.log("%c [TRACE] New TraceID created:", "color: green; font-weight: bold", traceId);
  }

  return traceId;
};



const isAuthRoute = (url = "") => {
  try {
    const parsedURL = url.startsWith("http") ? new URL(url) : null;
    const path = parsedURL ? parsedURL.pathname : url;
    return AUTH_ROUTES.some((route) => path.includes(route));
  } catch {
    return AUTH_ROUTES.some((route) => url.includes(route));
  }
};

const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 30000,
});

api.interceptors.request.use(
  (config) => {
    const token = authStorage.get("token");

    config.headers =
      config.headers ?? {};

    if (!config.headers.Accept) {
      config.headers.Accept =
        "application/json";
    }

    const isFormData =
      typeof FormData !== "undefined" &&
      config.data instanceof FormData;

    if (
      !isFormData &&
      config.data &&
      !config.headers["Content-Type"]
    ) {
      config.headers["Content-Type"] =
        "application/json";
    }

    /*
     * EES-2043
     *
     * Do not blanket-exclude /api/auth routes from receiving
     * the authenticated portal JWT.
     *
     * Some endpoints, especially request-email-change, support:
     *
     * 1. an authenticated portal session, OR
     * 2. an unauthenticated recovery flow with its own
     *    temporary recovery-session Bearer token.
     *
     * If the caller explicitly supplied Authorization,
     * preserve it. This is what AccountRecoveryModal does.
     *
     * Otherwise, if a normal portal session token exists,
     * attach it.
     */
    const existingAuthorization =
      typeof config.headers.get === "function"
        ? config.headers.get("Authorization")
        : config.headers.Authorization ||
          config.headers.authorization;

    if (
      token &&
      !existingAuthorization
    ) {
      if (
        typeof config.headers.set ===
        "function"
      ) {
        config.headers.set(
          "Authorization",
          `Bearer ${token}`
        );
      } else {
        config.headers.Authorization =
          `Bearer ${token}`;
      }
    }

    config.headers["X-Trace-Id"] =
      getSessionTraceId();

    console.log(
      "%c [API REQUEST]",
      "color: dodgerblue; font-weight: bold",
      {
        method:
          config.method?.toUpperCase(),
        baseURL: config.baseURL,
        url: config.url,
        fullURL: `${config.baseURL}${config.url}`,
        traceId:
          config.headers["X-Trace-Id"],
      }
    );

    return config;
  },
  (error) =>
    Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,

  (error) => {
    const status =
      error?.response?.status;

    const url =
      error?.config?.url || "";

    console.error(
      "%c [API ERROR]",
      "color: red; font-weight: bold",
      {
        status,
        url,
        message: error?.message,
        code: error?.code,
        serverMessage:
          error?.response?.data
            ?.message,
        serverData:
          error?.response?.data,
      }
    );

    /*
     * Network error:
     * backend offline / incorrect port /
     * firewall / reverse-proxy problem.
     */
    if (!error.response) {
      console.error(
        "[NETWORK] Cannot reach backend. Check Spring Boot is running on:",
        getBaseURL()
      );

      return Promise.reject(error);
    }

    /*
     * Do not globally destroy the session for
     * authentication/recovery endpoints.
     *
     * request-email-change is included in AUTH_ROUTES
     * because AccountRecoveryModal handles its own 401.
     */
    if (
      status === 401 &&
      !isAuthRoute(url)
    ) {
      clearSession();
      window.location.href = "/";
    }

    return Promise.reject(error);
  }
);

export default api;