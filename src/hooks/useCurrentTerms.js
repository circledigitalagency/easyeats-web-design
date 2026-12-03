/**
 * useCurrentTerms — fetches the current published Terms & Conditions version.
 *
 * Feature: terms-and-conditions-page (Req 2.7, 4.1)
 *
 * Fetches GET /api/terms/current via the shared axios client and exposes a small
 * state machine: { version, status, reload } where status is one of:
 *   - 'loading' : the request is in flight
 *   - 'loaded'  : a version was fetched successfully (version is populated)
 *   - 'error'   : the request rejected for any reason (404 / 5xx / network / timeout)
 *
 * Any rejection sets status = 'error' so the page can render the branded
 * load-failure panel (MSG-FRN-011). Callers can invoke reload() to retry.
 */
import { useCallback, useEffect, useState } from "react";
import api from "../lib/api";

export function useCurrentTerms() {
  const [version, setVersion] = useState(null);
  const [status, setStatus] = useState("loading");

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await api.get("/api/terms/current");
      setVersion(res?.data ?? null);
      setStatus("loaded");
    } catch {
      // Any failure (404, 5xx, network, timeout) is treated as a load failure.
      setVersion(null);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { version, status, reload: load };
}

export default useCurrentTerms;
