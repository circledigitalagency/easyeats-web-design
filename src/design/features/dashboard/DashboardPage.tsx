import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../../components/StoreContext";
import Icon from "../../components/Icon";
import PageHeader from "../../components/PageHeader";
import { ordersApi } from "../orders/api";
import AnalyticsPanel, { type Section } from "./AnalyticsPanel";
import KpiCard, { Trend, WarnChip } from "./KpiCard";
import { RANGES, TICKET_TARGET, type Range } from "./data";
import { rand } from "./format";
import type { DashboardParams } from "./types";
import { useDashboard } from "./useDashboard";
import { dash } from '../../integration/routes';
import { useAuth } from "../auth/AuthContext";
import { exportAnalyticsCSV, exportAnalyticsPDF } from "../../../lib/exportAnalytics";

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

/** More cancellations than last period is the bad direction, so it is the one drawn as a warning. */
function CancelTrend({ change }: { change?: number }) {
	if (change === undefined || change === null || Number.isNaN(Number(change)) || Number(change) === 0) return null;
	const n = Number(change);
	const text = `${Math.abs(n).toFixed(1).replace(/\.0$/, "")}% vs prev. period`;
	if (n > 0) return <WarnChip text={`Up ${text}`} />;
	return <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-good">Down {text}</span>;
}

