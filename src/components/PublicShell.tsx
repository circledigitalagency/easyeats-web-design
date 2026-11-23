import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

/** Header and footer for pages anyone can open, signed in or not. */
export default function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-page">
      <header className="border-b border-line bg-page">
        <div className="mx-auto flex h-[72px] max-w-[1120px] items-center gap-6 px-6">
          <Link to="/login" aria-label="EasyEats home" className="font-display text-[26px] font-extrabold tracking-tight">
            Easy<span className="text-brand">Eats</span>
          </Link>
          <span className="flex-1" />
          <Link to="/support" className="hidden min-h-[44px] items-center px-2 text-[15px] font-semibold sm:inline-flex">
            Get support
          </Link>
          <Link to="/login" className="inline-flex min-h-[44px] items-center rounded-xl bg-[#14110E] px-5 text-[15px] font-bold text-white hover:bg-[#2A241D]">
            Sign in
          </Link>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-6 gap-y-1 px-6 py-5 text-[13px] text-ink-muted">
          <span>© EasyEats</span>
          <span className="flex-1" />
          <Link to="/terms" className="hover:underline">
            Terms
          </Link>
          <a href="/popia" target="_blank" rel="noreferrer" className="hover:underline">
            POPIA notice
          </a>
        </div>
      </footer>
    </div>
  );
}
