import { useMemo, useRef, useState } from "react";
import { X, Plus, Trash2, Copy } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../../ui/dialog";
import { Button } from "../../ui/button";
import { ConfirmDialog } from "./primitives";
import { DAYS, MSG, blankWeekly, formatDateTime } from "./franchiseData";

const clone = (v) => JSON.parse(JSON.stringify(v));

const normaliseWeekly = (weekly) => {
  const base = blankWeekly();
  if (!weekly?.length) return base;
  return DAYS.map((d) => {
    const found = weekly.find((w) => w.day === d.key);
    return found
      ? { day: d.key, open: !!found.open, windows: clone(found.windows || []) }
      : { day: d.key, open: false, windows: [] };
  });
};

// True when two [open,close) windows overlap (adjacent windows are allowed).
const windowsOverlap = (a, b) => {
  if (!a.open || !a.close || !b.open || !b.close) return false;
  return a.open < b.close && b.open < a.close;
};

// Validates that close > open for every window and that no two windows within
// the same day (or special date) overlap (REQ-4.7/4.9, spec §2.5).
const validate = (weekly, special) => {
  const errors = {};
  weekly.forEach((day) => {
    if (!day.open) return;
    day.windows.forEach((w, i) => {
      if (w.open && w.close && w.close <= w.open)
        errors[`w-${day.day}-${i}`] = MSG.closeAfterOpen;
    });
    // Overlap check across the day's windows.
    for (let i = 0; i < day.windows.length; i += 1) {
      for (let j = i + 1; j < day.windows.length; j += 1) {
        if (windowsOverlap(day.windows[i], day.windows[j])) {
          errors[`w-${day.day}-${i}`] =
            errors[`w-${day.day}-${i}`] || "Shifts on the same day cannot overlap";
          errors[`w-${day.day}-${j}`] =
            errors[`w-${day.day}-${j}`] || "Shifts on the same day cannot overlap";
        }
      }
    }
  });
  special.forEach((s, i) => {
    if (!s.date) errors[`s-date-${i}`] = MSG.chooseDate;
    if (!s.closed && s.open && s.close && s.close <= s.open)
      errors[`s-time-${i}`] = MSG.closeAfterOpen;
  });
  return errors;
};