/** AMBER and RED from their endpoint, with GREEN shown as healthy. */
function HealthChip({ health }: { health: string }) {
	const h = health.toUpperCase();
	const [text, cls] = h === "RED" ? ["Critical", "bg-st-declined-bg text-st-declined-fg"] : h === "AMBER" ? ["Watch", "bg-warn-tint text-warn-fg"] : ["Healthy", "bg-st-accepted-bg text-st-accepted-fg"];
	return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold normal-case tracking-normal ${cls}`}>{text}</span>;
}

export default function DashboardPage() {
	const [range, setRange] = useState<Range>("Last 7 days");
	const [custom, setCustom] = useState({ start: iso(daysAgo(13)), end: iso(new Date()) });
	const { store } = useStore();
	const params = useMemo(() => paramsFor(range, custom, store?.id), [range, custom, store?.id]);
	const { data, loading, failed, updatedAt } = useDashboard(params);
	const [waiting, setWaiting] = useState(0);
	const [open, setOpen] = useState<Section>("sales");
	const [target, setTarget] = useState<number>(() => {
		try {
			return Number(localStorage.getItem("ee-ticket-target")) || TICKET_TARGET;
		} catch {
			return TICKET_TARGET;
		}
	});
	const [editingTarget, setEditingTarget] = useState(false);
	function saveTarget(n: number) {
		if (n > 0) {
			setTarget(n);
			try {
				localStorage.setItem("ee-ticket-target", String(n));
			} catch {
				/* the target just resets next visit */
			}
		}
		setEditingTarget(false);
	}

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

	const { user } = useAuth();
	const { stores } = useStore();
	const [menu, setMenu] = useState(false);

	/** Their export code (src/lib/exportAnalytics.js) builds the CSV and the PDF, so the files match the ones their dashboard makes. */
	function exportFile(kind: "csv" | "pdf") {
		setMenu(false);
		const days = params.startDate && params.endDate ? Math.max(1, Math.round((+new Date(params.endDate) - +new Date(params.startDate)) / 86_400_000) + 1) : params.days;
		const input = {
			summary: data.summary,
			salesData: data.sales,
			ordersData: data.orders,
			ticketData: data.ticket,
			cancelData: data.cancellations,
			promoData: data.promo,
			franchises: stores.map((x) => ({ id: x.id, name: x.name, brandName: x.name })),
			selectedStores: store ? [store.id] : [],
			selectedDays: days,
			customRange: params.startDate && params.endDate ? { start: params.startDate, end: params.endDate } : null,
			ticketTarget: target,
			selectedPromotion: null,
			user: { name: user ? `${user.firstName} ${user.surname}`.trim() : undefined, email: user?.email, franchiseName: store?.name, storeName: store?.name },
			effectiveRole: ({ owner: "STOREOWNER", manager: "STOREMANAGER", admin: "ADMINISTRATOR", sales: "STORESALES" } as Record<string, string>)[user?.role ?? ""] ?? "STOREOWNER",
		};
		if (kind === "csv") exportAnalyticsCSV(input);
		else exportAnalyticsPDF(input);
	}

	const s = data.summary;
	const avg = Number(s.ticketSize?.value ?? data.ticket.avgTicketSize ?? 0);
	const pctOfTarget = Math.round((avg / target) * 100);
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
				<div className="relative">
					<button
						type="button"
						aria-haspopup="menu"
						aria-expanded={menu}
						onClick={() => setMenu((v) => !v)}
						className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-sm font-semibold"
					>
						<Icon name="download" size={16} strokeWidth={2} />
						Export
					</button>
					{menu && (
						<div role="menu" className="absolute right-0 top-full z-20 mt-1 w-44 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-card">
							{(["csv", "pdf"] as const).map((k) => (
								<button key={k} type="button" role="menuitem" onClick={() => exportFile(k)} className="flex min-h-[44px] w-full items-center gap-2 bg-transparent px-4 text-left text-sm font-semibold hover:bg-page">
									<Icon name="download" size={14} strokeWidth={2} />
									Export {k.toUpperCase()}
								</button>
							))}
						</div>
					)}
				</div>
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
					className="grid grid-cols-[repeat(auto-fit,minmax(196px,1fr))] gap-4"
				>
					<KpiCard
						label="Sales"
						selected={open === "sales"}
						onSelect={() => setOpen("sales")}
						value={rand(s.sales?.value)}
						caption="Excl. delivery & platform fees"
						accent="border-t-brand"
						spark={(data.sales.dailyTrend ?? []).map((r) => r.sales)}
						footer={<Trend change={s.sales?.change} />}
					/>
					<KpiCard
						label="Order volume"
						selected={open === "orders"}
						onSelect={() => setOpen("orders")}
						value={Number(s.orderVolume?.value ?? 0).toLocaleString("en-ZA")}
						caption="Orders in this period"
						accent="border-t-st-accepted-accent"
						spark={(data.orders.dailyVolume ?? []).map((r) => r.count)}
						footer={<Trend change={s.orderVolume?.change} />}
					/>
					<KpiCard
						label="Ticket size"
						selected={open === "ticket"}
						onSelect={() => setOpen("ticket")}
						value={rand(avg)}
						caption="Incl. item tax"
						accent="border-t-[#C9852B]"
						sparkColour="#C9852B"
						spark={(data.ticket.dailyTrend ?? []).map((r) => r.avg)}
						extra={
							<span className="flex flex-col gap-1.5" onClick={(e) => e.stopPropagation()}>
								<span className="flex items-center justify-between gap-2 text-[13px] text-ink-muted">
									{editingTarget ? (
										<form
											className="inline-flex items-center gap-1.5"
											onSubmit={(e) => {
												e.preventDefault();
												saveTarget(Number(new FormData(e.currentTarget).get("target")));
											}}
										>
											Target: R
											<input name="target" type="number" min={1} defaultValue={target} autoFocus aria-label="Ticket size target in rand" className="w-20 rounded-lg border border-line-strong bg-white px-2 py-1 text-sm" />
											<button type="submit" className="rounded-lg bg-brand px-2 py-1 text-xs font-bold text-brand-ink">Save</button>
										</form>
									) : (
										<span className="inline-flex items-center gap-1.5">
											Target: R{target}
											<button type="button" aria-label="Change the ticket size target" onClick={() => setEditingTarget(true)} className="inline-flex bg-transparent p-0.5 text-ink-muted hover:text-ink">
												<Icon name="edit" size={13} strokeWidth={2.2} />
											</button>
										</span>
									)}
									<span className="font-bold text-ink-soft">{avg > 0 ? `${pctOfTarget}%` : "—"}</span>
								</span>
								<span className="h-2 overflow-hidden rounded-full bg-line-soft">
									<span className={`block h-2 rounded-full ${pctOfTarget >= 100 ? "bg-good" : "bg-st-incoming-accent"}`} style={{ width: `${Math.min(100, pctOfTarget || 0)}%` }} />
								</span>
							</span>
						}
						footer={<Trend change={s.ticketSize?.change} />}
					/>
					<KpiCard
						label="Cancelled orders"
						selected={open === "cancelled"}
						onSelect={() => setOpen("cancelled")}
						badge={cancelled?.health ? <HealthChip health={String(cancelled.health)} /> : undefined}
						value={
							<>
								{Number(cancelled?.count ?? 0)}{" "}
								<span className="text-xl font-bold text-ink-muted">/ {Number(cancelled?.rate ?? 0).toFixed(1)}%</span>
							</>
						}
						caption="Of total orders this period"
						accent="border-t-st-declined-accent"
						sparkColour="#D0342C"
						spark={(data.cancellations.rateTrend ?? []).map((r) => r.rate)}
						footer={<CancelTrend change={cancelled?.change} />}
					/>
					<KpiCard
						label="Promo ROI"
						selected={open === "promo"}
						onSelect={() => setOpen("promo")}
						badge={
							<span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold normal-case tracking-normal ${Number(data.promo.overallRoi ?? 0) < 0 ? "bg-st-declined-bg text-st-declined-fg" : (data.promo.promotions?.length ?? 0) > 0 ? "bg-st-accepted-bg text-st-accepted-fg" : "bg-st-completed-bg text-st-completed-fg"}`}>
								{Number(data.promo.overallRoi ?? 0) < 0 ? "Review" : (data.promo.promotions?.length ?? 0) > 0 ? "Active" : "No data"}
							</span>
						}
						value={data.promo.promotions?.length ? `${Math.round(Number(data.promo.overallRoi ?? 0))}%` : "—"}
						caption={`Rev: ${rand(data.promo.totalRevenue)}`}
						accent="border-t-[#8B5CF6]"
					/>
				</section>

				<AnalyticsPanel
					section={open}
					data={data}
					subtitle={subtitle}
					avg={avg}
					target={target}
					totalOrders={Number(s.orderVolume?.value ?? 0)}
					stores={stores}
					params={params}
				/>
				</div>
		</>
	);
}
