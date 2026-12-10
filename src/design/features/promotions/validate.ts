import { addDays, todayISO } from './dates';
import { DESCRIPTION_MAX, groupIsEmpty, NAME_MAX, type PromotionInput } from './types';

export type Errors = Record<string, string>;

const whole = (n: number) => Number.isInteger(n);

export const COUPON_PATTERN = /^[A-Z0-9]{5,20}$/;

interface Ctx {
  today?: string;
  /** Editing an Active promotion: its start date is already in the past and is locked (FR-239). */
  startLocked?: boolean;
}

/** One rule set for the form and the server, so they cannot disagree. Returns field -> message. */
export function validatePromotion(p: PromotionInput, ctx: Ctx = {}): Errors {
  const e: Errors = {};
  const today = ctx.today ?? todayISO();
  const draft = !!p.draft;

  if ((p.description ?? '').trim().length > DESCRIPTION_MAX) e.description = `Keep the description to ${DESCRIPTION_MAX} characters`;
  if (!p.name.trim()) e.name = 'Give the promotion a name';
  else if (p.name.trim().length > NAME_MAX) e.name = `Keep the name to ${NAME_MAX} characters`;

  // A draft only needs a name. Everything else is checked when it is published.
  if (draft) return e;

  if (p.audience === 'Custom group' && (!p.custom || groupIsEmpty(p.custom))) e.audience = 'Pick at least one rule, or choose a ready-made group';

  if (p.type !== 'Buy X Get Y') {
    // FR-203: more than 0, up to 100.
    if (!(p.pct > 0 && p.pct <= 100)) e.pct = 'Enter a discount from 1 to 100';
  }
  if (p.type === 'Percentage' || p.type === 'Coupon') {
    if (!(p.minSpend >= 0)) e.minSpend = 'Minimum spend cannot be negative'; // FR-226
  }

  if (p.type === 'Happy Hour') {
    if (!p.days.some(Boolean)) e.days = 'Pick at least one day';
    if (!p.from || !p.until) e.from = 'Set both times';
    else if (p.until <= p.from) e.from = 'The end time must be after the start time'; // FR-207
  }

  if (p.type === 'Coupon') {
    if (p.couponMode === 'shareable') {
      if (!COUPON_PATTERN.test(p.code)) e.code = 'Use 5 to 20 capital letters or numbers, no spaces'; // FR-210
      if (!(p.limit >= 1 && whole(p.limit))) e.limit = 'Enter a whole number, 1 or more';
    } else if (!(p.limit >= 1 && p.limit <= 5000 && whole(p.limit))) e.limit = 'Enter a whole number from 1 to 5,000';
  }

  if (p.type === 'Buy X Get Y') {
    if (!(p.buyX >= 1 && whole(p.buyX))) e.buyX = 'Enter a whole number, 1 or more'; // FR-214
    if (!(p.getY >= 1 && whole(p.getY))) e.getY = 'Enter a whole number, 1 or more';
  }

  if (p.appliesTo !== 'all' && p.items.length === 0) e.items = p.appliesTo === 'categories' ? 'Pick at least one category' : 'Pick at least one item';

  if (!p.start) e.start = 'Choose a start date';
  else if (!ctx.startLocked && p.start < today) e.start = 'The start date cannot be in the past'; // FR-216
  if (!p.end) e.end = 'Choose an end date';
  else if (p.start && p.end <= p.start) e.end = `The end date must be after the start date (${addDays(p.start, 1)} or later)`; // FR-217

  return e;
}
