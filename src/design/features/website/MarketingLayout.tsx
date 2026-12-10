import { useEffect, type ReactNode } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { WHATSAPP_URL } from "./config";
import RegistrationProvider, {
	useRegistration,
} from "../membership/RegistrationProvider";
import { ButtonLink, PAGE_X, WhatsAppIcon } from "./parts";
import { cssVars, ThemeProvider, useThemeState } from "./theme";

const LINK =
	"inline-flex min-h-[44px] items-center text-[15px] hover:underline";
/** Footer links sit close together. 32px is still an easy tap. */
const FOOT_LINK =
	"inline-flex min-h-[32px] items-center text-[15px] hover:underline";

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
	const [theme] = useThemeState();
	useEffect(() => {
		if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
		else window.scrollTo(0, 0);
	}, [pathname, hash]);

	return (
		<ThemeProvider theme={theme}>
			<div
				style={cssVars(theme)}
				className="flex min-h-screen flex-col bg-(--s-page) font-display text-(--s-text)"
			>
				<a
					href="#main"
					className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-(--s-page) focus:px-4 focus:py-3"
				>
					Skip to content
				</a>
				<header className="border-b border-(--s-line)">
					<div
						className={`${PAGE_X} flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 lg:py-5`}
					>
						<Link
							to="/"
							aria-label="EasyEats home"
							className="font-display text-[22px] font-extrabold tracking-tight sm:text-[26px]"
						>
							Easy<span className="text-site-orange">Eats</span>
						</Link>
						<nav
							aria-label="Main"
							className="flex flex-wrap items-center gap-x-6 gap-y-2"
						>
							<Link to="/about" className={`${LINK} hidden sm:inline-flex`}>
								About
							</Link>
							<Link to="/dashboard/support" className={`${LINK} hidden sm:inline-flex`}>
								Support
							</Link>
							<Link to="/login" className={`${LINK} hidden sm:inline-flex`}>
								Sign in
							</Link>
							<ButtonLink
								onClick={register.open}
								variant="outline"
								className="hidden sm:inline-flex"
							>
								Become a member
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

				<footer className="bg-(--s-foot) text-white">
					<div
						className={`${PAGE_X} flex flex-col gap-6 py-6 lg:flex-row lg:justify-between lg:py-8`}
					>
						<div className="flex max-w-[360px] flex-col gap-4">
							<p className="m-0 text-[16px] leading-snug text-site-mute">
								Order from your favourite restaurants on WhatsApp. No app
								needed.
							</p>
						</div>
						<nav
							aria-label="Footer"
							className="grid grid-cols-2 gap-x-12 gap-y-4 sm:grid-cols-3 lg:gap-x-20"
						>
							<FooterColumn title="Ordering">
								<Link to="/#how" className={FOOT_LINK}>
									How it works
								</Link>
								<a
									href={WHATSAPP_URL}
									target="_blank"
									rel="noopener noreferrer"
									className={FOOT_LINK}
								>
									Find a restaurant
								</a>
								<a
									href={WHATSAPP_URL}
									target="_blank"
									rel="noopener noreferrer"
									className={FOOT_LINK}
								>
									Order on WhatsApp
								</a>
							</FooterColumn>
							<FooterColumn title="Restaurants">
								<button
									type="button"
									onClick={register.open}
									className={`${FOOT_LINK} text-left`}
								>
									Become a member
								</button>
								<Link to="/become-a-member" className={FOOT_LINK}>
									How to join
								</Link>
								<Link to="/login" className={FOOT_LINK}>
									Partner portal
								</Link>
								<Link to="/support" className={FOOT_LINK}>
									Contact us
								</Link>
							</FooterColumn>
							<FooterColumn title="Legal">
								<Link to="/terms" className={FOOT_LINK}>
									Terms &amp; Conditions
								</Link>
								<Link to="/privacy" className={FOOT_LINK}>
									Privacy policy
								</Link>
								<Link to="/privacy#cookies" className={FOOT_LINK}>
									Cookie policy
								</Link>
							</FooterColumn>
						</nav>
					</div>
					<div className="border-t border-white/10">
						<div
							className={`${PAGE_X} flex flex-wrap items-center justify-between gap-x-6 py-0 text-sm text-site-mute`}
						>
							<p className="m-0 py-1">
								&copy; {new Date().getFullYear()} EasyEats
							</p>
							<Link
								to="/about"
								className="inline-flex min-h-[36px] items-center hover:text-white hover:underline"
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
		<div className="flex flex-col gap-0 [&_a]:text-site-mute [&_a:hover]:text-white">
			<h2 className="m-0 mb-1 text-[17px] font-medium text-white">{title}</h2>
			{children}
		</div>
	);
}
