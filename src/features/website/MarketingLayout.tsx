import { useEffect, type ReactNode } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import facebook from "./assets/social-facebook.png";
import instagram from "./assets/social-instagram.png";
import linkedin from "./assets/social-linkedin.png";
import x from "./assets/social-x.png";
import { SOCIAL, WHATSAPP_URL } from "./config";
import RegistrationProvider, {
	useRegistration,
} from "../membership/RegistrationProvider";
import { ButtonLink, PAGE_X, WhatsAppIcon } from "./parts";
import { cssVars, ThemeProvider, ThemeSwitch, useThemeState } from "./theme";

const ICON: Record<string, string> = {
	Facebook: facebook,
	X: x,
	Instagram: instagram,
	LinkedIn: linkedin,
};
const LINK =
	"inline-flex min-h-[44px] items-center text-[15px] hover:underline";

/** Header and footer for every public page. Pass children for a page that is not a route of its own. */
export default function MarketingLayout({
	children,
}: {
	children?: ReactNode;
}) {
	return (
		<RegistrationProvider>
			<Layout>{children}</Layout>
		</RegistrationProvider>
	);
}

function Layout({ children }: { children?: ReactNode }) {
	const register = useRegistration();
	const { pathname, hash } = useLocation();
	const [theme, toggle] = useThemeState();
	useEffect(() => {
		if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
		else window.scrollTo(0, 0);
	}, [pathname, hash]);

	return (
		<ThemeProvider theme={theme}>
			<div
				style={cssVars(theme)}
				className="flex min-h-screen flex-col bg-[var(--s-page)] font-display text-[var(--s-text)]"
			>
				<a
					href="#main"
					className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-[var(--s-page)] focus:px-4 focus:py-3"
				>
					Skip to content
				</a>
				<header className="border-b border-[var(--s-line)]">
					<div
						className={`${PAGE_X} flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 lg:py-5`}
					>
						<Link
							to="/"
							aria-label="EasyEats home"
							className="text-[22px] font-medium tracking-tight sm:text-[26px]"
						>
							Easy<span className="text-[#F4721E]">Eats</span>
						</Link>
						<nav
							aria-label="Main"
							className="flex flex-wrap items-center gap-x-6 gap-y-2"
						>
							<ThemeSwitch theme={theme} onToggle={toggle} />
							<Link to="/about" className={`${LINK} hidden sm:inline-flex`}>
								About
							</Link>
							<Link to="/login" className={`${LINK} hidden sm:inline-flex`}>
								Sign in
							</Link>
							<ButtonLink
								onClick={register.open}
								variant="outline"
								className="hidden sm:inline-flex"
							>
								List your restaurant
							</ButtonLink>
							<ButtonLink href={WHATSAPP_URL}>
								<WhatsAppIcon size={18} />
								Order on WhatsApp
							</ButtonLink>
						</nav>
					</div>
				</header>

				<main id="main" className="flex-1">
					{children ?? <Outlet />}
				</main>

				<footer className="bg-[var(--s-foot)] text-white">
					<div
						className={`${PAGE_X} flex flex-col gap-12 py-14 lg:flex-row lg:justify-between lg:py-16`}
					>
						<div className="flex max-w-[360px] flex-col gap-4">
							<p className="m-0 text-[16px] leading-snug text-[#B5B5B5]">
								Order from your favourite restaurants on WhatsApp. No app
								needed.
							</p>
							<ul className="m-0 flex list-none gap-3 p-0">
								{SOCIAL.map((s) => (
									<li key={s.name}>
										<a
											href={s.href}
											target="_blank"
											rel="noopener noreferrer"
											aria-label={`EasyEats on ${s.name}`}
											className="flex h-11 w-11 items-center justify-center opacity-90 hover:opacity-100"
										>
											<img
												src={ICON[s.name]}
												alt=""
												width="28"
												height="28"
												className="h-7 w-7 object-contain"
											/>
										</a>
									</li>
								))}
							</ul>
						</div>
						<nav
							aria-label="Footer"
							className="grid grid-cols-2 gap-x-12 gap-y-10 sm:grid-cols-3 lg:gap-x-20"
						>
							<FooterColumn title="Ordering">
								<Link to="/#how" className={LINK}>
									How it works
								</Link>
								<a
									href={WHATSAPP_URL}
									target="_blank"
									rel="noopener noreferrer"
									className={LINK}
								>
									Find a restaurant
								</a>
								<a
									href={WHATSAPP_URL}
									target="_blank"
									rel="noopener noreferrer"
									className={LINK}
								>
									Order on WhatsApp
								</a>
							</FooterColumn>
							<FooterColumn title="Restaurants">
								<button
									type="button"
									onClick={register.open}
									className={`${LINK} text-left`}
								>
									List your restaurant
								</button>
								<Link to="/become-a-member" className={LINK}>
									How to join
								</Link>
								<Link to="/login" className={LINK}>
									Partner portal
								</Link>
								<Link to="/support" className={LINK}>
									Contact us
								</Link>
							</FooterColumn>
							<FooterColumn title="Legal">
								<Link to="/terms" className={LINK}>
									Terms &amp; Conditions
								</Link>
								<Link to="/privacy" className={LINK}>
									Privacy policy
								</Link>
								<Link to="/privacy#cookies" className={LINK}>
									Cookie policy
								</Link>
							</FooterColumn>
						</nav>
					</div>
					<div className="border-t border-white/10">
						<div
							className={`${PAGE_X} flex flex-wrap items-center justify-between gap-x-6 py-2 text-sm text-[#B5B5B5]`}
						>
							<p className="m-0 py-2">
								&copy; {new Date().getFullYear()} EasyEats
							</p>
							<Link
								to="/about"
								className="inline-flex min-h-[44px] items-center hover:text-white hover:underline"
							>
								About us
							</Link>
						</div>
					</div>
				</footer>
			</div>
		</ThemeProvider>
	);
}

function FooterColumn({
	title,
	children,
}: {
	title: string;
	children: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-1 [&_a]:text-[#B5B5B5] [&_a:hover]:text-white">
			<h2 className="m-0 mb-1 text-[17px] font-medium text-white">{title}</h2>
			{children}
		</div>
	);
}
