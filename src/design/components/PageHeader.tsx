import type { ReactNode } from 'react';
import { useDocumentTitle } from '../lib/useDocumentTitle';

interface Props {
  title: string;
  /** Right-hand controls (filters, store select, export...). */
  children?: ReactNode;
  /** Optional line under the title row. */
  description?: string;
  /** Rendered at the bottom edge of the header (for tabs). */
  footer?: ReactNode;
}

export default function PageHeader({ title, children, description, footer }: Props) {
  useDocumentTitle(title);
  return (
    <header className="flex flex-col gap-2.5 border-b border-line bg-white px-8 pt-5">
      <nav aria-label="Breadcrumb" className="text-[13px] text-ink-muted">
        Home <span aria-hidden="true">/</span> <span className="font-semibold text-ink">{title}</span>
      </nav>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <h1 className="m-0 font-display text-[30px] font-extrabold tracking-tight">{title}</h1>
        {children}
      </div>
      {description && <p className="m-0 text-sm text-ink-muted">{description}</p>}
      {footer ?? <div className="pb-5" />}
    </header>
  );
}
