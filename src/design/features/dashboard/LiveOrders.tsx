import { Link } from 'react-router-dom';
import { money } from '../../lib/format';
import { STATUS } from '../orders/status';
import { LIVE_ORDERS } from './data';
import { dash } from '../../integration/routes';

export default function LiveOrders() {
  return (
    <section className="min-w-0 overflow-hidden rounded-[20px] border border-line bg-white shadow-card">
      <div className="flex items-baseline justify-between gap-3 px-6 pb-3.5 pt-5">
        <h2 className="m-0 font-heading text-lg font-normal tracking-tight">
          Live orders <span className="font-sans text-sm font-medium text-ink-muted">(7 active)</span>
        </h2>
        <Link to={dash("/orders")} className="text-sm font-semibold text-brand-deep hover:underline">
          View all
        </Link>
      </div>
      <ul className="m-0 list-none p-0">
        {LIVE_ORDERS.map((o) => {
          const s = STATUS[o.status];
          return (
            <li key={o.id} className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t border-line-soft px-6 py-3.5 hover:bg-[#FBF9F6]">
              <span className="min-w-0 flex-[1_1_180px]">
                <span className="block text-sm font-semibold">
                  #{o.id} · {o.customer}
                </span>
                <span className="block text-[13px] text-ink-muted">{o.items}</span>
              </span>
              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${s.chip}`}>{s.label}</span>
              <span className="min-w-[76px] text-right text-sm font-semibold">{money(o.total)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
