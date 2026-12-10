import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { dash } from "../../integration/routes";
import Icon from "../../components/Icon";
import PageHeader from "../../components/PageHeader";
import Toast, { useToast } from "../../components/Toast";
import { useStore } from "../../components/StoreContext";
import { useAuth } from "../auth/AuthContext";
import { readPref, writePref } from "../../lib/format";
import CodeModal from "./CodeModal";
import DeclineModal from "./DeclineModal";
import OrderCard from "./OrderCard";
import OrdersTable, { type SortDir, type SortKey } from "./OrdersTable";
import Switch from "../../components/ui/Switch";
import { TABS } from "./status";
import TicketPanel from "./TicketPanel";
import type { OrderStatus } from "./types";
import { usePushAlerts } from "./usePushAlerts";
import { useOrders } from "./useOrders";
import { Pager, usePaged } from '../../components/ui/Pager';

type View = "cards" | "table";
const VIEWS = ["cards", "table"] as const;

export default function OrdersPage() {
	const { store } = useStore();
	const navigate = useNavigate();
	const { orders, loading, accept, decline, markReady, complete } = useOrders(
		store.id,
	);
	const toast = useToast();
	// FR-137: while the live Orders connection is healthy, the session must not idle out.
	const { keepAlive, can } = useAuth();
	useEffect(() => {
		keepAlive();
		const t = window.setInterval(keepAlive, 60_000);
		return () => window.clearInterval(t);
	}, [keepAlive]);

	const push = usePushAlerts(orders, loading);
	const [tab, setTab] = useState<OrderStatus | "all">("incoming");
	const [view, setViewState] = useState<View>(() =>
		readPref("orders.view", VIEWS, "cards"),
	);
	const [sortKey, setSortKey] = useState<SortKey>("id");
	const [sortDir, setSortDir] = useState<SortDir>("desc");
	const [ticketId, setTicketId] = useState<string | null>(null);
	const [declineId, setDeclineId] = useState<string | null>(null);
	const [codeId, setCodeId] = useState<string | null>(null);

	const setView = (v: View) => {
		setViewState(v);
		writePref("orders.view", v);
	};

	const counts = useMemo(() => {
		const c: Record<OrderStatus | "all", number> = {
			all: orders.length,
			incoming: 0,
			accepted: 0,
			ready: 0,
			completed: 0,
			declined: 0,
		};
		orders.forEach((o) => (c[o.status] += 1));
		return c;
	}, [orders]);

	const visible = useMemo(() => {
		const list = orders.filter((o) => tab === "all" || o.status === tab);
		const dir = sortDir === "asc" ? 1 : -1;
		return list.sort((a, b) =>
			sortKey === "total"
				? (a.total - b.total) * dir
				: (parseInt(a.id, 10) - parseInt(b.id, 10)) * dir,
		);
	}, [orders, tab, sortKey, sortDir]);
	const paged = usePaged(visible, `${tab}|${store.id}`);

	const onSort = (key: SortKey) => {
		if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
		else {
			setSortKey(key);
			setSortDir("desc");
		}
	};

	const ticketOrder = ticketId
		? orders.find((o) => o.id === ticketId)
		: undefined;

	const handlers = {
		onAccept: accept,
		onDecline: (id: string) => setDeclineId(id),
		onReady: (id: string) => {
			markReady(id);
			const o = orders.find((x) => x.id === id);
			toast.show(
				o?.handoff === "delivery"
					? "Order ready. The driver will show you their code"
					: "Order ready. We sent the customer their code on WhatsApp",
			);
		},
		// Opens the code check. Closing the order happens from there.
		onComplete: (id: string) => setCodeId(id),
	};

	const declineOrder = declineId ? orders.find((o) => o.id === declineId) : undefined;
	const codeOrder = codeId ? orders.find((o) => o.id === codeId) : undefined;
	const finish = () => {
		setCodeId(null);
		setTicketId(null); // closes the ticket when completing from it (MC FR-276)
		toast.show("Order marked as completed"); // MSG-ORD-001
	};

	return (
		<>
			<PageHeader
				title="Orders"
				description={
					can("orders.act")
						? "Accept or decline each paid order within 2 minutes. If you do not respond, we call the store, and the order is rejected automatically after 5 minutes."
						: "Every order for this store. You can look, but not change anything."
				}
				footer={
					<div
						role="tablist"
						data-tour="orders-tabs"
						aria-label="Order status"
						className="mt-1.5 flex flex-wrap gap-x-7 gap-y-1"
					>
						{[{ key: "all" as const, label: "All" }, ...TABS].map((t) => {
							const on = tab === t.key;
							const hot = t.key === "incoming" && counts.incoming > 0;
							return (
								<button
									key={t.key}
									type="button"
									role="tab"
									aria-selected={on}
									onClick={() => setTab(t.key)}
									className={`inline-flex min-h-[48px] items-center gap-2 border-b-[3px] bg-transparent px-0.5 text-[15px] font-semibold ${
										on
											? "border-brand text-ink"
											: "border-transparent text-ink-muted hover:text-ink"
									}`}
								>
									{t.label}
									<span
										className={`inline-flex h-[22px] min-w-[24px] items-center justify-center rounded-full px-[7px] text-xs font-bold ${
											hot
												? "bg-brand text-brand-ink"
												: "bg-line-soft text-ink-soft"
										}`}
									>
										{counts[t.key]}
									</span>
								</button>
							);
						})}
					</div>
				}
			>
				<span className="inline-flex items-center gap-2 rounded-full bg-good-tint px-3 py-1.5 text-[13px] font-semibold text-[#1F6B2F]">
					<span className="h-2 w-2 animate-pulseRing rounded-full bg-st-accepted-accent" />
					Live · connected
				</span>
				<span className="flex-1" />
			</PageHeader>

			<div className="px-8 pb-12 pt-6">
				<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
					<span className="text-sm font-semibold text-ink-muted">
						{visible.length} {visible.length === 1 ? "order" : "orders"}
					</span>
					<div className="flex flex-wrap items-center gap-4">
						<label className="inline-flex items-center gap-2 text-[13px] font-semibold text-ink-soft">
							Sort
							<select
								value={`${sortKey}:${sortDir}`}
								onChange={(e) => {
									const [k, d] = e.target.value.split(":");
									setSortKey(k as SortKey);
									setSortDir(d as SortDir);
								}}
								className="min-h-[44px] rounded-xl border border-line-strong bg-white px-3 text-sm font-semibold text-ink"
							>
								<option value="id:desc">Newest first</option>
								<option value="id:asc">Oldest first</option>
								<option value="total:desc">Highest total</option>
								<option value="total:asc">Lowest total</option>
							</select>
						</label>
						{push.supported && (
							<label data-tour="orders-push" className="inline-flex items-center gap-2 text-[13px] font-semibold text-ink-soft" title={push.blocked ? "Notifications are blocked for this site in your browser settings." : undefined}>
								Push alerts
								<Switch checked={push.on} onChange={push.set} label="Push alerts for new orders" disabled={push.blocked} />
							</label>
						)}
					</div>
					<div
						role="group"
						aria-label="Layout"
						className="inline-flex gap-1 rounded-[14px] border border-line-strong bg-white p-1"
					>
						{(
							[
								["cards", "Cards", "grid"],
								["table", "Table", "rows"],
							] as const
						).map(([k, label, icon]) => (
							<button
								key={k}
								type="button"
								aria-pressed={view === k}
								onClick={() => setView(k)}
								className={`inline-flex min-h-[40px] items-center gap-2 rounded-[10px] px-3.5 text-sm font-semibold ${
									view === k ? "bg-side-raised text-white" : "text-ink-soft"
								}`}
							>
								<Icon name={icon} size={16} strokeWidth={2} />
								{label}
							</button>
						))}
					</div>
				</div>

				{loading ? (
					<p className="text-sm text-ink-muted">Loading orders…</p>
				) : visible.length === 0 ? (
					<div className="flex flex-col items-center gap-2 rounded-[20px] border border-dashed border-[#D9D1C5] bg-white px-6 py-[72px] text-center">
						<span className="font-heading text-xl font-normal">
							No orders here yet
						</span>
						<span className="text-sm text-ink-muted">
							New orders for this store appear instantly. You do not need to
							refresh.
						</span>
					</div>
				) : view === "cards" ? (
					<div className="grid items-start grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-4">
						{paged.shown.map((o) => (
							<OrderCard
								key={o.id}
								order={o}
								storeName={store.name}
								onOpen={setTicketId}
								{...handlers}
							/>
						))}
					</div>
				) : (
					<OrdersTable
						orders={paged.shown}
						sortKey={sortKey}
						sortDir={sortDir}
						onSort={onSort}
						onOpen={setTicketId}
						{...handlers}
					/>
				)}
				{visible.length > 0 && <Pager page={paged.page} pageSize={paged.size} total={paged.total} noun="orders" onPage={paged.setPage} />}
			</div>

			{ticketOrder && (
				<TicketPanel
					order={ticketOrder}
					storeName={store.name}
					onClose={() => setTicketId(null)}
					onOpen={setTicketId}
					{...handlers}
				/>
			)}
			{declineOrder && (
				<DeclineModal
					order={declineOrder}
					storeName={store.name}
					onClose={() => {
						setDeclineId(null);
						setTicketId(null);
					}}
					onDecline={(reason) => decline(declineOrder.id, reason)}
					onOpenMenu={() => navigate(dash("/menu"))}
				/>
			)}
			{codeOrder && (
				<CodeModal
					order={codeOrder}
					onClose={() => setCodeId(null)}
					onVerify={async (code) => {
						const ok = await complete(codeOrder.id, code);
						if (ok) finish();
						return ok;
					}}
					onManual={async () => {
						await complete(codeOrder.id);
						finish();
					}}
				/>
			)}
			<Toast message={toast.message} />
		</>
	);
}
