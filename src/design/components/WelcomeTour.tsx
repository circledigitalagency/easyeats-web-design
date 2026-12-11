import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useInRouterContext, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import type { Permission } from '../features/auth/permissions';
import Icon from './Icon';
import { dash } from '../integration/routes';

interface TourStep {
  title: string;
  body: string;
  /** Shown only to people who have this permission. */
  needs?: Permission;
  /** The part of the screen to point at (a data-tour value). With no target the card sits in the middle. */
  target?: string;
  /** The page to open first, as one of our short paths. */
  route?: string;
}

const STEPS: TourStep[] = [
  { title: 'Welcome to EasyEats', body: 'This is where you run your restaurant. We will walk through the main places one by one. It takes under a minute, and you can skip it at any time.' },
  { title: 'Your store', target: 'store', body: 'This shows the store you are looking at. If you have more than one franchise, switch between them here.' },
  { title: 'Menu', needs: 'menu.view', route: '/menu', target: 'nav-/menu', body: 'Your items and option groups live here. When something runs out, mark it unavailable so customers cannot order it.' },
  { title: 'Add an item', needs: 'menu.manage', route: '/menu', target: 'menu-add', body: 'Add a new item with its price, category and a picture. Pick the picture from our ready-made ones.' },
  { title: 'Users', needs: 'users.invite', route: '/users', target: 'nav-/users', body: 'Add your store managers, salespeople and other owners here, and choose which store each one can see. People you add get an email to finish setting up.' },
  { title: 'Add a user', needs: 'users.invite', route: '/users', target: 'users-add', body: 'Press this to invite someone. You can switch a person off later without deleting them, and delete people who are no longer needed.' },
  { title: 'Add a franchise', needs: 'franchise.manage', route: '/franchise', target: 'franchise-add', body: 'Opening another location? Add it here. Tell us about the owners, the business and the address, and our team checks it before it starts trading.' },
  { title: 'Operating hours', needs: 'franchise.manage', route: '/franchise', target: 'franchise-hours', body: 'Press the clock to set the days and times each location is open. Customers can only order while you are open. Hours can be set once a franchise is approved.' },
  { title: 'Dashboard', needs: 'dashboard.view', route: '/', target: 'nav-/', body: 'Sales, orders and busy times at a glance. Choose the stores and dates you care about.' },
  { title: 'Transactions', needs: 'orders.view', route: '/orders', target: 'nav-/orders', body: 'Paid orders arrive here. The number shows how many are waiting for you.' },
  { title: 'Order tabs', needs: 'orders.view', route: '/orders', target: 'orders-tabs', body: 'New orders sit under Incoming. Accept or decline each one before the timer runs out, mark it Ready when the food is done, and enter the 4-digit number the customer gives you at the counter to complete it.' },
  { title: 'Push alerts', needs: 'orders.view', route: '/orders', target: 'orders-push', body: 'Switch this on to get a browser alert whenever a new order comes in, so you do not have to watch the screen.' },
  { title: 'Promotions', needs: 'promotions.view', route: '/promotions', target: 'nav-/promotions', body: 'Discounts, coupons and happy hours. Customers see them when they ask for Promos on WhatsApp.' },
  { title: 'Create a promotion', needs: 'promotions.manage', route: '/promotions', target: 'promo-create', body: 'Set it up in a few steps and see how it will look to customers before it goes live.' },
  { title: 'Reports', needs: 'reports.view', route: '/reports', target: 'nav-/reports', body: 'Go deeper into sales, customers and what is selling. Export what you see as a CSV or PDF.' },
  { title: 'Payments', needs: 'payments.view', route: '/payments', target: 'nav-/payments', body: 'See what you have earned, what has been paid out, and your banking details.' },
  { title: 'Support', needs: 'support.view', route: '/cases', target: 'nav-/cases', body: 'If something is wrong, open a support case here. The number shows cases waiting for you.' },
];

const ICON_BTN = 'inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors';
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

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}
const PAD = 6;
const CARD_W = 340;

/** Finds the target on screen, waiting a moment for the page to open. Gives null if it is not there (small screens hide the side menu). */
function useTarget(target: string | undefined, key: unknown) {
  const [box, setBox] = useState<Box | null>(null);
  useLayoutEffect(() => {
    if (!target) {
      setBox(null);
      return;
    }
    let tries = 0;
    let timer = 0;
    let scrolled = false;
    const measure = () => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${target}"]`);
      const r = el?.getBoundingClientRect();
      if (el && r && r.width > 0 && r.height > 0) {
        if (!scrolled) {
          scrolled = true;
          el.scrollIntoView({ block: 'center', behavior: 'auto' });
          return measure();
        }
        setBox({ top: r.top, left: r.left, width: r.width, height: r.height });
      } else {
        setBox(null);
      }
    };
    const find = () => {
      measure();
      if (!document.querySelector(`[data-tour="${target}"]`) && tries++ < 20) timer = window.setTimeout(find, 100);
    };
    find();
    const again = () => measure();
    window.addEventListener('resize', again);
    window.addEventListener('scroll', again, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', again);
      window.removeEventListener('scroll', again, true);
    };
  }, [target, key]);
  return box;
}

