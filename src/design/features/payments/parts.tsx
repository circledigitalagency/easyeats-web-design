import type { ReactNode } from "react";

export function Figure({
	label,
	value,
	tone,
	big,
}: {
	label: string;
	value: string;
	tone?: string;
	big?: boolean;
}) {
	return (
		<div>
			<div className="text-[13px] text-ink-soft">{label}</div>
			<div
				className={`font-sans font-bold tabular-nums ${big ? "text-4xl leading-tight" : "text-xl"}`}
				style={tone ? { color: tone } : undefined}
			>
				{value}
			</div>
		</div>
	);
}

export const Op = ({ children }: { children: string }) => (
	<span aria-hidden="true" className="text-2xl text-ink-muted">
		{children}
	</span>
);

export const FIELD =
	"min-h-[44px] rounded-xl border border-line-strong bg-white px-3 text-sm font-medium";

/** A flat label and value pair for short facts. */
export function Fact({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-0.5">
			<dt className="text-xs font-bold uppercase tracking-wider text-ink-muted">
				{label}
			</dt>
			<dd className="m-0 text-[15px] font-semibold">{children}</dd>
		</div>
	);
}

export interface HeroStat {
	label: string;
	value: string;
	tone?: string;
}

/** The big dark balance panel at the top of a tab: one amount, what it is, and the numbers that make it up. */
export function BalanceHero({
	label,
	chip,
	amount,
	amountTestId,
	sub,
	progress,
	stats,
}: {
	label: string;
	chip?: { text: string; dot: string };
	amount: string;
	amountTestId?: string;
	sub?: string;
	progress?: { pct: number; text: string };
	stats?: HeroStat[];
}) {
	return (
		<div className="flex flex-col gap-6 rounded-2xl border border-line p-6 text-[#F5EEE6] sm:p-7">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<p className="m-0 text-sm font-medium text-black">{label}</p>
				{chip && (
					<span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-black">
						<span
							aria-hidden="true"
							className="h-2 w-2 rounded-full"
							style={{ backgroundColor: chip.dot }}
						/>
						{chip.text}
					</span>
				)}
			</div>
			<div>
				<p
					data-testid={amountTestId}
					className="m-0 font-sans text-[44px] text-ink font-extrabold leading-none tracking-tight tabular-nums sm:text-[56px]"
				>
					{amount}
				</p>
				{sub && <p className="m-0 mt-2 text-sm text-site-soft">{sub}</p>}
			</div>
			{progress && (
				<div className="flex flex-col gap-2">
					<div
						role="progressbar"
						aria-label={progress.text}
						aria-valuemin={0}
						aria-valuemax={100}
						aria-valuenow={Math.round(progress.pct)}
						className="h-1.5 overflow-hidden rounded-full bg-black/5"
					>
						<div
							className="h-full rounded-full bg-brand"
							style={{ width: `${progress.pct}%` }}
						/>
					</div>
					<span className="text-xs font-semibold text-[#5e5b57]">
						{progress.text}
					</span>
				</div>
			)}
			{stats && (
				<dl className="m-0 flex flex-wrap items-end gap-x-7 gap-y-4 border-t border-white/10 pt-5">
					{stats.map((st, i) => (
						<div key={st.label} className="flex items-end gap-7">
							{i > 0 && (
								<span
									aria-hidden="true"
									className="pb-0.5 text-2xl leading-none text-side-border"
								>
									{i === stats.length - 1 ? "=" : "−"}
								</span>
							)}
							<div className="flex flex-col gap-0.5">
								<dt className="text-xs font-bold uppercase tracking-wider text-side-text">
									{st.label}
								</dt>
								<dd
									className="m-0 font-sans text-xl font-bold tabular-nums"
									style={st.tone ? { color: st.tone } : undefined}
								>
									{st.value}
								</dd>
							</div>
						</div>
					))}
				</dl>
			)}
		</div>
	);
}

/** Which page numbers to show: the first, the last, and the ones around the current page, with gaps marked. */
export function pageList(page: number, pages: number): (number | "gap")[] {
	const keep = new Set(
		[1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages),
	);
	const out: (number | "gap")[] = [];
	[...keep]
		.sort((a, b) => a - b)
		.forEach((n, i, all) => {
			if (i > 0 && n - all[i - 1] > 1) out.push("gap");
			out.push(n);
		});
	return out;
}

const PAGE_BTN =
	"inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] px-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40";

/** Previous, numbered pages and Next, with a line saying which rows are on show. */
export function Pager({
	page,
	pageSize,
	total,
	noun,
	onPage,
}: {
	page: number;
	pageSize: number;
	total: number;
	noun: string;
	onPage: (n: number) => void;
}) {
	const pages = Math.max(1, Math.ceil(total / pageSize));
	const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
	const to = Math.min(total, page * pageSize);
	return (
		<div className="flex flex-wrap items-center justify-between gap-3">
			<p className="m-0 text-[13px] text-ink-muted" aria-live="polite">
				Showing {from}–{to} of {total} {noun}
			</p>
			{pages > 1 && (
				<nav aria-label="Pages" className="flex flex-wrap items-center gap-1">
					<button
						type="button"
						onClick={() => onPage(page - 1)}
						disabled={page === 1}
						className={`${PAGE_BTN} border border-[#D9D1C5] bg-white hover:bg-page`}
					>
						Previous
					</button>
					{pageList(page, pages).map((n, i) =>
						n === "gap" ? (
							<span
								key={`g${i}`}
								aria-hidden="true"
								className="px-1 text-ink-muted"
							>
								…
							</span>
						) : (
							<button
								key={n}
								type="button"
								onClick={() => onPage(n)}
								aria-label={`Page ${n}`}
								aria-current={n === page ? "page" : undefined}
								className={`${PAGE_BTN} ${n === page ? "bg-[#2E241C] text-white" : "hover:bg-page"}`}
							>
								{n}
							</button>
						),
					)}
					<button
						type="button"
						onClick={() => onPage(page + 1)}
						disabled={page === pages}
						className={`${PAGE_BTN} border border-[#D9D1C5] bg-white hover:bg-page`}
					>
						Next
					</button>
				</nav>
			)}
		</div>
	);
}
