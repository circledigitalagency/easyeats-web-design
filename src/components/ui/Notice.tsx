import type { ReactNode } from 'react';
import Icon from '../Icon';

const TONE = { bad: 'bg-bad-tint text-[#8F1F18]', warn: 'bg-warn-tint text-[#7A3E06]', good: 'bg-[#DCFCE7] text-[#166534]', info: 'bg-[#DBEAFE] text-[#1E40AF]' } as const;

export default function Notice({ tone = 'bad', children }: { tone?: keyof typeof TONE; children: ReactNode }) {
  return (
    <div role={tone === 'good' ? 'status' : 'alert'} className={`flex gap-2.5 rounded-[14px] px-4 py-3.5 text-sm font-medium leading-relaxed ${TONE[tone]}`}>
      <Icon name="warning" size={18} strokeWidth={2.3} className="mt-0.5 flex-none" />
      <span>{children}</span>
    </div>
  );
}