/** A guided tour. Opens by itself the first time someone signs in on this device, and again from "Take a tour" in the side menu. Each step opens its page and points at the real button or menu item. */
export default function WelcomeTour() {
  const { user, can } = useAuth();
  const inRouter = useInRouterContext();
  if (!inRouter) return null;
  return <Tour user={user} can={can} />;
}

function Tour({ user, can }: { user: ReturnType<typeof useAuth>['user']; can: ReturnType<typeof useAuth>['can'] }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const steps = useMemo(() => STEPS.filter((s) => !s.needs || can(s.needs)), [can]);
  const step = steps[Math.min(i, steps.length - 1)];
  const box = useTarget(open ? step.target : undefined, `${i}:${open}`);
  const card = useRef<HTMLDivElement>(null);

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

  const done = useCallback(() => {
    if (user) write(user.id);
    setOpen(false);
  }, [user]);
  const go = useCallback(
    (n: number) => {
      const next = steps[n];
      if (next?.route) navigate(dash(next.route));
      setI(n);
    },
    [steps, navigate],
  );
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') done();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, done]);
  useEffect(() => {
    if (open) card.current?.focus();
  }, [open, i]);
  // Finishing leaves the person on the first page they can use, not wherever the tour ended.
  const finish = () => {
    done();
    const home = steps.find((s) => s.route);
    if (home?.route) navigate(dash(home.route));
  };

  if (!open || !user) return null;
  const last = i >= steps.length - 1;

  // Put the card beside the target: to its right when there is room (the side menu), otherwise below, otherwise above.
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(CARD_W, vw - 24);
  let style: React.CSSProperties = { width: w, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
  if (box) {
    const right = box.left + box.width + PAD + 16;
    if (right + w + 12 <= vw) style = { width: w, left: right, top: Math.max(12, Math.min(box.top + box.height / 2 - 70, vh - 260)) };
    else if (box.top + box.height + PAD + 16 + 220 <= vh) style = { width: w, left: Math.max(12, Math.min(box.left, vw - w - 12)), top: box.top + box.height + PAD + 16 };
    else style = { width: w, left: Math.max(12, Math.min(box.left, vw - w - 12)), bottom: vh - box.top + PAD + 16 };
  }

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Stops clicks reaching the page while the tour is open. */}
      <div className="absolute inset-0" aria-hidden="true" />
      {box ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-xl ring-2 ring-brand transition-all duration-200"
          style={{ top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2, boxShadow: '0 0 0 9999px rgba(20,17,14,0.62)' }}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-[rgba(20,17,14,0.62)]" />
      )}
      <div ref={card} tabIndex={-1} role="dialog" aria-modal="true" aria-label={step.title} style={style} className="absolute rounded-2xl bg-white p-5 shadow-2xl outline-hidden">
        <div className="mb-1 text-xs font-bold uppercase tracking-wider text-ink-muted">
          Step {i + 1} of {steps.length}
        </div>
        <h2 className="m-0 mb-2 font-display text-xl font-normal">{step.title}</h2>
        <p className="m-0 text-[15px] leading-relaxed text-ink-soft">{step.body}</p>
        <div className="mt-4 flex items-center gap-2">
          <span className="flex flex-1 items-center gap-1" aria-hidden="true">
            {steps.map((_, n) => (
              <span key={n} className={`h-1.5 rounded-full transition-all ${n === i ? 'w-4 bg-brand' : 'w-1.5 bg-line-strong'}`} />
            ))}
          </span>
          {!last && (
            <button type="button" onClick={done} aria-label="Skip the tour" title="Skip the tour" className={`${ICON_BTN} text-ink-soft hover:bg-page`}>
              <Icon name="close" size={20} strokeWidth={2.4} />
            </button>
          )}
          {i > 0 && (
            <button type="button" onClick={() => go(i - 1)} aria-label="Back" title="Back" className={`${ICON_BTN} border border-[#D9D1C5] bg-white hover:bg-page`}>
              <Icon name="arrowLeft" size={20} strokeWidth={2.4} />
            </button>
          )}
          <button type="button" onClick={() => (last ? finish() : go(i + 1))} aria-label={last ? 'Get started' : 'Next'} title={last ? 'Get started' : 'Next'} className={`${ICON_BTN} bg-brand text-brand-ink hover:bg-[#D9731A]`}>
            <Icon name={last ? 'check' : 'arrowRight'} size={20} strokeWidth={2.6} />
          </button>
        </div>
      </div>
    </div>
  );
}
