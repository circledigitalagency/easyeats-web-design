import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/PageHeader";
import Toast, { useToast } from "../../components/Toast";
import Notice from "../../components/ui/Notice";
import { useAuth } from "../auth/AuthContext";
import DocumentsModal from "./DocumentsModal";
import FranchisePicture from "./FranchisePicture";
import { formatStamp, summarizeHours } from "./format";
import type { Franchise, FranchiseStatus } from "./types";
import { useFranchises } from "./useFranchises";
import FranchiseWizard from "./wizard/FranchiseWizard"; //ensure they can create combos in menu items
import { dash } from '../../integration/routes';
import { Pager, usePaged } from '../../components/ui/Pager';

type Tab = "all" | FranchiseStatus;
const TABS: [Tab, string][] = [
	["all", "All"],
	["active", "Active"],
	["pending", "Pending review"],
	["rejected", "Rejected"],
];

const CHIP: Record<
	FranchiseStatus,
	{ label: string; cls: string; tip: string }
> = {
	active: { label: "Active", cls: "bg-st-accepted-bg text-st-accepted-fg", tip: "" },
	pending: {
		label: "Pending review",
		cls: "bg-warn-tint text-warn-fg",
		tip: "Submitted. Awaiting EasyEats approval. Not yet trading.",
	},
	rejected: { label: "Rejected", cls: "bg-bad-tint text-st-declined-fg", tip: "" },
};

const ICON_BTN =
	"inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#D9D1C5] bg-white text-ink-soft hover:bg-page hover:text-ink";
const GLYPH = {
	docs: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5",
	edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
	hours: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.5V12l3 2",
} as const;
function Glyph({ name }: { name: keyof typeof GLYPH }) {
	return (
		<svg
			aria-hidden="true"
			width="20"
			height="20"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.8"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d={GLYPH[name]} />
		</svg>
	);
}

