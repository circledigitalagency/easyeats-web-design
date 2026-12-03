import type { ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[20px] border border-line bg-white p-6 shadow-card ${className}`}>{children}</section>;
}

export function CardTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <h2 className="m-0 font-heading text-lg font-normal tracking-tight">{title}</h2>
      {subtitle && <span className="text-[13px] text-ink-muted">{subtitle}</span>}
    </div>
  );
}
