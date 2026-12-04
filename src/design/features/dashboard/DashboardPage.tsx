import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../../components/StoreContext";
import Icon from "../../components/Icon";
import PageHeader from "../../components/PageHeader";
import { ordersApi } from "../orders/api";
import Cancellations from "./Cancellations";
import Heatmap from "./Heatmap";
import KpiCard, { Trend, WarnChip } from "./KpiCard";
import SalesTrend from "./SalesTrend";
import TicketGauge from "./TicketGauge";
import { RANGES, TICKET_TARGET, type Range } from "./data";
import { rand } from "./format";
import type { DashboardParams } from "./types";
import { useDashboard } from "./useDashboard";
import { dash } from '../../integration/routes';
import { dashboardApi } from "../../integration/dashboardApi";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (n: number) => {
	const d = new Date();
	d.setDate(d.getDate() - n);
	return d;
};

/** The calls their endpoints take for each button. */
function paramsFor(range: Range, custom: { start: string; end: string }, franchiseId?: string): DashboardParams {
	const base = franchiseId ? { franchiseId } : {};
	if (range === "Today") return { days: 1, ...base };
	if (range === "Yesterday") return { days: 0, startDate: iso(daysAgo(1)), endDate: iso(daysAgo(1)), ...base };
	if (range === "Last 30 days") return { days: 30, ...base };
	if (range === "Custom" && custom.start && custom.end) return { days: 0, startDate: custom.start, endDate: custom.end, ...base };
	return { days: 7, ...base };
}

export default function DashboardPage() {
	const [range, setRange] = useState<Range>("Last 7 days");
	const [custom, setCustom] = useState({ start: iso(daysAgo(13)), end: iso(new Date()) });
	const { store } = useStore();
	const params = useMemo(() => paramsFor(range, custom, store?.id), [range, custom, store?.id]);
	const { data, loading, failed, updatedAt } = useDashboard(params);
	const [waiting, setWaiting] = useState(0);

	useEffect(() => {
		if (!store?.id) return;
		let alive = true;
		ordersApi.list(store.id).then(
			(o) => alive && setWaiting(o.filter((x) => x.status === "incoming").length),
			() => alive && setWaiting(0),
		);
		return () => {
			alive = false;
		};
	}, [store?.id]);

	async function exportReport() {
		try {
			const blob = await dashboardApi.exportReport(params);
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = `dashboard-${iso(new Date())}.csv`;
			a.click();
			URL.revokeObjectURL(url);
		} catch {
			/* Nothing to download until the backend has the export. */
		}
	}

	const s = data.summary;
	const avg = Number(s.ticketSize?.value ?? data.ticket.avgTicketSize ?? 0);
	const pctOfTarget = Math.round((avg / TICKET_TARGET) * 100);
	const cancelled = s.cancelledOrders;
	const subtitle = range === "Custom" ? `${custom.start} to ${custom.end}` : range;

	return (
		<>
			<PageHeader title="Dashboard">
				<span className="inline-flex items-center gap-2 text-[13px] text-ink-muted" aria-live="polite">
					<span className={`h-2 w-2 rounded-full ${failed ? "bg-st-declined-accent" : "bg-st-accepted-accent"}`} />
					{loading ? "Updating…" : failed ? "Could not load the numbers" : `Last updated ${updatedAt}`}
				</span>
				<span className="flex-1" />
				<div
					role="group"
					aria-label="Date range"
					className="inline-flex overflow-hidden rounded-xl border border-line-strong bg-white"
				>
					{RANGES.map((r) => (
						<button
							key={r}
							type="button"
							aria-pressed={range === r}
							onClick={() => setRange(r)}
							className={`min-h-[44px] border-r border-line-soft px-3.5 text-sm font-semibold last:border-r-0 ${
								range === r
									? "bg-brand-tint text-brand-deep"
									: "bg-white text-ink-soft hover:bg-page"
							}`}
						>
							{r}
						</button>
					))}
				</div>
				{range === "Custom" && (
					<span className="inline-flex items-center gap-2 text-sm">
						<input aria-label="From" type="date" value={custom.start} max={custom.end} onChange={(e) => setCustom((c) => ({ ...c, start: e.target.value }))} className="min-h-[44px] rounded-xl border border-line-strong bg-white px-3" />
						to
						<input aria-label="To" type="date" value={custom.end} min={custom.start} max={iso(new Date())} onChange={(e) => setCustom((c) => ({ ...c, end: e.target.value }))} className="min-h-[44px] rounded-xl border border-line-strong bg-white px-3" />
					</span>
				)}
					<button
						type="button"
						onClick={() => void exportReport()}
						className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-sm font-semibold"
					>
						<Icon name="download" size={16} strokeWidth={2} />
						Export
					</button>
			</PageHeader>

			<div className="flex flex-col gap-6 px-8 pb-12 pt-7">
				{waiting > 0 && (
					<Link
						to={dash("/orders")}
						className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[18px] bg-side-raised px-5 py-4 text-white"
					>
						<span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand text-brand-ink">
							<Icon name="clock" size={20} strokeWidth={2.2} />
						</span>
						<span className="flex flex-[1_1_280px] flex-col">
							<span className="text-base font-semibold">
								{waiting} {waiting === 1 ? "order is" : "orders are"} waiting for you
							</span>
							<span className="text-sm text-side-text">
								Accept or decline within 2 minutes of payment, or EasyEats will
								call the store.
							</span>
						</span>
						<span className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-brand-ink">
							Go to Transactions
							<Icon name="arrowRight" size={16} strokeWidth={2.4} />
						</span>
					</Link>
				)}

				<section
					aria-label="Key figures"
					className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-4"
				>
					<KpiCard
						label="Sales"
						value={rand(s.sales?.value)}
						caption="Excl. delivery & platform fees"
						accent="border-t-brand"
						footer={<Trend change={s.sales?.change} />}
					/>
					<KpiCard
						label="Order volume"
						value={Number(s.orderVolume?.value ?? 0).toLocaleString("en-ZA")}
						caption="Orders in this period"
						accent="border-t-st-accepted-accent"
						footer={<Trend change={s.orderVolume?.change} />}
					/>
					<KpiCard
						label="Avg. ticket size"
						value={rand(avg)}
						caption={`Target: R${TICKET_TARGET} · Incl. item tax`}
						accent="border-t-[#C9852B]"
						footer={avg > 0 && pctOfTarget < 100 ? <WarnChip text={`${pctOfTarget}% of target`} /> : <Trend change={s.ticketSize?.change} />}
					/>
					<KpiCard
						label="Cancelled orders"
						value={
							<>
								{Number(cancelled?.count ?? 0)}{" "}
								<span className="text-xl font-bold text-ink-muted">/ {Number(cancelled?.rate ?? 0).toFixed(1)}%</span>
							</>
						}
						caption="Of total orders this period"
						accent="border-t-st-declined-accent"
						footer={cancelled?.health ? <WarnChip text={String(cancelled.health).charAt(0) + String(cancelled.health).slice(1).toLowerCase()} /> : null}
					/>
				</section>

				<section
					aria-label="Trends"
					className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr_1fr]"
				>
					<SalesTrend data={data.sales} subtitle={subtitle} />
					<TicketGauge average={avg} />
					<Cancellations data={data.cancellations} />
				</section>

				<Heatmap grid={data.orders.heatmap} subtitle={subtitle} />
			</div>
		</>
	);
}
