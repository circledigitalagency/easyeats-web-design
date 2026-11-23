import { useMemo, useState } from "react";
import { reportsApi } from "./api";
import {
	csv,
	downloadText,
	n,
	retentionSummary,
	rowRate,
	rowTrend,
	STATUS_STYLE,
} from "./calc";
import {
	ACTION,
	Delta,
	Loading,
	Reveal,
	Section,
	Segmented,
	SortHead,
	StatusChip,
	type SortDir,
} from "./parts";
import { RETENTION_TARGET, type Range, type Segment } from "./types";
import { useReport } from "./useReport";

const BADGE = {
	Excellent: { bg: "#DCFCE7", fg: "#166534", icon: STATUS_STYLE.Paid.icon },
	"Getting there": { bg: "#FEF0D3", fg: "#7A3E06", icon: "M6 12h12" },
	"Needs attention": {
		bg: "#FDECEA",
		fg: "#8F1F18",
		icon: "M12 8v5M12 16.5v.01",
	},
} as const;
const SEGMENTS: [Segment, string][] = [
	["all", "All returning"],
	["promo", "With promotion"],
	["full", "At full price"],
];
const COUNT_LABEL: Record<Segment, string> = {
	all: "Came back",
	promo: "Came back with a promotion",
	full: "Came back at full price",
};
const PROMO = "#F28C28";
const FULL = "#3E9B4F";

