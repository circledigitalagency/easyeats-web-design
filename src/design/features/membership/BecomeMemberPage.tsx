import { Link } from "react-router-dom";
import { DOC_LABEL } from "../franchise/types";
import { DOCS, STEPS } from "./joinInfo";
import { ButtonLink, EYEBROW, PAGE_X, usePageMeta } from "../website/parts";
import { useRegistration } from "./RegistrationProvider";

/** What joining involves. The registration itself opens as a modal from here and from every "Become a member" button. */
export default function BecomeMemberPage() {
	usePageMeta(
		"How to join EasyEats",
		"What you need to become an EasyEats member, and how the registration works.",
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
