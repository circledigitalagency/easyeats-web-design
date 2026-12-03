import type { ReactNode } from 'react';
import Icon from '../Icon';

const TONE = { bad: 'bg-bad-tint text-st-declined-fg', warn: 'bg-warn-tint text-st-incoming-fg', good: 'bg-st-accepted-bg text-st-accepted-fg', info: 'bg-st-ready-bg text-st-ready-fg' } as const;

export default function Notice({ tone = 'bad', children }: { tone?: keyof typeof TONE; children: ReactNode }) {
  return (
    <div role={tone === 'good' ? 'status' : 'alert'} className={`flex gap-2.5 rounded-[14px] px-4 py-3.5 text-sm font-medium leading-relaxed ${TONE[tone]}`}>
      <Icon name="warning" size={18} strokeWidth={2.3} className="mt-0.5 flex-none" />
      <span>{children}</span>
    </div>
  );
}
