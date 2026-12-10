import { Card, CardTitle } from './Card';
import { TICKET_TARGET } from './data';

const R = 74;
const C = 2 * Math.PI * R;

export default function TicketGauge({ average, target = TICKET_TARGET }: { average: number; target?: number }) {
  const TICKET = { average: Math.round(average), target };
  const pct = Math.min(TICKET.average / TICKET.target, 1);
  return (
    <Card className="flex min-w-0 flex-col">
      <CardTitle title="Ticket size" subtitle={`Avg vs target · R${TICKET.target} target`} />
      <div className="flex flex-1 items-center justify-center py-3">
        <svg
          viewBox="0 0 220 220"
          width="210"
          height="210"
          role="img"
          aria-label={`Gauge: average ticket R${TICKET.average} is ${Math.round(pct * 100)} percent of the R${TICKET.target} target`}
        >
          <circle cx="110" cy="110" r={R} fill="none" stroke="#EFEAE3" strokeWidth="18" />
          <circle
            cx="110"
            cy="110"
            r={R}
            fill="none"
            stroke="#E0952F"
            strokeWidth="18"
            strokeLinecap="round"
            strokeDasharray={`${C * pct} ${C}`}
            transform="rotate(-90 110 110)"
          />
          <text x="110" y="112" textAnchor="middle" fontFamily="Instrument Sans, sans-serif" fontWeight="700" fontSize="34" fill="#1A1612">
            R{TICKET.average}
          </text>
          <text x="110" y="136" textAnchor="middle" fontSize="13" fill="#6F655A">
            {Math.round(pct * 100)}% of target
          </text>
        </svg>
      </div>
      <div className="flex flex-wrap justify-between gap-x-3 gap-y-2 text-xs font-semibold text-ink-soft">
        {[
          ['#D0342C', '<80%'],
          ['#E0952F', '80–100%'],
          ['#3E9B4F', 'On target'],
        ].map(([c, t]) => (
          <span key={t} className="inline-flex items-center gap-1.5">
            <span className="h-[9px] w-[9px] rounded-full" style={{ background: c }} />
            {t}
          </span>
        ))}
      </div>
    </Card>
  );
}
