/**
 * PublicPageShell — common header/footer chrome for the public landing-area
 * pages (FR-757, FR-758, FR-759).
 *
 * Provides:
 *  - An accessible EasyEats logo/home link in the header (FR-757) that returns
 *    to the landing page.
 *  - A common footer with Terms & Conditions of service and POPIA compliance
 *    links (FR-758) bound to their routes, and Become a member (FR-759).
 *
 * Internal public destinations open in the same tab (FR-717). The displayed
 * contact email and Contact us / Locate us controls are intentionally excluded
 * (FR-716).
 */
import { Link } from "react-router-dom";

const FOOTER_LINKS = [
  { to: "/terms-and-conditions", label: "Terms & Conditions of service" }, // FR-758 / FR-666
  { to: "/popia", label: "POPIA compliance" }, // FR-758 / FR-668
  { to: "/membership", label: "Become a member" }, // FR-759 / FR-662
];

const PublicPageShell = ({ children }) => {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#f3f3f3] text-[#0f172a]">
      <header className="w-full bg-[#06122b] text-white">
        <div className="mx-auto flex min-h-[46px] max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* FR-757: accessible logo/home link returning to the landing page. */}
          <Link
            to="/"
            aria-label="EasyEats home"
            className="text-[16px] font-semibold tracking-[0.2px] text-white hover:text-white"
          >
            EasyEats
          </Link>

          <nav className="flex items-center gap-6 text-[12px] font-normal">
            <Link to="/" className="text-white hover:text-white">
              Home
            </Link>
            <Link to="/support" className="text-white hover:text-white">
              Get support
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-auto flex-shrink-0 bg-[#06122b] text-white">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-10 px-4 py-8 sm:px-6 md:grid-cols-3">
          <div />
          <div />
          <div>
            <h4 className="text-[22px] font-semibold text-white">Quick Links</h4>
            <nav className="mt-5 space-y-4 text-[14px] text-white/80">
              {FOOTER_LINKS.map(({ to, label }) => (
                <Link key={to} to={to} className="block hover:text-white">
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicPageShell;