/** `mode` is set by the route: /franchise, /franchise/new, /franchise/:id/reapply. */
export default function FranchisePage({
	mode = "list",
}: {
	mode?: "list" | "new" | "reapply";
}) {
	const { can } = useAuth();
	const canManage = can("franchise.manage");
	const { data, error, reload } = useFranchises();
	const [tab, setTab] = useState<Tab>("all");
	const [docsFor, setDocsFor] = useState<Franchise | null>(null);
	const toast = useToast();
	const navigate = useNavigate();
	const location = useLocation();
	const { id } = useParams();

	// A save on the edit or hours page sends us back here with a message to show (FR-583, FR-599).
	useEffect(() => {
		const m = (location.state as { toast?: string } | null)?.toast;
		if (m) {
			toast.show(m);
			navigate(location.pathname, { replace: true, state: null });
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [location.state]);

	const rows = (data ?? []).filter((f) => tab === "all" || f.status === tab);
	const paged = usePaged(rows, tab);
	const count = (t: Tab) =>
		(data ?? []).filter((f) => t === "all" || f.status === t).length;
	const rejected =
		mode === "reapply"
			? data?.find(
					(f) => f.id === id && f.status === "rejected" && !f.supersededBy,
				)
			: undefined;
	const closeWizard = () => navigate(dash("/franchise"));

	return (
		<>
			<PageHeader
				title="My franchises"
				description="Every restaurant on your profile. A new franchise only starts trading once EasyEats approves it."
			>
				<span className="flex-1" />
				{canManage && (
					<Link
						data-tour="franchise-add"
						to={dash("/franchise/new")}
						className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-brand px-5 text-[15px] font-bold text-brand-ink hover:bg-[#D9731A]"
					>
						<svg
							width="16"
							height="16"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2.8"
							strokeLinecap="round"
							aria-hidden="true"
						>
							<path d="M12 5v14M5 12h14" />
						</svg>
						Add new franchise
					</Link>
				)}
			</PageHeader>

			<div className="flex flex-col gap-5 px-4 py-6 sm:px-8">
				{error && <Notice>{error}</Notice>}

				{!data ? (
					<p className="py-16 text-center text-sm text-ink-muted">
						{error ? "" : "Loading your franchises…"}
					</p>
				) : data.length === 0 ? (
					<div className="flex flex-col items-center gap-3.5 rounded-2xl border border-dashed border-[#D9D1C5] bg-white px-6 py-16 text-center">
						<h2 className="m-0 font-heading text-[22px] font-normal">
							No franchises yet
						</h2>
						{canManage && (
							<Link
								to={dash("/franchise/new")}
								className="inline-flex min-h-[48px] items-center rounded-xl bg-brand px-6 text-[15px] font-bold text-brand-ink hover:bg-[#D9731A]"
							>
								Add your first additional franchise
							</Link>
						)}
					</div>
				) : (
					<>
						<div
							role="tablist"
							aria-label="Status"
							className="flex flex-wrap gap-1.5"
						>
							{TABS.map(([k, label]) => (
								<button
									key={k}
									type="button"
									role="tab"
									aria-selected={tab === k}
									onClick={() => setTab(k)}
									className={`min-h-[44px] rounded-full px-5 text-sm font-semibold ${tab === k ? "bg-brand-ink text-white" : "text-ink-soft hover:bg-white"}`}
								>
									{label}{" "}
									<span
										className={`ml-1 tabular-nums ${tab === k ? "text-side-text" : "text-ink-muted"}`}
									>
										{count(k)}
									</span>
								</button>
							))}
						</div>

						<div
							role="table"
							aria-label="Franchises"
							className="overflow-hidden rounded-2xl border border-line bg-white"
						>
							<div
								role="row"
								className="hidden bg-[#FBF9F6] px-5 py-3 text-xs font-bold uppercase tracking-wider text-ink-muted md:flex md:gap-2"
							>
								<span role="columnheader" className="flex-[2.4]">
									Restaurant
								</span>
								<span role="columnheader" className="flex-[1.4]">
									Status
								</span>
								<span role="columnheader" className="flex-[1.3]">
									Hours
								</span>
								<span role="columnheader" className="flex-1">
									Last updated
								</span>
								<span role="columnheader" className="flex-[1.6] text-right">
									Actions
								</span>
							</div>
							{rows.length === 0 && (
								<p className="m-0 px-5 py-10 text-center text-sm text-ink-muted">
									Nothing here.
								</p>
							)}
							{paged.shown.map((f) => (
								<Row
									key={f.id}
									f={f}
									canManage={canManage}
									onDocuments={() => setDocsFor(f)}
								/>
							))}
						</div>
						{rows.length > 0 && <Pager page={paged.page} pageSize={paged.size} total={paged.total} noun="franchises" onPage={paged.setPage} />}
					</>
				)}

				<p className="m-0 text-[13px] leading-relaxed text-ink-muted">
					When an application is rejected, the reason is emailed to your
					registered email address. It is not shown here.
				</p>
			</div>

			{mode === "new" && (
				<FranchiseWizard onClose={closeWizard} onSubmitted={reload} />
			)}
			{mode === "reapply" && rejected && (
				<FranchiseWizard
					rejected={rejected}
					onClose={closeWizard}
					onSubmitted={reload}
				/>
			)}
			{mode === "reapply" && data && !rejected && (
				<Notice>
					That application can no longer be reapplied. It may already have been
					replaced.
				</Notice>
			)}
			{docsFor && (
				<DocumentsModal franchise={docsFor} onClose={() => setDocsFor(null)} />
			)}
			<Toast message={toast.message} side="left" />
		</>
	);
}

function Row({
	f,
	canManage,
	onDocuments,
}: {
	f: Franchise;
	canManage: boolean;
	onDocuments: () => void;
}) {
	const chip = CHIP[f.status];
	const active = f.status === "active";
	const hours = !active
		? "—"
		: f.hours
			? summarizeHours(f.hours)
			: "Not set yet";
	return (
		<div
			role="row"
			className="flex flex-col gap-3 border-t border-line-soft px-5 py-4 first:border-t-0 md:flex-row md:items-center md:gap-2"
		>
			<div
				role="cell"
				className="flex min-w-0 items-center gap-3 md:flex-[2.4]"
			>
				<FranchisePicture src={f.image} name={f.name} />
				<div className="flex min-w-0 flex-col gap-0.5">
					<span className="text-[15px] font-normal">{f.name}</span>
					<span className="text-[13px] text-ink-muted">{f.address}</span>
					{f.supersededBy && (
						<span className="text-xs font-semibold text-ink-muted">
							Re-applied as {f.supersededBy}
						</span>
					)}
				</div>
			</div>
			<div
				role="cell"
				className="flex min-w-0 flex-col items-start gap-1 md:flex-[1.4]"
			>
				<span
					title={chip.tip}
					className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-bold ${chip.cls}`}
				>
					<span
						aria-hidden="true"
						className="h-[7px] w-[7px] rounded-full bg-current"
					/>
					{chip.label}
				</span>
				{f.status === "pending" && (
					<span className="text-xs leading-snug text-ink-muted">
						Ref {f.reference}
					</span>
				)}
				{f.status === "rejected" && (
					<span className="text-xs leading-snug text-ink-muted">
						Reason emailed to your registered email
					</span>
				)}
			</div>
			<div
				role="cell"
				className={`min-w-0 text-sm md:flex-[1.3] ${active && !f.hours ? "font-bold text-brand-deep" : active ? "font-medium" : "text-[#8A8178]"}`}
			>
				<span className="mr-2 text-xs font-bold uppercase tracking-wide text-ink-muted md:hidden">
					Hours
				</span>
				{hours}
			</div>
			<div role="cell" className="min-w-0 text-[13px] text-ink-soft md:flex-1">
				{f.status === "pending"
					? `Submitted ${formatStamp(f.submittedAt)}`
					: formatStamp(f.updatedAt)}
			</div>
			<div
				role="cell"
				className="flex flex-wrap gap-1.5 md:flex-[1.6] md:justify-end"
			>
				<button
					type="button"
					onClick={onDocuments}
					className={ICON_BTN}
					aria-label="Documents"
					title="Documents"
				>
					<Glyph name="docs" />
				</button>
				{canManage && active && (
					<>
						<Link
							to={dash(`/franchise/${f.id}/edit`)}
							className={ICON_BTN}
							aria-label="Edit"
							title="Edit"
						>
							<Glyph name="edit" />
						</Link>
						<Link
							data-tour="franchise-hours"
							to={dash(`/franchise/${f.id}/hours`)}
							className={ICON_BTN}
							aria-label="Edit hours"
							title="Edit hours"
						>
							<Glyph name="hours" />
						</Link>
					</>
				)}
				{canManage && f.status === "rejected" && !f.supersededBy && (
					<Link
						to={dash(`/franchise/${f.id}/reapply`)}
						className="inline-flex min-h-[44px] items-center rounded-[10px] bg-brand px-4 text-[13px] font-bold text-brand-ink hover:bg-[#D9731A]"
					>
						Reapply
					</Link>
				)}
				{f.status === "pending" && (
					<>
						<span
							role="img"
							aria-label="Edit hours (available once approved)"
							aria-disabled="true"
							title="Available once approved"
							className="inline-flex h-11 w-11 cursor-not-allowed items-center justify-center rounded-[10px] bg-[#F1EEE9] text-[#8A8178]"
						>
							<Glyph name="hours" />
						</span>
						<span className="basis-full text-xs text-ink-muted md:text-right">
							Available once approved
						</span>
					</>
				)}
			</div>
		</div>
	);
}
