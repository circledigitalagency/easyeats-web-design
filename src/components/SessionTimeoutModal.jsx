/**
 * SessionTimeoutModal — EES-614 (FR-PST-002, FR-PST-003, FR-PST-004)
 *
 * "Still busy?" countdown modal displayed when the user has been idle
 * for 10 minutes (5 minutes before session expiry).
 */
import React from "react";
import { Clock } from "lucide-react";

const SessionTimeoutModal = ({ show, remainingSeconds, onExtend }) => {
  if (!show) return null;

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const timeDisplay = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="session-timeout-title"
      aria-describedby="session-timeout-desc"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100">
            <Clock className="h-5 w-5 text-amber-600" />
          </div>
          <h2
            id="session-timeout-title"
            className="text-lg font-bold text-gray-900"
          >
            Still busy?
          </h2>
        </div>

        <p id="session-timeout-desc" className="mb-2 text-sm text-gray-600">
          Your session will expire due to inactivity.
        </p>

        <div className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-center">
          <span className="text-2xl font-bold tabular-nums text-red-600">
            {timeDisplay}
          </span>
          <p className="mt-1 text-xs text-red-500">remaining before logout</p>
        </div>

        <button
          type="button"
          onClick={onExtend}
          className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          autoFocus
        >
          Stay Logged In
        </button>
      </div>
    </div>
  );
};

export default SessionTimeoutModal;
