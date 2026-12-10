import { formatShort, summarizeDays } from './dates';
import { AUDIENCE_LABEL, describeGroup, NO_RULES, WHOLE_MENU, type PromotionInput, type PromoStatus } from './types';

export const itemsText = (items: string[]) => (items.includes(WHOLE_MENU) ? WHOLE_MENU : items.join(', '));

/** The short facts shown under a promotion's name. */
export function tags(p: PromotionInput): string[] {
  const out: string[] = [];
  if (p.type === 'Happy Hour') out.push(`${summarizeDays(p.days)} ${p.from}–${p.until}`);
  if (p.type === 'Buy X Get Y') out.push(`Buy ${p.buyX} Get ${p.getY}`);
  if (p.type === 'Coupon') out.push(p.couponMode === 'shareable' ? 'Shareable code' : 'Unique one-time codes');
  out.push(p.audience === 'Custom group' ? describeGroup(p.custom ?? NO_RULES) : AUDIENCE_LABEL[p.audience]);
  if (p.recurring) out.push(`Repeats ${p.repeat}`);
  if (!p.showOnWhatsApp) out.push('Hidden on WhatsApp');
  if ((p.type === 'Percentage' || p.type === 'Coupon') && p.minSpend > 0) out.push(`Min spend R${p.minSpend}`);
  return out;
}

/** What the customer reads in WhatsApp (FR-242, FR-260, FR-261). */
export function previewBody(p: PromotionInput): string {
  const what = p.items.includes(WHOLE_MENU) ? 'your order' : itemsText(p.items) || 'selected items';
  const min = p.minSpend > 0 ? ` when you spend R${p.minSpend} or more` : '';
  switch (p.type) {
    case 'Percentage':
      return `${p.pct}% off ${what}${min}.`;
    case 'Happy Hour':
      return `${p.pct}% off ${what}, ${summarizeDays(p.days)}, ${p.from}–${p.until}.`;
    case 'Coupon':
      return `Use code ${p.couponMode === 'shareable' ? p.code.toUpperCase() || 'YOURCODE' : 'your personal code'} for ${p.pct}% off${p.minSpend > 0 ? ` orders over R${p.minSpend}` : ''}.`;
    case 'Buy X Get Y':
      return `Buy ${p.buyX} get ${p.getY} free on ${what}.`;
  }
}

export const previewUntil = (p: Pick<PromotionInput, 'end'>) => (p.end ? `Until ${formatShort(p.end)}` : '');

export const STATUS_STYLE: Record<PromoStatus, { accent: string; chip: string }> = {
  Active: { accent: '#3E9B4F', chip: 'bg-st-accepted-bg text-st-accepted-fg' },
  Scheduled: { accent: '#3B82F6', chip: 'bg-st-ready-bg text-st-ready-fg' },
  Draft: { accent: '#8B5CF6', chip: 'bg-[#EDE5FD] text-[#5B21B6]' },
  Expired: { accent: '#B8B0A5', chip: 'bg-st-completed-bg text-st-completed-fg' },
  Deactivated: { accent: '#D0342C', chip: 'bg-bad-tint text-st-declined-fg' },
};

export const TYPE_ICON: Record<string, string> = {
  Percentage: 'M19 5L5 19M8 9a1.8 1.8 0 1 0 0-.01M16 18a1.8 1.8 0 1 0 0-.01',
  'Happy Hour': 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  Coupon: 'M3 9V7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2a2.5 2.5 0 0 0 0 5v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a2.5 2.5 0 0 0 0-5zM14 6v12',
  'Buy X Get Y': 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1-3-5-3-5-1s3 1 5 1c2 0 5 1 5-1s-4-2-5 1',
};

export const TypeIcon = ({ type, size = 20 }: { type: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={TYPE_ICON[type]} />
  </svg>
);
