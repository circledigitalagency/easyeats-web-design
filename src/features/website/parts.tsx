import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function WhatsAppIcon({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3a9 9 0 00-7.8 13.5L3 21l4.7-1.2A9 9 0 1012 3z" />
      <path d="M9 8.5c-.4 1.6.5 3.4 2 4.8s3.3 2.3 4.5 1.9c.5-.2.7-.8.4-1.2l-1-1.3c-.3-.3-.7-.3-1-.1l-.5.3c-.8-.3-1.7-1.2-2-2l.4-.5c.2-.3.2-.7 0-1L10.5 8c-.4-.4-1-.2-1.5.5z" />
    </svg>
  );
}

/** The store with a plus: "list your restaurant". Drawn here so it stays sharp at any size. */
export function StoreIcon({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 760 810" xmlns="http://www.w3.org/2000/svg">
      <path d="M40 352 128 195Q142 172 170 172H530Q558 172 572 195L700 352Z" className="fill-[var(--s-text)]" />
      <rect x="105" y="400" width="530" height="365" rx="40" className="fill-[var(--s-text)]" />
      <path d="M40 352H700C700 420 650 468 585 468 520 468 480 430 475 397 470 430 430 468 370 468 310 468 265 430 262 397 255 430 215 468 155 468 90 468 40 420 40 352Z" className="fill-[var(--s-panel2)]" />
      <path d="M303 765V650Q303 600 353 600H385Q435 600 435 650V765Z" className="fill-[var(--s-panel2)]" />
      <circle cx="608" cy="150" r="108" fill="#F4721E" />
      <rect x="558" y="139" width="100" height="22" rx="3" className="fill-[var(--s-num)]" />
      <rect x="597" y="100" width="22" height="100" rx="3" className="fill-[var(--s-num)]" />
    </svg>
  );
}

const BASE = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[3px] px-5 text-[15px] font-medium transition-colors';
const VARIANT = {
  dark: 'bg-[var(--s-btn)] text-[var(--s-btn-fg)] hover:opacity-90',
  outline: 'border border-[var(--s-text)] text-[var(--s-text)] hover:bg-[var(--s-text)] hover:text-[var(--s-page)]',
  orange: 'bg-[#F4721E] text-[#1A1A1A] hover:bg-[#E5650F]',
} as const;

/** A button that is really a link. `to` is a page in this app, `href` is somewhere else, `onClick` does something on this page. */
export function ButtonLink({ to, href, onClick, variant = 'dark', children, className = '' }: { to?: string; href?: string; onClick?: () => void; variant?: keyof typeof VARIANT; children: ReactNode; className?: string }) {
  const cls = `${BASE} ${VARIANT[variant]} ${className}`;
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  ) : to ? (
    <Link to={to} className={cls}>
      {children}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {children}
    </a>
  );
}

/** Sets the tab title and the search description for a page. */
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    document.title = title;
    let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.name = 'description';
      document.head.appendChild(tag);
    }
    tag.content = description;
  }, [title, description]);
}

export const PAGE_X = 'mx-auto w-full max-w-[1600px] px-5 sm:px-10 lg:px-16';
export const EYEBROW = 'm-0 text-[13px] font-normal uppercase tracking-wide text-[var(--s-muted)] sm:text-sm';
