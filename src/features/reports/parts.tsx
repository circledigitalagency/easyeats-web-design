import type { ReactNode } from "react";
import Notice from "../../components/ui/Notice";

export const ACTION =
	"inline-flex min-h-[44px] items-center rounded-[10px] border border-[#D9D1C5] bg-white px-3.5 text-[13px] font-bold hover:bg-page";

/** `hint` is one line under the title. Giving it also switches the title to the bolder display style. */
export function Section({
	title,
	hint,
	aside,
	children,
}: {
	title?: string;
	hint?: string;
	aside?: ReactNode;
	children: ReactNode;
}) {
	return (
		<section
			aria-label={title ?? "Summary"}
			className="flex flex-col gap-4 border-t border-line px-6 py-5 first:border-t-0"
		>
			{(title || aside) && (
				<div
					className={`flex flex-wrap items-center gap-3 ${title ? "justify-between" : "justify-end"}`}
				>
					{title && (
						<div className="flex min-w-0 flex-col gap-0.5">
							<h2 className="m-0 flex items-center gap-2.5 font-heading text-[18px] font-extrabold leading-tight tracking-tight">
								<span
									aria-hidden="true"
									className="h-3 w-3 flex-none rounded-full bg-brand"
								/>
								{title}
							</h2>
						</div>
					)}
					{aside}
				</div>
			)}
			{children}
		</section>
	);
}

/** A flat tile for one headline number. `note` sits beside it, `children` underneath. */
export function Kpi({
	label,
	value,
	testId,
	note,
	children,
}: {
	label: string;
	value: string;
	testId?: string;
	note?: string;
	children?: ReactNode;
}) {
	return (
		<div className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-line p-4">
			<span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
				{label}
			</span>
			<div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
				<span
					data-testid={testId}
					className="font-sans text-[34px] font-extrabold leading-none tracking-tight tabular-nums"
				>
					{value}
				</span>
				{note && <span className="text-[13px] text-ink-muted">{note}</span>}
			</div>
			{children}
		</div>
	);
}

export function Loading({
	failed,
	retry,
}: {
	failed: boolean;
	retry: () => void;
}) {
	return failed ? (
		<div className="px-6 py-8">
			<Notice>
				We could not load this report.{" "}
				<button type="button" onClick={retry} className="font-bold underline">
					Try again
				</button>
			</Notice>
		</div>
	) : (
		<p className="m-0 px-6 py-16 text-center text-sm text-ink-muted">
			Loading…
		</p>
	);
}

/** Opens and closes a block, keeping the page short until you ask for more. */
export function Reveal({
	openLabel,
	closeLabel,
	children,
}: {
	openLabel: string;
	closeLabel: string;
	children: ReactNode;
}) {
	return (
		<details className="group">
			<summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1 text-sm font-bold text-brand-deep hover:underline [&::-webkit-details-marker]:hidden">
				<span className="group-open:hidden">{openLabel} ▾</span>
				<span className="hidden group-open:inline">{closeLabel} ▴</span>
			</summary>
			<div className="mt-2">{children}</div>
		</details>
	);
}

export function StatusChip({
	label,
	bg,
	fg,
	icon,
}: {
	label: string;
	bg: string;
	fg: string;
	icon: string;
}) {
	return (
		<span
			className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-bold"
			style={{ backgroundColor: bg, color: fg }}
		>
			<svg
				width="14"
				height="14"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.4"
				strokeLinecap="round"
				strokeLinejoin="round"
				aria-hidden="true"
			>
				<path d={icon} />
			</svg>
			{label}
		</span>
	);
}

export type SortDir = "asc" | "desc";
export function SortHead({
	label,
	active,
	dir,
	onSort,
	align = "left",
}: {
	label: string;
	active: boolean;
	dir: SortDir;
	onSort?: () => void;
	align?: "left" | "right";
}) {
	const cls = `px-3 py-2 text-xs font-bold uppercase tracking-wide text-ink-muted ${align === "right" ? "text-right" : "text-left"}`;
	return (
		<th
			scope="col"
			aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
			className={cls}
		>
			{onSort ? (
				<button
					type="button"
					onClick={onSort}
					className="min-h-[32px] font-bold uppercase tracking-wide hover:text-ink"
				>
					{label} {active ? (dir === "asc" ? "↑" : "↓") : ""}
				</button>
			) : (
				label
			)}
		</th>
	);
}

/** A pill switch for choosing one of a few views of the same data. */
export function Segmented<T extends string>({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: T;
	options: [T, string][];
	onChange: (v: T) => void;
}) {
	return (
		<div
			role="group"
			aria-label={label}
			className="inline-flex gap-0.5 rounded-xl bg-[#EDE7DD] p-1"
		>
			{options.map(([k, text]) => (
				<button
					key={k}
					type="button"
					aria-pressed={value === k}
					onClick={() => onChange(k)}
					className={`min-h-[36px] rounded-lg px-3.5 text-[13px] font-semibold ${value === k ? "bg-white text-ink shadow-sm" : "text-ink-soft hover:text-ink"}`}
				>
					{text}
				</button>
			))}
		</div>
	);
}

/** Arrow and words, never colour alone (FR-404). `goodWhenUp` is false for things like minutes, where down is good. */
export function Delta({
	value,
	unit,
	goodWhenUp = true,
	suffix = "vs last month",
}: {
	value: number;
	unit: string;
	goodWhenUp?: boolean;
	suffix?: string;
}) {
	const flat = Math.abs(value) < 0.05;
	const up = value > 0;
	const good = flat ? null : up === goodWhenUp;
	const color =
		good === null
			? "text-ink-muted"
			: good
				? "text-[#1F7A3A]"
				: "text-[#C62828]";
	const shown =
		Math.abs(value) >= 10 || Number.isInteger(value)
			? Math.round(Math.abs(value))
			: Math.abs(value).toFixed(1);
	return (
		<span className={`text-[13px] font-semibold ${color}`}>
			{flat ? "— no change" : `${up ? "▲" : "▼"} ${shown}${unit}`}{" "}
			<span className="font-normal text-ink-muted">{suffix}</span>
		</span>
	);
}
