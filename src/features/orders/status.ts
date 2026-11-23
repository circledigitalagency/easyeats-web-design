import type { OrderStatus } from './types';

/**
 * Status colours are fixed by BRULE-T-009. Class names are written out in full so
 * Tailwind can see them. Colour is never the only signal: every state has a text label.
 */
export const STATUS: Record<
  OrderStatus,
  { label: string; chip: string; accent: string; card: string; ink: string; due: string }
> = {
  incoming: {
    label: 'Incoming',
    chip: 'bg-st-incoming-bg text-st-incoming-fg',
    accent: 'border-t-st-incoming-accent',
    card: 'bg-white',
    ink: 'text-ink',
    due: 'text-good',
  },
  accepted: {
    label: 'Accepted',
    chip: 'bg-st-accepted-bg text-st-accepted-fg',
    accent: 'border-t-st-accepted-accent',
    card: 'bg-white',
    ink: 'text-ink',
    due: 'text-good',
  },
  ready: {
    label: 'Ready',
    chip: 'bg-st-ready-bg text-st-ready-fg',
    accent: 'border-t-st-ready-accent',
    card: 'bg-white',
    ink: 'text-ink',
    due: 'text-good',
  },
  completed: {
    label: 'Completed',
    chip: 'bg-st-completed-bg text-st-completed-fg',
    accent: 'border-t-st-completed-accent',
    card: 'bg-[#F1EEE9]',
    ink: 'text-ink-soft',
    due: 'text-ink-soft',
  },
  declined: {
    label: 'Declined',
    chip: 'bg-st-declined-bg text-st-declined-fg',
    accent: 'border-t-st-declined-accent',
    card: 'bg-white',
    ink: 'text-ink',
    due: 'text-ink-muted',
  },
};

export const TABS: { key: OrderStatus; label: string }[] = [
  { key: 'incoming', label: 'Incoming' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'ready', label: 'Ready' },
  { key: 'completed', label: 'Completed' },
  { key: 'declined', label: 'Declined' },
];
