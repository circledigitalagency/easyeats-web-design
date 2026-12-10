import { useEffect, type ReactNode } from 'react';
import Sidebar from '../components/Sidebar';
import WelcomeTour from '../components/WelcomeTour';
import ScrollToTop from '../components/ScrollToTop';
import DesignProviders from './DesignProviders';

/**
 * The frame for every /dashboard page: our side menu, and the page beside it. It also scopes our styles to
 * this part of the app (.ee-design) and sets the 14px root size our screens were built on while it is showing,
 * so their public pages and anything outside /dashboard are not affected.
 */
export default function DesignShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.add('ee-compact');
    return () => document.documentElement.classList.remove('ee-compact');
  }, []);
  return (
    <DesignProviders>
      <div className="ee-design flex min-h-screen flex-col md:flex-row md:items-stretch">
        <aside className="w-full flex-none bg-side md:sticky md:top-0 md:h-screen md:w-[264px] md:self-start">
          <Sidebar />
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
        <WelcomeTour />
        <ScrollToTop />
      </div>
    </DesignProviders>
  );
}
