import { createContext, useCallback, useContext, useState } from "react";
import { Check, X, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../../ui/dialog";
import { Button } from "../../ui/button";

/* --------------------------------- Field --------------------------------- */
// Shared token function for input classes (spec §2.4 "shared inputClasses()").
export const inputClasses = ({ valid, invalid } = {}) => {
  const base =
    "w-full rounded-full border bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#2563EB]";
  if (invalid) return `${base} border-[#F87171]`;
  if (valid) return `${base} border-[#34D399]`;
  return `${base} border-slate-300 focus:border-[#2563EB]`;
};

// Field wrapper: label (+ asterisk), valid/invalid adornment, role="alert"
// inline error, optional hint (spec §2.4 / §2.8).
export const Field = ({
  label,
  htmlFor,
  required,
  error,
  hint,
  valid,
  showAdornment = true,
  children,
}) => {
  const invalid = !!error;
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-sm font-medium text-slate-700"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-[#EF4444]" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative">
        {children}
        {showAdornment && (valid || invalid) && (
          <span
            className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${
              invalid ? "text-[#F87171]" : "text-[#34D399]"
            }`}
            aria-hidden="true"
          >
            {invalid ? (
              <X className="h-4 w-4" strokeWidth={3} />
            ) : (
              <Check className="h-4 w-4" strokeWidth={3} />
            )}
          </span>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-xs font-medium text-[#B91C1C]">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
};

/* ------------------------------ ConfirmDialog ------------------------------ */
// Title + message + Cancel / Confirm (+ optional third action). Spec §2.4.
export const ConfirmDialog = ({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  thirdLabel,
  tone = "primary",
  onConfirm,
  onCancel,
  onThird,
}) => (
  <Dialog open={open} onOpenChange={(v) => (!v ? onCancel?.() : null)}>
    <DialogContent className="max-w-md gap-0 rounded-2xl border-0 bg-white p-6 [&>button]:hidden">
      <DialogTitle className="text-lg font-bold text-slate-900">
        {title}
      </DialogTitle>
      <DialogDescription className="mt-2 text-sm text-slate-600">
        {message}
      </DialogDescription>
      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        <Button
          variant="outline"
          onClick={onCancel}
          className="rounded-full border-slate-300 px-5 text-slate-600 hover:bg-slate-50"
        >
          {cancelLabel}
        </Button>
        {thirdLabel && (
          <Button
            variant="outline"
            onClick={onThird}
            className="rounded-full border-[#2563EB] px-5 text-[#2563EB] hover:bg-blue-50"
          >
            {thirdLabel}
          </Button>
        )}
        <Button
          onClick={onConfirm}
          className={`rounded-full px-5 text-white ${
            tone === "danger"
              ? "bg-[#EF4444] hover:bg-[#DC2626]"
              : "bg-[#2563EB] hover:bg-[#1D4ED8]"
          }`}
        >
          {confirmLabel}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
);

/* --------------------------------- Toasts --------------------------------- */
const ToastContext = createContext(null);

export const useToasts = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToasts must be used within <ToastProvider>");
  return ctx;
};

let toastId = 0;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message, variant = "info") => {
      const id = ++toastId;
      setToasts((prev) => [...prev, { id, message, variant }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  const toast = {
    success: (m) => push(m, "success"),
    error: (m) => push(m, "error"),
    info: (m) => push(m, "info"),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[60] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <Toast key={t.id} {...t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

const TOAST_VARIANTS = {
  success: { cls: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]", Icon: CheckCircle2 },
  error: { cls: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]", Icon: AlertCircle },
  info: { cls: "bg-[#0B1526] text-white border-[#0B1526]", Icon: Info },
};

const Toast = ({ message, variant, onClose }) => {
  const { cls, Icon } = TOAST_VARIANTS[variant] || TOAST_VARIANTS.info;
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${cls}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span className="flex-1">{message}</span>
      <button
        onClick={onClose}
        className="opacity-60 transition-opacity hover:opacity-100"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
