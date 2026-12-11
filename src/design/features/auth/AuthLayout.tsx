import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Icon, { type IconName } from "../../components/Icon";
import LiveService from "./LiveService";

interface Props {
	title: string;
	subtitle?: string;
	/** Tinted icon above the title, for outcome screens. */
	badge?: { icon: IconName; tone: "good" | "warn" | "bad" | "info" };
	backTo?: string;
	/** When set, the logo calls this instead of just linking home (used where someone is half signed in and must be signed out first). */
	onHome?: () => void;
	children?: ReactNode;
}

const BADGE = {
	good: "bg-st-accepted-bg text-st-accepted-fg",
	warn: "bg-warn-tint text-st-incoming-fg",
	bad: "bg-bad-tint text-st-declined-fg",
	info: "bg-st-ready-bg text-st-ready-fg",
} as const;

/** Brand panel on the left, form on the right. Stacks on narrow screens. */
export default function AuthLayout({
	title,
	subtitle,
	badge,
	backTo,
	onHome,
	children,
}: Props) {
	return (
		<div className="flex min-h-screen flex-col bg-page lg:flex-row">
			<aside
				className="relative flex flex-none flex-col gap-8 overflow-hidden p-8 text-white lg:w-[44%] lg:p-12"
				style={{ backgroundColor: "#14110E" }}
			>
				<div
					className="pointer-events-none absolute inset-0 hidden lg:block"
					style={{
						backgroundImage:
							"radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)",
						backgroundSize: "24px 24px",
						WebkitMaskImage:
							"radial-gradient(ellipse at 50% 45%, #000 20%, transparent 72%)",
						maskImage:
							"radial-gradient(ellipse at 50% 45%, #000 20%, transparent 72%)",
					}}
				/>
				<Link
					to="/"
					aria-label="EasyEats website"
					onClick={onHome ? (e) => { e.preventDefault(); onHome(); } : undefined}
					className="relative flex flex-col gap-1.5 self-start"
				>
					<span className="font-display text-[32px] font-extrabold tracking-tight">
						Easy<span className="text-brand">Eats</span>
					</span>
					<span className="text-[11px] uppercase tracking-[0.16em] text-side-label">
						Vendor Portal
					</span>
				</Link>
				<div className="hidden min-h-0 flex-1 lg:flex">
					<LiveService />
				</div>
				<div className="relative hidden max-w-[440px] flex-col gap-3 lg:flex">
					<h2 className="font-display text-[40px] font-normal leading-[1.04] tracking-tight">
						Orders in.
						<br />
						Menu sorted.
						<br />
						<span className="text-brand">Money out.</span>
					</h2>
					<p className="text-[15px] leading-relaxed text-side-text">
						Sign in to run your restaurant on WhatsApp ordering.
					</p>
				</div>
				<span className="relative text-[13px] text-side-label">
					Need help?{" "}
					<Link
						to="/support"
						className="font-semibold text-[#F5A24B] hover:underline"
					>
						Get support
					</Link>
				</span>
			</aside>

			<main className="flex flex-1 items-center justify-center px-6 py-12">
				<div className="flex w-full max-w-[440px] flex-col gap-5">
					{backTo && (
						<Link
							to={backTo}
							className="inline-flex min-h-[44px] items-center gap-1.5 self-start text-sm font-semibold text-ink-soft hover:text-ink"
						>
							<span aria-hidden="true">←</span> Back to sign in
						</Link>
					)}
					<div className="flex flex-col gap-2">
						{badge && (
							<span
								className={`mb-1.5 inline-flex h-14 w-14 items-center justify-center rounded-2xl ${BADGE[badge.tone]}`}
							>
								<Icon name={badge.icon} size={26} strokeWidth={2.2} />
							</span>
						)}
						<h1 className="font-display text-[32px] font-normal tracking-tight">
							{title}
						</h1>
						{subtitle && (
							<p className="text-[15px] leading-relaxed text-ink-soft">
								{subtitle}
							</p>
						)}
					</div>
					{children}
				</div>
			</main>
		</div>
	);
}
