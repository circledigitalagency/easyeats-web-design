import heroDark from "./assets/hero-dark.webp";
import hero from "./assets/hero.webp";
import CtaPanels from "./CtaPanels";
import { WHATSAPP_URL } from "./config";
import { useSiteTheme } from "./theme";
import { useRegistration } from "../membership/RegistrationProvider";
import {
	ButtonLink,
	EYEBROW,
	PAGE_X,
	usePageMeta,
	WhatsAppIcon,
} from "./parts";

const STEPS = [
	{
		title: "Message EasyEats",
		text: "Open WhatsApp and say Hi. That is all it takes to get started: no download, no account, no sign-up.",
	},
	{
		title: "Share your location",
		text: "Drop your pin and we will show you every restaurant available near you right now, from kotas to sushi.",
	},
	{
		title: "Order and pay",
		text: "Browse menus, customise your order and pay, all inside WhatsApp. Your food is on its way.",
	},
];

export default function HomePage() {
	const register = useRegistration();
	const dark = useSiteTheme() === "dark";
	usePageMeta(
		"EasyEats: Good food. Near you. One chat.",
		"Order from your favourite restaurants, from local kota spots to big names, all on WhatsApp. No app needed. Now live in Johannesburg and surrounding areas.",
	);
	return (
		<>
			<section aria-labelledby="hero-title" className="overflow-hidden">
				{/* The picture runs to the edge of the screen so its cropped side is never seen. The text lines up with the page grid. */}
				<div className="flex flex-col items-stretch gap-12 pb-12 pt-8 lg:flex-row lg:items-center lg:gap-0 lg:pb-0 lg:pt-0">
					<div className="flex flex-col items-start gap-6 px-5 sm:px-10 lg:w-[calc(max(4rem,(100vw_-_1600px)/2_+_4rem)_+_600px)] lg:flex-none lg:pl-[max(4rem,calc((100vw_-_1600px)/2_+_4rem))] lg:pr-6">
						<p className="m-0 inline-flex items-center gap-3 rounded-full bg-[var(--s-pill)] px-4 py-2 text-[14px] sm:text-[15px]">
							<span
								aria-hidden="true"
								className="h-2.5 w-2.5 rounded-full bg-[#F4721E]"
							/>
							Now live in Johannesburg and surrounding areas.
						</p>
						<h1
							id="hero-title"
							className="m-0 text-[clamp(44px,6vw,92px)] font-medium leading-[1.03] tracking-[-0.025em]"
						>
							Good food.
							<br />
							Near You.
							<br />
							<span className="text-[#F4721E]">One chat.</span>
						</h1>
						<p className="m-0 max-w-[580px] text-[18px] leading-relaxed text-[var(--s-muted)] sm:text-[20px] lg:text-[22px]">
							Order from your favourite restaurants, from local kota spots to
							big names, all on WhatsApp. No app needed.
						</p>
						<div className="flex flex-wrap gap-3">
							<ButtonLink
								href={WHATSAPP_URL}
								className="!min-h-[54px] !px-7 !text-[17px]"
							>
								<WhatsAppIcon size={20} />
								Order on WhatsApp
							</ButtonLink>
							<ButtonLink
								onClick={register.open}
								variant="outline"
								className="!min-h-[54px] !px-7 !text-[17px]"
							>
								List your restaurant <span aria-hidden="true">→</span>
							</ButtonLink>
						</div>
					</div>
					<div className="min-w-0 flex-1 pl-5 sm:pl-10 lg:pl-0">
						<img
							src={dark ? heroDark : hero}
							alt="EasyEats on WhatsApp: a phone showing the choice of cravings next to the full chat on a laptop"
							width="1800"
							height="1783"
							fetchPriority="high"
							className="ml-auto block h-auto w-full max-w-none lg:max-w-[1100px]"
						/>
					</div>
				</div>
			</section>

			<section
				id="how"
				aria-labelledby="how-title"
				className="bg-[var(--s-section)] py-12 lg:py-16"
			>
				<div className={PAGE_X}>
					<p className={EYEBROW}>Simple by design</p>
					<h2
						id="how-title"
						className="m-0 mb-8 mt-2 text-[30px] font-bold leading-tight tracking-tight sm:text-[38px] lg:mb-10 lg:text-[46px]"
					>
						How it works.
					</h2>
					<ol className="m-0 grid list-none gap-6 p-0 lg:grid-cols-3 lg:gap-x-16">
						{STEPS.map((s, i) => (
							<li
								key={s.title}
								className="flex flex-col gap-3 bg-[var(--s-card)] p-6"
							>
								<span
									aria-hidden="true"
									className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F4721E] text-[19px] font-bold text-[var(--s-num)]"
								>
									{i + 1}
								</span>
								<h3 className="m-0 text-[19px] font-medium">{s.title}</h3>
								<p className="m-0 text-[16px] leading-relaxed text-[var(--s-muted)]">
									{s.text}
								</p>
							</li>
						))}
					</ol>
				</div>
			</section>

			<CtaPanels />
		</>
	);
}
