import { STATUS, type Author, type CaseStatus } from './types';

export function StatusChip({ status }: { status: CaseStatus }) {
  const s = STATUS[status];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-bold" style={{ backgroundColor: s.bg, color: s.fg }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={s.icon} />
      </svg>
      {s.label}
    </span>
  );
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');

export function Avatar({ author }: { author: Author }) {
  return (
    <span aria-hidden="true" className={`flex h-10 w-10 flex-none items-center justify-center rounded-full font-sans text-[13px] font-bold ${author.role === 'support' ? 'bg-brand-ink text-white' : 'bg-brand-tint text-brand-deep'}`}>
      {initials(author.name)}
    </span>
  );
}