const EditHoursModal = ({ open, franchise, onClose, onSave }) => {
  const initialWeekly = useMemo(
    () => normaliseWeekly(franchise?.weekly),
    [franchise]
  );
  const initialSpecial = useMemo(
    () => clone(franchise?.special || []),
    [franchise]
  );

  const [weekly, setWeekly] = useState(initialWeekly);
  const [special, setSpecial] = useState(initialSpecial);
  const [baseline] = useState(() =>
    JSON.stringify({ w: initialWeekly, s: initialSpecial })
  );
  const [showLeave, setShowLeave] = useState(false);
  const [saving, setSaving] = useState(false);

  const errors = useMemo(() => validate(weekly, special), [weekly, special]);
  const isValid = Object.keys(errors).length === 0;
  const isDirty = JSON.stringify({ w: weekly, s: special }) !== baseline;

  // Set while a save is in flight (and kept true after a successful save) so the
  // programmatic close the parent performs (setEditing(null) -> Dialog onOpenChange)
  // does NOT re-trigger the "Unsaved changes" guard. Without this, a successful save
  // flashed a spurious second "Unsaved changes" dialog because isDirty is still true
  // at the moment the dialog closes.
  const savingOrSaved = useRef(false);

  const requestClose = () => {
    // A save owns the close — never show the leave-guard during/after it.
    if (savingOrSaved.current) {
      onClose?.();
      return;
    }
    if (isDirty) {
      setShowLeave(true);
      return;
    }
    onClose?.();
  };

  // Persists the hours. Awaits the parent's onSave so backend validation
  // errors keep the editor open with the entered data intact.
  const persist = async () => {
    if (!isValid || saving) return;
    setSaving(true);
    savingOrSaved.current = true;
    try {
      await Promise.resolve(onSave?.({ weekly, special }));
      // Parent closes the modal on success (setEditing(null)); nothing else to do.
    } catch {
      // Backend rejected the hours — keep the editor open with the data, so allow
      // the leave-guard again on a subsequent manual close.
      savingOrSaved.current = false;
    } finally {
      setSaving(false);
    }
  };

  // Save button persists directly. (Previously this opened a separate "Save operating
  // hours?" confirm dialog stacked on top of this modal — two nested Radix dialogs caused
  // the confirm to auto-dismiss and a spurious "Unsaved changes" flash. The extra
  // confirmation added no value for a reversible edit, so Save now submits in one step.)
  const handleSave = () => {
    if (!isValid || saving) return;
    persist();
  };

  /* --------------------------- Weekly mutations --------------------------- */
  const setDay = (idx, patch) =>
    setWeekly((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));

  const toggleDay = (idx) =>
    setWeekly((prev) =>
      prev.map((d, i) => {
        if (i !== idx) return d;
        const open = !d.open;
        return {
          ...d,
          open,
          windows: open && !d.windows.length ? [{ open: "08:00", close: "17:00" }] : d.windows,
        };
      })
    );

  const setWindow = (dayIdx, winIdx, key, value) =>
    setWeekly((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? { ...d, windows: d.windows.map((w, j) => (j === winIdx ? { ...w, [key]: value } : w)) }
          : d
      )
    );

  const addWindow = (dayIdx) =>
    setWeekly((prev) =>
      prev.map((d, i) =>
        i === dayIdx && d.windows.length < 2
          ? { ...d, windows: [...d.windows, { open: "17:00", close: "22:00" }] }
          : d
      )
    );

  const removeWindow = (dayIdx, winIdx) =>
    setWeekly((prev) =>
      prev.map((d, i) =>
        i === dayIdx ? { ...d, windows: d.windows.filter((_, j) => j !== winIdx) } : d
      )
    );

  const copyMondayTo = (scope) => {
    const monday = weekly[0];
    setWeekly((prev) =>
      prev.map((d, i) => {
        if (i === 0) return d;
        if (scope === "weekdays" && i > 4) return d; // only Tue–Fri
        return { ...d, open: monday.open, windows: clone(monday.windows) };
      })
    );
  };

  /* --------------------------- Special mutations -------------------------- */
  const addSpecial = () =>
    setSpecial((prev) => [...prev, { date: "", closed: false, open: "09:00", close: "18:00" }]);
  const setSpecialItem = (idx, patch) =>
    setSpecial((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  const removeSpecial = (idx) =>
    setSpecial((prev) => prev.filter((_, i) => i !== idx));

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => (!v ? requestClose() : null)}>
        <DialogContent
          className="flex max-h-[90vh] w-full max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-white p-0 sm:max-w-2xl [&>button]:hidden"
          onEscapeKeyDown={(e) => {
            e.preventDefault();
            requestClose();
          }}
          onInteractOutside={(e) => {
            e.preventDefault();
            requestClose();
          }}
        >
          <div className="relative border-b border-slate-100 px-8 pt-6 pb-4">
            <DialogTitle className="text-center text-xl font-bold text-slate-900">
              Edit Operating Hours
            </DialogTitle>
            <DialogDescription className="sr-only">
              Set weekly opening hours, split shifts, and special dates for this franchise.
            </DialogDescription>
            {franchise?.name && (
              <p className="mt-1 text-center text-sm text-slate-500">{franchise.name}</p>
            )}
            <button
              type="button"
              onClick={requestClose}
              className="absolute right-5 top-5 rounded-full p-1 text-slate-400 outline-none transition-colors hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6 sm:px-8">
            {/* Copy actions */}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => copyMondayTo("all")} className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB]">
                <Copy className="h-3.5 w-3.5" /> Copy Monday to all days
              </button>
              <button type="button" onClick={() => copyMondayTo("weekdays")} className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB]">
                <Copy className="h-3.5 w-3.5" /> Copy Monday to weekdays
              </button>
            </div>

            {/* Weekly rows */}
            <div className="space-y-3">
              {weekly.map((day, dayIdx) => {
                const meta = DAYS[dayIdx];
                return (
                  <div key={day.day} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3">
                        <Switch checked={day.open} onChange={() => toggleDay(dayIdx)} label={meta.label} />
                        <span className="text-sm font-medium text-slate-800">{meta.label}</span>
                        {!day.open && <span className="text-sm italic text-slate-400">Closed</span>}
                      </div>

                      {day.open && (
                        <div className="space-y-2">
                          {day.windows.map((w, winIdx) => (
                            <div key={winIdx} className="flex items-center gap-2">
                              <TimeInput value={w.open} onChange={(v) => setWindow(dayIdx, winIdx, "open", v)} />
                              <span className="text-slate-400">–</span>
                              <TimeInput value={w.close} onChange={(v) => setWindow(dayIdx, winIdx, "close", v)} invalid={!!errors[`w-${day.day}-${winIdx}`]} />
                              {day.windows.length > 1 && (
                                <button type="button" onClick={() => removeWindow(dayIdx, winIdx)} className="text-slate-400 hover:text-rose-500" aria-label="Remove shift">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          ))}
                          {day.windows.length < 2 && (
                            <button type="button" onClick={() => addWindow(dayIdx)} className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline">
                              <Plus className="h-3.5 w-3.5" /> Add split shift
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    {day.open &&
                      day.windows.map((_, winIdx) =>
                        errors[`w-${day.day}-${winIdx}`] ? (
                          <p key={winIdx} role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
                            {errors[`w-${day.day}-${winIdx}`]}
                          </p>
                        ) : null
                      )}
                  </div>
                );
              })}
            </div>

            {/* Special hours */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold uppercase tracking-wide text-slate-400">Special hours</h4>
                <button type="button" onClick={addSpecial} className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline">
                  <Plus className="h-3.5 w-3.5" /> Add date
                </button>
              </div>

              {special.length === 0 && (
                <p className="text-sm text-slate-400">No special hours. These override the weekly schedule for a specific date.</p>
              )}

              {special.map((s, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <input
                      type="date"
                      value={s.date}
                      onChange={(e) => setSpecialItem(idx, { date: e.target.value })}
                      className={`rounded-full border px-3 py-2 text-sm outline-none focus:border-[#2563EB] ${errors[`s-date-${idx}`] ? "border-[#F87171]" : "border-slate-300"}`}
                    />
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input type="checkbox" checked={s.closed} onChange={(e) => setSpecialItem(idx, { closed: e.target.checked })} className="h-4 w-4 rounded border-slate-300" />
                        Closed
                      </label>
                      {!s.closed && (
                        <>
                          <TimeInput value={s.open} onChange={(v) => setSpecialItem(idx, { open: v })} />
                          <span className="text-slate-400">–</span>
                          <TimeInput value={s.close} onChange={(v) => setSpecialItem(idx, { close: v })} invalid={!!errors[`s-time-${idx}`]} />
                        </>
                      )}
                      <button type="button" onClick={() => removeSpecial(idx)} className="text-slate-400 hover:text-rose-500" aria-label="Remove special date">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {(errors[`s-date-${idx}`] || errors[`s-time-${idx}`]) && (
                    <p role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
                      {errors[`s-date-${idx}`] || errors[`s-time-${idx}`]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 sm:px-8">
            <span className="text-xs text-slate-500">
              {isDirty ? "Unsaved changes" : `Last updated ${franchise?.lastUpdated || "—"}`}
            </span>
            <div className="flex gap-3">
              <Button variant="outline" onClick={requestClose} className="rounded-full border-[#2563EB] px-6 text-[#2563EB] hover:bg-blue-50">
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={!isValid || !isDirty || saving} className="rounded-full bg-[#2563EB] px-6 hover:bg-[#1D4ED8] disabled:opacity-50">
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Unsaved-changes guard (REQ-5.1). */}
      <ConfirmDialog
        open={showLeave}
        title="Unsaved changes"
        message="You have unsaved changes to operating hours. Save before leaving?"
        confirmLabel="Save & close"
        cancelLabel="Keep editing"
        thirdLabel="Leave without saving"
        onConfirm={() => {
          setShowLeave(false);
          // Save & close: persist directly (skip the extra save-confirm).
          persist();
        }}
        onCancel={() => setShowLeave(false)}
        onThird={() => {
          setShowLeave(false);
          onClose?.();
        }}
      />
    </>
  );
};

export default EditHoursModal;

/* ------------------------------- Inputs ------------------------------- */

const TimeInput = ({ value, onChange, invalid }) => (
  <input
    type="time"
    value={value || ""}
    onChange={(e) => onChange(e.target.value)}
    className={`rounded-full border px-3 py-1.5 text-sm outline-none focus:border-[#2563EB] ${invalid ? "border-[#F87171]" : "border-slate-300"}`}
  />
);

const Switch = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={`${label} open`}
    onClick={onChange}
    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${checked ? "bg-[#2563EB]" : "bg-slate-300"}`}
  >
    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${checked ? "translate-x-4" : "translate-x-0.5"}`} />
  </button>
);
