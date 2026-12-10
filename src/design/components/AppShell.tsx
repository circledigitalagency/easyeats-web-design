import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

/** Side menu + page. The menu stacks above the content on narrow screens. */
export default function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-page md:flex-row md:items-stretch">
      <aside className="w-full flex-none bg-side md:sticky md:top-0 md:h-screen md:w-[264px] md:self-start">
        <Sidebar />
      </aside>
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  );
}
