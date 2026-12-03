import { STATUS_CONFIG } from "./franchiseData";

// Status pill with a colored dot. The "Pending Review" variant carries a
// tooltip available on hover AND keyboard focus (spec §2.4 / §2.8).
const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const hasTooltip = !!cfg.tooltip;

  return (
    <span className="group relative inline-flex">
      <span
        tabIndex={hasTooltip ? 0 : undefined}
        aria-describedby={hasTooltip ? `status-tip-${status}` : undefined}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-1 ${cfg.pill}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
        {cfg.label}
      </span>

      {hasTooltip && (
        <span
          id={`status-tip-${status}`}
          role="tooltip"
          className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 w-56 -translate-x-1/2 rounded-lg bg-[#0B1526] px-3 py-2 text-center text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
        >
          {cfg.tooltip}
        </span>
      )}
    </span>
  );
};

export default StatusBadge;
