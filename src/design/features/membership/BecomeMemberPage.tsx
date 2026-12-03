import { Link } from "react-router-dom";
import { DOC_LABEL, type DocZone } from "../franchise/types";
import { MAX_OWNERS } from "../franchise/wizard/draft";
import { ButtonLink, EYEBROW, PAGE_X, usePageMeta } from "../website/parts";
import { useRegistration } from "./RegistrationProvider";

const STEPS: [string, string][] = [
	[
		"Owner details",
		`Tell us about the restaurant owners. You can add up to ${MAX_OWNERS}, each with their name, email and phone number.`,
	],
	[
		"Restaurant details",
		"Your restaurant name, address, type of food, and whether you serve alcohol or are halal certified.",
	],
	[
		"Company and banking details",
		"Your company registration details and the bank account we pay your orders into.",
	],
	[
		"Supporting documents",
		"Upload the documents we need to verify your business. Some only appear when they apply to your restaurant.",
	],
];

const DOCS: [DocZone, string | null][] = [
	["food", null],
	["licence", "Only needed if you serve alcohol."],
	["halal", "Only needed if your restaurant is halal certified."],
	["tax", null],
	["cipc", null],
	["banking", "A bank letter or a recent statement."],
	["id", "One for each owner."],
];

/** What joining involves. The registration itself opens as a modal from here and from every "List your restaurant" button. */
export default function BecomeMemberPage() {
	usePageMeta(
		"How to join EasyEats",
		"What you need to list your restaurant on EasyEats, and how the registration works.",
	);
	const register = useRegistration();

	return (
		<div className={`${PAGE_X} flex flex-col gap-14 py-12 lg:py-20`}>
			<div className="flex max-w-[760px] flex-col gap-5">
				<p className={EYEBROW}>Become a member</p>
				<h1 className="m-0 text-[clamp(36px,5vw,64px)] font-medium leading-[1.05] tracking-tight">
					How to join EasyEats
				</h1>
				<p className="m-0 text-[19px] leading-relaxed text-(--s-muted)">
					Joining takes a few guided steps. Have a look at what you will need
					below, then start your registration when you are ready.
				</p>
				<div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
					<ButtonLink
						onClick={register.open}
						className="min-h-[54px]! px-7! text-[17px]!"
					>
						Start registration <span aria-hidden="true">→</span>
					</ButtonLink>
					<Link
						to="/login"
						className="inline-flex min-h-[44px] items-center text-[15px] hover:underline"
					>
						Already a member? Sign in
					</Link>
				</div>
			</div>

			<div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
				<section aria-labelledby="steps" className="flex flex-col gap-5">
					<h2 id="steps" className="m-0 text-[26px] font-medium tracking-tight">
						The steps
					</h2>
					<ol className="m-0 flex list-none flex-col p-0">
						{STEPS.map(([title, body], i) => (
							<li
								key={title}
								className="flex gap-5 border-t border-(--s-line) py-5 last:border-b"
							>
								<span
									aria-hidden="true"
									className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-(--s-pill) text-[15px] font-medium text-site-orange"
								>
									{i + 1}
								</span>
								<div className="flex flex-col gap-1.5">
									<h3 className="m-0 text-[19px] font-medium">{title}</h3>
									<p className="m-0 text-[16px] leading-relaxed text-(--s-muted)">
										{body}
									</p>
								</div>
							</li>
						))}
					</ol>
				</section>

				<section aria-labelledby="docs" className="flex flex-col gap-5">
					<h2 id="docs" className="m-0 text-[26px] font-medium tracking-tight">
						Documents you will need
					</h2>
					<ul className="m-0 flex list-none flex-col p-0">
						{DOCS.map(([zone, note]) => (
							<li
								key={zone}
								className="flex flex-col gap-1.5 border-t border-(--s-line) py-5 last:border-b"
							>
								<div className="flex flex-wrap items-center gap-3">
									<h3 className="m-0 text-[19px] font-medium">
										{DOC_LABEL[zone]}
									</h3>
									{note && (
										<span className="rounded-full bg-(--s-pill) px-3 py-0.5 text-[13px] font-medium text-site-orange">
											If it applies
										</span>
									)}
								</div>
								{note && (
									<p className="m-0 text-[16px] text-(--s-muted)">
										{note}
									</p>
								)}
							</li>
						))}
					</ul>
					<p className="m-0 text-[15px] leading-relaxed text-(--s-muted)">
						Documents must be PDFs, up to 10 MB each. After you submit, EasyEats
						reviews your application. Your restaurant only starts trading once
						it is approved.
					</p>
				</section>
			</div>
		</div>
	);
}
