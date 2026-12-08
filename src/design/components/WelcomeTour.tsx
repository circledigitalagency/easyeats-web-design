import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../features/auth/AuthContext';
import type { Permission } from '../features/auth/permissions';
import { Modal } from './ui/Dialog';

interface TourStep {
  title: string;
  body: string;
  /** Shown only to people who have this permission. */
  needs?: Permission;
}

const STEPS: TourStep[] = [
  { title: 'Welcome to EasyEats', body: 'This is where you run your restaurant on EasyEats. Here is a quick look at the main places. It takes under a minute, and you can skip it.' },
  { title: 'Orders', needs: 'orders.view', body: 'Paid orders arrive under Incoming. Accept or decline each one before the timer runs out. When the food is ready, mark it Ready, and enter the 4-digit number the customer gives you at the counter to complete it.' },
  { title: 'Menu', needs: 'menu.view', body: 'Your items and groups live here. When something runs out, mark it unavailable so customers cannot order it. Declining an order for stock takes you straight here.' },
  { title: 'Promotions', needs: 'promotions.view', body: 'Create discounts, see how they look to customers before they go live, and check how each one is performing.' },
  { title: 'Dashboard and Reports', needs: 'dashboard.view', body: 'See sales, orders and busy times at a glance. Choose the stores and dates you care about, and export what you see as a CSV or PDF.' },
  { title: 'Support', needs: 'support.view', body: 'If something is wrong, open a support case. The side menu shows a badge when we reply.' },
];

const BTN = 'inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 text-[15px] font-bold transition-colors';
const KEY = (id: string) => `ee-tour:${id}`;
export const TOUR_EVENT = 'ee:tour';

const read = (id: string) => {
  try {
    return localStorage.getItem(KEY(id));
  } catch {
    return 'seen'; // storage is blocked: do not nag on every page
  }
};
const write = (id: string) => {
  try {
    localStorage.setItem(KEY(id), 'seen');
  } catch {
    /* nothing to do */
  }
};

/** A short Next / Skip tour. Opens by itself the first time someone signs in on this device, and again from "Take a tour" in the side menu. */
export default function WelcomeTour() {
  const { user, can } = useAuth();
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const steps = useMemo(() => STEPS.filter((s) => !s.needs || can(s.needs)), [can]);

  useEffect(() => {
    if (user && !read(user.id)) setOpen(true);
  }, [user]);
  useEffect(() => {
    const on = () => {
      setI(0);
      setOpen(true);
    };
    window.addEventListener(TOUR_EVENT, on);
    return () => window.removeEventListener(TOUR_EVENT, on);
  }, []);

  if (!open || !user) return null;
  const done = () => {
    write(user.id);
    setOpen(false);
  };
  const step = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;

  return (
    <Modal
      title={step.title}
      onClose={done}
      footer={
        <>
          <span className="flex flex-1 items-center gap-1.5" aria-label={`Step ${i + 1} of ${steps.length}`}>
            {steps.map((_, n) => (
              <span key={n} className={`h-2 rounded-full transition-all ${n === i ? 'w-5 bg-brand' : 'w-2 bg-line-strong'}`} />
            ))}
          </span>
          {!last && (
            <button type="button" onClick={done} className={`${BTN} text-ink-soft hover:bg-page`}>
              Skip
            </button>
          )}
          {i > 0 && (
            <button type="button" onClick={() => setI(i - 1)} className={`${BTN} border border-[#D9D1C5] bg-white hover:bg-page`}>
              Back
            </button>
          )}
          <button type="button" onClick={() => (last ? done() : setI(i + 1))} className={`${BTN} bg-brand text-brand-ink hover:bg-[#D9731A]`}>
            {last ? 'Get started' : 'Next'}
          </button>
        </>
      }
    >
      <p className="m-0 text-[15px] leading-relaxed text-ink-soft">{step.body}</p>
    </Modal>
  );
}
