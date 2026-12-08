import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Toast, { useToast } from "../../components/Toast";
import Button from "../../components/ui/Button";
import Notice from "../../components/ui/Notice";
import { dayLabel, rands2 } from "../reports/calc";
import { Loading, Section } from "../reports/parts";
import { useReport } from "../reports/useReport";
import { useStore } from "../../components/StoreContext";
import { paymentsApi } from "./api";
import { Fact } from "./parts";
import { CYCLE_ORDER, CYCLES, type Banking, type PayoutCycle } from "./types";
import { dash } from '../../integration/routes';

/** Where your money goes, and how often. */
export default function BankingTab() {
	const storeId = useStore().store?.id ?? "";
	const { data, failed, retry } = useReport(
		() => paymentsApi.banking(storeId),
		`banking-${storeId}`,
	);
	const [b, setB] = useState<Banking | null>(null);
	const [pick, setPick] = useState<PayoutCycle | null>("weekly");
	const [busy, setBusy] = useState(false);
	const [fail, setFail] = useState(false);
	const toast = useToast();

	useEffect(() => {
		if (data) (setB(data), setPick(data.pending?.cycle ?? data.cycle));
	}, [data]);
	if (!b) return <Loading failed={failed} retry={retry} />;

	const a = b.account;
	const baseline = b.pending?.cycle ?? b.cycle;
	const dirty = pick !== null && pick !== baseline;
	const info = pick ? CYCLES[pick] : null;

	async function save() {
		if (!b) return;
		setBusy(true);
		setFail(false);
		try {
			if (pick === null) return;
			if (b.cycle === null) {
				const next = await paymentsApi.scheduleCycle(storeId, pick);
				setB(next);
				toast.show(`Your payouts are set to ${CYCLES[pick].label.toLowerCase()}.`);
			} else if (pick === b.cycle) {
				const next = await paymentsApi.cancelCycleChange(storeId);
				setB(next);
				toast.show(
					`The change is cancelled. You stay on ${CYCLES[b.cycle].label.toLowerCase()} payouts.`,
				);
			} else {
				const next = await paymentsApi.scheduleCycle(storeId, pick);
				setB(next);
				toast.show(
					`Your payouts will switch to ${CYCLES[pick].label.toLowerCase()} on ${dayLabel(next.pending!.effective)}.`,
				);
			}
		} catch {
			setFail(true);
		} finally {
			setBusy(false);
		}
	}
	async function cancelPending() {
		setBusy(true);
		try {
			const next = await paymentsApi.cancelCycleChange(storeId);
			setB(next);
			setPick(next.cycle);
			if (next.cycle) toast.show(`The change is cancelled. You stay on ${CYCLES[next.cycle].label.toLowerCase()} payouts.`);
		} catch {
			setFail(true);
		} finally {
			setBusy(false);
		}
	}

	return (
		<>
			<Section>
				<div className="grid gap-3 md:grid-cols-3">
					<div className="flex min-w-0 flex-col gap-2 rounded-2xl border border-line p-5">
						<span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
							Primary account
						</span>
						<span className="font-sans text-2xl font-extrabold leading-tight tracking-tight">
							{a.bankName}
						</span>
						<span className="text-sm tabular-nums text-ink-muted">
							•••• {a.accountLast4}
						</span>
					</div>
					<div className="flex min-w-0 flex-col gap-2 rounded-2xl border border-line p-5">
						<span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
							Last payout
						</span>
						<span className="font-sans text-2xl font-extrabold leading-tight tracking-tight tabular-nums">
							{b.lastPayout ? rands2(b.lastPayout.cents) : "—"}
						</span>
						<span className="text-sm text-ink-muted">
							{b.lastPayout ? dayLabel(b.lastPayout.date) : "No payout yet"}
						</span>
					</div>
					<div className="flex min-w-0 flex-col gap-2 rounded-2xl bg-[#2E241C] p-5 text-[#F5EEE6]">
						<span className="text-xs font-bold uppercase tracking-wider text-[#A89F94]">
							Next expected
						</span>
						<span
							data-testid="next-payout"
							className="font-sans text-2xl font-extrabold leading-tight tracking-tight tabular-nums"
						>
							{rands2(b.nextPayout.cents)}
						</span>
						<span className="text-sm text-side-text">
							Scheduled {dayLabel(b.nextPayout.date)}
						</span>
					</div>
				</div>
			</Section>

			<Section
				title="Bank account"
				hint="Where your payouts are sent."
				aside={
					<span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F4E8] px-3 py-1 text-sm font-bold text-st-accepted-fg">
						<svg
							aria-hidden="true"
							width="16"
							height="16"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2.4"
							strokeLinecap="round"
							strokeLinejoin="round"
						>
							<path d="M5 12.5l4.5 4.5L19 7.5" />
						</svg>
						Verified
					</span>
				}
			>
				<div className="flex flex-wrap items-start gap-x-8 gap-y-4">
					<div className="flex min-w-[200px] flex-1 items-center gap-3">
						<span
							aria-hidden="true"
							className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-brand-tint text-brand-deep"
						>
							<svg
								width="24"
								height="24"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.8"
								strokeLinecap="round"
								strokeLinejoin="round"
							>
								<path d="M3 10l9-6 9 6" />
								<path d="M4 10h16" />
								<path d="M6 10v8M10 10v8M14 10v8M18 10v8" />
								<path d="M3.5 20.5h17" />
							</svg>
						</span>
						<div>
							<p className="m-0 text-lg font-bold">{a.bankName}</p>
							<p className="m-0 text-sm text-ink-muted">{a.country}</p>
						</div>
					</div>
					<dl className="m-0 grid flex-2 grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
						<Fact label="Account number">•••• {a.accountLast4}</Fact>
						<Fact label="Branch code">{a.branchCode}</Fact>
						<Fact label="Account type">{a.accountType}</Fact>
					</dl>
				</div>
				<p className="m-0 text-[13px] text-ink-muted">
					Confirmed with a micro-deposit on {dayLabel(a.verifiedOn)}. To change
					this account,{" "}
					<Link to={dash("/cases")} className="font-bold text-brand-deep underline">
						contact Support
					</Link>
					.
				</p>
			</Section>

			<Section title="Payout schedule" hint="How often you are paid.">
				{b.pending && (
					<div
						role="status"
						className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[14px] bg-warn-tint px-4 py-2 text-sm font-medium text-st-incoming-fg"
					>
						<span>
							<b>
								A change to {CYCLES[b.pending.cycle].label.toLowerCase()} is
								scheduled.
							</b>{" "}
							It starts on {dayLabel(b.pending.effective)}. Until then you stay
							on {b.cycle ? CYCLES[b.cycle].label.toLowerCase() : 'your current schedule'}.
						</span>
						<button
							type="button"
							onClick={() => void cancelPending()}
							disabled={busy}
							className="min-h-[44px] text-sm font-bold underline"
						>
							Cancel the change
						</button>
					</div>
				)}
				{b.cycle === null && (
					<Notice tone="info">You have not chosen a payout schedule yet. Pick how often you want to be paid and save it.</Notice>
				)}
				<div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
					<div>
						<div
							role="radiogroup"
							aria-label="Payout cycle"
							className="overflow-hidden rounded-2xl border border-line"
						>
							{CYCLE_ORDER.map((c) => {
								const tag =
									c === b.cycle
										? "Current"
										: c === b.pending?.cycle
											? "Scheduled"
											: null;
								return (
									<label
										key={c}
										className={`flex min-h-[64px] cursor-pointer items-center gap-3.5 border-t border-line-soft px-4 py-3 first:border-t-0 ${pick === c ? "bg-brand-tint" : "hover:bg-[#FBF9F6]"}`}
									>
										<input
											type="radio"
											name="cycle"
											value={c}
											checked={pick === c}
											onChange={() => setPick(c)}
											className="h-[22px] w-[22px] accent-brand"
										/>
										<span className="min-w-0 flex-1">
											<span className="block text-[15px] font-bold">
												{CYCLES[c].label}
											</span>
											<span className="block text-[13px] text-ink-muted">
												{CYCLES[c].blurb}
											</span>
										</span>
										{tag && (
											<span
												className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${tag === "Current" ? "bg-st-accepted-bg text-st-accepted-fg" : "bg-[#FEF0D3] text-st-incoming-fg"}`}
											>
												{tag}
											</span>
										)}
									</label>
								);
							})}
						</div>
						{fail && (
							<div className="mt-3">
								<Notice>We could not save that. Please try again.</Notice>
							</div>
						)}
						{dirty && (
							<div className="mt-4 flex flex-wrap items-center gap-3">
								<Button
									className="w-auto!"
									onClick={() => void save()}
									disabled={busy}
								>
									{busy
										? "Saving…"
										: b.cycle === null
											? "Save payout schedule"
											: pick === b.cycle
												? `Keep ${CYCLES[b.cycle].label.toLowerCase()} payouts`
												: "Schedule change"}
								</Button>
								<Button
									variant="secondary"
									className="w-auto!"
									onClick={() => setPick(baseline)}
								>
									Cancel
								</Button>
							</div>
						)}
						{dirty && b.cycle !== null && pick !== b.cycle && (
							<p className="m-0 mt-2 text-[13px] text-ink-muted">
								A change starts when the current period ends, so no payout is
								missed or paid twice.
							</p>
						)}
					</div>

					<div aria-live="polite">
						{info ? (
						<>
						<h3 className="m-0 mb-3 font-display text-lg font-normal tracking-tight">
							What {info.label.toLowerCase()} means
						</h3>
						<dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-4">
							<Fact label="Gateway rate">{info.ratePct}% of each order</Fact>
							<Fact label="Covers">{info.window}</Fact>
							<Fact label="Paid">{info.frequency}</Fact>
							<Fact label="Minimum payout">{info.minimum}</Fact>
						</dl>
						</>
						) : (
							<p className="m-0 text-sm text-ink-muted">Choose a schedule to see what it means.</p>
						)}
						<p className="m-0 mt-4 text-[13px] text-ink-muted">
							We email you when your payout cycle changes and whenever a payout
							is processed.
						</p>
					</div>
				</div>
			</Section>
			<Toast message={toast.message} side="left" />
		</>
	);
}
