import React, { useCallback } from "react";
import MainContent from "./MainContent";
import DesignShell from "../design/integration/DesignShell";
import { useAuth } from "./context/AuthContext";
import { useSessionTimeout } from "../hooks/useSessionTimeout";
import SessionTimeoutModal from "./SessionTimeoutModal";
import { clearSession } from "../lib/api";

const DashboardLayout = () => {
  const { user } = useAuth();

  // --- Session Timeout (EES-614) ---
  // Mounted here (the live layout for every protected /dashboard/* route) so
  // the idle timer, activity listeners, Page Visibility handling, and warning
  // modal run on all protected pages. Mirrors the wiring previously only
  // present in the orphaned Dashboard.jsx.
  //
  // onTimeout MUST be a stable reference. useSessionTimeout threads onTimeout
  // through handleExpiry -> resetTimer, and resetTimer is a dependency of the
  // hook's activity/setup effect. Passing a fresh inline arrow on every render
  // would make that effect re-run each time the warning state toggles, which
  // clears and re-arms the idle timers from zero — so the session would never
  // actually expire once the warning appeared. Memoize it so termination,
  // server-side invalidation and the redirect actually fire.
  const handleTimeout = useCallback(() => {
    clearSession();
    window.location.href = "/?reason=timeout";
  }, []);

  const { showWarning, remainingSeconds, extendSession } = useSessionTimeout({
    enabled: !!user,
    onTimeout: handleTimeout,
  });

  return (
    <>
      {/* The side menu and frame come from the new design (src/design). Their old Sidebar.jsx is no longer used. */}
      <DesignShell>
        <MainContent />
      </DesignShell>

      {/* Session Timeout Warning Modal (EES-614) */}
      <SessionTimeoutModal
        show={showWarning}
        remainingSeconds={remainingSeconds}
        onExtend={extendSession}
      />
    </>
  );
};

export default DashboardLayout;
