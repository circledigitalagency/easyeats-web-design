import { useEffect, useState } from "react";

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

export const PAGE_SIZE = 10;

/** Slices a list into pages of at most 10 and goes back to page 1 when the list is filtered or changes. */
export function usePaged<T>(list: readonly T[], resetKey: unknown = list.length, size = PAGE_SIZE) {
	const [page, setPage] = useState(1);
	useEffect(() => setPage(1), [resetKey]);
	const pages = Math.max(1, Math.ceil(list.length / size));
	const safe = Math.min(page, pages);
	return { page: safe, setPage, shown: list.slice((safe - 1) * size, safe * size), total: list.length, size };
}