export default function RetentionTab({
	ids,
	range,
	onCohorts,
}: {
	ids: string[];
	range: Range;
	onCohorts: () => void;
}) {
	const { data, failed, retry } = useReport(
		() => reportsApi.retention(ids, range),
		`${ids.join()}|${range}`,
	);
	const [seg, setSeg] = useState<Segment>("all");
	const [hidden, setHidden] = useState<"promo" | "full" | null>(null);
	const [sort, setSort] = useState<{
		key: "name" | "rate" | "customers" | "trend";
		dir: SortDir;
	}>({ key: "rate", dir: "desc" });
	const s = useMemo(
		() => (data ? retentionSummary(data.rows, seg) : null),
		[data, seg],
	);
	const rows = useMemo(() => {
		if (!data) return [];
		const val = (r: (typeof data.rows)[0]) =>
			sort.key === "name"
				? r.name
				: sort.key === "rate"
					? rowRate(r, seg)
					: sort.key === "customers"
						? r.customers
						: rowTrend(r, seg);
		return [...data.rows].sort(
			(a, b) =>
				(val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : 0) *
				(sort.dir === "asc" ? 1 : -1),
		);
	}, [data, sort, seg]);
	if (!data || !s) return <Loading failed={failed} retry={retry} />;
	const b = BADGE[s.badge];
	const click = (key: typeof sort.key) =>
		setSort((p) => ({
			key,
			dir: p.key === key && p.dir === "asc" ? "desc" : "asc",
		}));
	const ranked = [...data.rows].sort(
		(a, c) => rowRate(c, seg) - rowRate(a, seg),
	);
	const many = data.rows.length > 1;

	// FR-422: the sentence changes with the toggle.
	const insight =
		seg === "all"
			? `${n(s.withPromo)} customers came back using a promotion and ${n(s.withoutPromo)} came back at full price. Some did both.`
			: seg === "promo"
				? `${n(s.count)} customers came back using a promotion, ${s.rate.toFixed(1)}% of everyone who ordered.`
				: `${n(s.count)} customers came back without a promotion, ${s.rate.toFixed(1)}% of everyone who ordered. These are your most loyal.`;
	const best = many
		? ` ${ranked[0].name} is strongest at ${rowRate(ranked[0], seg).toFixed(1)}%.`
		: "";

	function exportCsv() {
		downloadText(
			"customer-retention.csv",
			csv([
				[
					"Location",
					"Customers",
					"Returning",
					"Came back with a promotion",
					"Came back at full price",
					"Retention %",
					"Change vs last month (points)",
				],
				...data!.rows.map((r) => [
					r.name,
					r.customers,
					r.returning,
					r.withPromo,
					r.withoutPromo,
					rowRate(r).toFixed(1),
					rowTrend(r).toFixed(1),
				]),
			]),
		);
	}

	// chart, 8 weeks, FR-417 bands
	const lines: {
		key: "promo" | "full" | "all";
		label: string;
		color: string;
		v: number[];
	}[] =
		seg === "all"
			? [
					{
						key: "promo",
						label: "With promotion",
						color: PROMO,
						v: s.weeklyPromo,
					},
					{ key: "full", label: "At full price", color: FULL, v: s.weeklyFull },
				]
			: seg === "promo"
				? [
						{
							key: "promo",
							label: "With promotion",
							color: PROMO,
							v: s.weeklyPromo,
						},
					]
				: [
						{
							key: "full",
							label: "At full price",
							color: FULL,
							v: s.weeklyFull,
						},
					];
	const shown = lines.filter((l) => l.key !== hidden);
	const all = shown.flatMap((l) => l.v);
	const lo = 0;
	const hi = Math.max(
		60,
		Math.ceil((Math.max(...all, RETENTION_TARGET) + 5) / 10) * 10,
	);
	const X0 = 40,
		X1 = 500,
		Y0 = 12,
		Y1 = 186;
	const px = (i: number) => X0 + (i / 7) * (X1 - X0);
	const py = (v: number) => Y1 - ((v - lo) / (hi - lo)) * (Y1 - Y0);
	const grid = Array.from({ length: hi / 20 + 1 }, (_, i) => i * 20);
	const bands = [
		{ from: 0, to: 25, fill: "#FDECEA", label: "Needs attention" },
		{ from: 25, to: RETENTION_TARGET, fill: "#FEF6E0", label: "Approaching" },
		{ from: RETENTION_TARGET, to: hi, fill: "#E9F6EC", label: "Excellent" },
	];

	return (
		<>
			<Section>
				<div className="flex flex-wrap items-center justify-between gap-3">
					<Segmented
						label="Returning customers"
						value={seg}
						options={SEGMENTS}
						onChange={setSeg}
					/>
					<button type="button" onClick={exportCsv} className={ACTION}>
						Export CSV
					</button>
				</div>
				<div className="flex flex-row flex-wrap items-start gap-x-8 gap-y-5 sm:flex-nowrap sm:divide-x sm:divide-line-soft">
					<div className="flex flex-1 flex-col gap-1.5">
						<span className="text-[13px] font-semibold text-ink-soft">
							Retention rate
						</span>
						<span
							data-testid="rate"
							className="font-sans text-4xl font-bold leading-none tabular-nums"
						>
							{s.rate.toFixed(1)}%
						</span>
						<span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
							<StatusChip label={s.badge} {...b} />
						</span>
						<Delta value={s.trendPts} unit=" pts" />
					</div>

					<div className="flex flex-1 flex-col gap-1.5 sm:pl-8">
						<span className="text-[13px] font-semibold text-ink-soft">
							{COUNT_LABEL[seg]}
						</span>
						<span
							data-testid="returning"
							className="font-sans text-4xl font-bold leading-none tabular-nums"
						>
							{n(s.count)}
						</span>
						<span className="text-[13px] text-ink-muted">
							customers who ordered at least twice
						</span>
						<Delta value={s.countDelta} unit="" />
					</div>

					<div className="flex flex-1 flex-col gap-1.5 sm:pl-8">
						<span className="text-[13px] font-semibold text-ink-soft">
							Unique customers
						</span>
						<span
							data-testid="customers"
							className="font-sans text-4xl font-bold leading-none tabular-nums"
						>
							{n(s.customers)}
						</span>
						<span className="text-[13px] text-ink-muted">
							ordered at least once
						</span>
						<Delta value={s.customersDelta} unit="" />
					</div>
				</div>
			</Section>

			<Section
				title="Retention, week by week"
				aside={
					<div className="flex flex-wrap gap-2">
						{lines.map((l) =>
							seg === "all" ? (
								<button
									key={l.key}
									type="button"
									aria-pressed={hidden !== l.key}
									onClick={() =>
										setHidden(
											hidden === l.key ? null : (l.key as "promo" | "full"),
										)
									}
									className={`inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3 text-[13px] font-semibold ${hidden === l.key ? "border-line text-ink-muted line-through" : "border-line-strong text-ink"}`}
								>
									<span
										aria-hidden="true"
										className="h-2.5 w-2.5 rounded-full"
										style={{ backgroundColor: l.color }}
									/>
									{l.label}
								</button>
							) : (
								<span
									key={l.key}
									className="inline-flex items-center gap-2 text-[13px] font-semibold"
								>
									<span
										aria-hidden="true"
										className="h-2.5 w-2.5 rounded-full"
										style={{ backgroundColor: l.color }}
									/>
									{l.label}
								</span>
							),
						)}
					</div>
				}
			>
				<svg
					viewBox="0 0 600 214"
					role="img"
					aria-label={`Retention over the last 8 weeks. ${lines.map((l) => `${l.label} now ${l.v[7].toFixed(1)} percent`).join(", ")}`}
					className="h-auto w-full max-w-[680px]"
				>
					{bands.map((bd) => (
						<g key={bd.label}>
							<rect
								x={X0}
								width={X1 - X0}
								y={py(bd.to)}
								height={py(bd.from) - py(bd.to)}
								fill={bd.fill}
							/>
							<text
								x={X1 + 8}
								y={(py(bd.from) + py(bd.to)) / 2 + 4}
								fontSize="11"
								fill="#6F655A"
							>
								{bd.label}
							</text>
						</g>
					))}
					{grid.map((v) => (
						<g key={v}>
							<line x1={X0} x2={X1} y1={py(v)} y2={py(v)} stroke="#E6DFD3" />
							<text
								x={X0 - 8}
								y={py(v) + 4}
								textAnchor="end"
								fontSize="11"
								fill="#6F655A"
							>
								{v}%
							</text>
						</g>
					))}
					{shown.map((l) => (
						<g key={l.key}>
							<polyline
								fill="none"
								stroke={l.color}
								strokeWidth="3"
								strokeLinejoin="round"
								strokeLinecap="round"
								points={l.v.map((v, i) => `${px(i)},${py(v)}`).join(" ")}
							/>
							{l.v.map((v, i) => (
								<circle
									key={i}
									cx={px(i)}
									cy={py(v)}
									r={i === 7 ? 5 : 3}
									fill={l.color}
								/>
							))}
						</g>
					))}
					<text x={X0} y={208} fontSize="11" fill="#6F655A">
						8 weeks ago
					</text>
					<text x={X1} y={208} textAnchor="end" fontSize="11" fill="#6F655A">
						This week
					</text>
				</svg>
				<div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-xl bg-page px-4 py-3 text-sm text-ink-soft">
					<p className="m-0 min-w-0 flex-1 basis-[320px]">
						{insight}
						{best}
					</p>
					<button
						type="button"
						onClick={onCohorts}
						className="min-h-[44px] text-sm font-bold text-brand-deep hover:underline"
					>
						See by first-order month →
					</button>
				</div>
				{many && (
					<Reveal openLabel="Compare locations" closeLabel="Hide locations">
						<div className="overflow-x-auto">
							<table className="w-full min-w-[420px] border-collapse text-sm">
								<thead>
									<tr className="border-b border-line">
										<SortHead
											label="Location"
											active={sort.key === "name"}
											dir={sort.dir}
											onSort={() => click("name")}
										/>
										<SortHead
											label="Retention"
											active={sort.key === "rate"}
											dir={sort.dir}
											onSort={() => click("rate")}
											align="right"
										/>
										<SortHead
											label="Customers"
											active={sort.key === "customers"}
											dir={sort.dir}
											onSort={() => click("customers")}
											align="right"
										/>
										<SortHead
											label="Change"
											active={sort.key === "trend"}
											dir={sort.dir}
											onSort={() => click("trend")}
											align="right"
										/>
									</tr>
								</thead>
								<tbody>
									{rows.map((r) => {
										const t = rowTrend(r, seg);
										return (
											<tr key={r.storeId} className="border-b border-line-soft">
												<td className="px-3 py-3 font-semibold">{r.name}</td>
												<td className="px-3 py-3 text-right tabular-nums">
													{rowRate(r, seg).toFixed(1)}%
												</td>
												<td className="px-3 py-3 text-right tabular-nums">
													{n(r.customers)}
												</td>
												<td
													className={`px-3 py-3 text-right font-semibold tabular-nums ${t >= 0 ? "text-[#1F7A3A]" : "text-[#C62828]"}`}
												>
													{t >= 0 ? "▲" : "▼"} {Math.abs(t).toFixed(1)}
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>
					</Reveal>
				)}
			</Section>
		</>
	);
}
