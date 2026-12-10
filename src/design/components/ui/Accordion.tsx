import { useId, type ReactNode } from 'react';
import Icon from '../Icon';

interface Props {
  title: string;
  /** One line shown while the section is closed, so it can be read without opening it. */
  summary?: string;
  badge?: string;
  hint?: string;
  open: boolean;
  onToggle: () => void;
  children?: ReactNode;
  className?: string;
}

/** A card whose body folds away. The header is the button. */
export default function Accordion({ title, summary, badge, hint, open, onToggle, children, className = '' }: Props) {
  const id = useId();
  return (
    <section aria-label={title} className={`rounded-2xl border border-line bg-white shadow-card ${className}`}>
      <h3 className="m-0">
        <button type="button" id={`${id}-h`} aria-expanded={open} aria-controls={`${id}-b`} onClick={onToggle} className="flex w-full items-center gap-3 rounded-2xl px-5 py-4 text-left hover:bg-page/60 sm:px-6">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-heading text-lg font-normal tracking-tight">{title}</span>
            {!open && summary && <span className="truncate text-[13px] text-ink-muted">{summary}</span>}
            {open && hint && <span className="text-[13px] font-normal leading-relaxed text-ink-muted">{hint}</span>}
          </span>
          {badge && <span className="hidden flex-none items-center rounded-full bg-brand-tint px-3 py-1 text-xs font-bold text-brand-deep sm:inline-flex">{badge}</span>}
          <span aria-hidden="true" className={`flex-none text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}>
            <Icon name="chevronDown" size={20} strokeWidth={2} />
          </span>
        </button>
      </h3>
      {open && (
        <div id={`${id}-b`} role="region" aria-labelledby={`${id}-h`} className="flex flex-col gap-5 border-t border-line-soft px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
          {children}
        </div>
      )}
    </section>
  );
}
