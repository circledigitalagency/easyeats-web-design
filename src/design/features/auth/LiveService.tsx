import { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface Demo {
  who: string;
  message: string;
  lines: string[];
  total: number;
  eta: string;
}

/** Made-up orders for the brand panel. Not real data. */
const ORDERS: Demo[] = [
  { who: 'Naledi', message: 'Hi! 2 Margherita and a large chips please 🍕', lines: ['2 × Margherita', '1 × Large chips'], total: 248, eta: '20 min' },
  { who: 'Sipho', message: 'Can I get the family combo, no olives', lines: ['1 × Family combo', 'No olives'], total: 389, eta: '25 min' },
  { who: 'Aisha', message: 'One chicken wrap and a Coke zero 🙏', lines: ['1 × Chicken wrap', '1 × Coke zero'], total: 96, eta: '12 min' },
];

/** What happens at each beat. The scene loops through them for every order. */
const STEPS = ['typing', 'message', 'incoming', 'accepted', 'ready', 'done'] as const;
type Step = (typeof STEPS)[number];
const HOLD_MS: Record<Step, number> = { typing: 1300, message: 1500, incoming: 1700, accepted: 1500, ready: 1500, done: 1900 };
const at = (step: Step, from: Step) => STEPS.indexOf(step) >= STEPS.indexOf(from);

const W = 460;
const H = 384;

function useCountUp(target: number, ms = 800) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const next = Math.round(a + (target - a) * (1 - Math.pow(1 - t, 3)));
      setV(next);
      from.current = next;
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

/** Scale the fixed-size scene to whatever room the panel gives it. */
function useFit() {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.max(0.6, Math.min(el.clientWidth / W, el.clientHeight / H, 1.15)));
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { box, scale };
}

const rand = (n: number) => n.toLocaleString('en-ZA').replace(/\s/g, ' ');
const tiny = 'text-[10px] font-medium uppercase tracking-[0.16em] text-side-label';

/** Thin-bordered card that lights up when the order is "in" it. */
function Node({ lit, className, children }: { lit: boolean; className: string; children: React.ReactNode }) {
  return (
    <div
      className={`absolute overflow-hidden rounded-[14px] border p-3.5 backdrop-blur-xs transition-all duration-700 ${className} ${
        lit ? 'border-brand/60 bg-[#211a13]/90 shadow-[0_0_32px_rgba(242,140,40,0.22)]' : 'border-[#2E2822] bg-side-raised/70 opacity-70'
      }`}
    >
      {children}
    </div>
  );
}

/**
 * The login panel scene: an order travels along circuit lines through the EasyEats core
 * (WhatsApp message -> kitchen ticket -> money). Decorative only. With reduced motion it
 * shows one still frame.
 */
export default function LiveService() {
  const reduced = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const { box, scale } = useFit();
  const [i, setI] = useState(0);
  const [step, setStep] = useState<Step>(reduced ? 'ready' : 'typing');
  const [today, setToday] = useState(4820);
  const [orders, setOrders] = useState(37);

  useEffect(() => {
    if (reduced) return;
    const t = window.setTimeout(() => {
      const next = STEPS[(STEPS.indexOf(step) + 1) % STEPS.length];
      if (next === 'typing') setI((n) => (n + 1) % ORDERS.length);
      if (step === 'ready') {
        setToday((v) => v + ORDERS[i].total);
        setOrders((v) => v + 1);
      }
      setStep(next);
    }, HOLD_MS[step]);
    return () => window.clearTimeout(t);
  }, [step, i, reduced]);

  const o = ORDERS[i];
  const money = useCountUp(today);
  const aLit = step === 'typing' || step === 'message';
  const bLit = step === 'incoming' || step === 'accepted' || step === 'ready';
  const cLit = step === 'done';
  const hasTicket = at(step, 'incoming') && step !== 'done';
  const status = step === 'ready' ? 'Ready' : step === 'accepted' ? 'Accepted' : 'Incoming';
  const chip = step === 'ready' ? 'bg-st-ready-bg text-st-ready-fg' : step === 'accepted' ? 'bg-st-accepted-bg text-st-accepted-fg' : 'bg-st-incoming-bg text-st-incoming-fg';
  const progress = step === 'ready' ? 3 : step === 'accepted' ? 2 : 1;

  // Which circuit line carries a streak right now.
  const streak = reduced ? null : step === 'message' ? 'in' : step === 'incoming' ? 'kitchen' : step === 'done' ? 'money' : null;
  const L = { in: 'M230 96 V150', kitchen: 'M182 205 H117 a10 10 0 0 0 -10 10 V290', money: 'M278 205 H343 a10 10 0 0 1 10 10 V290' };

  return (
    <div ref={box} aria-hidden="true" className="relative min-h-[300px] w-full flex-1">
      <div className="absolute left-1/2 top-1/2" style={{ width: W, height: H, transform: `translate(-50%,-50%) scale(${scale})` }}>
        {/* circuit lines */}
        <svg className="absolute inset-0" width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none">
          {Object.entries(L).map(([k, d]) => (
            <path key={k} d={d} stroke="#3A2F25" strokeWidth="1.2" />
          ))}
          {[ [230, 96, aLit], [107, 290, bLit], [353, 290, cLit] ].map(([x, y, on]) => (
            <circle key={String(x)} cx={x as number} cy={y as number} r="3.2" fill={on ? '#F28C28' : '#3A2F25'} style={{ transition: 'fill .6s' }} />
          ))}
          {streak && (
            <path
              key={`${i}-${streak}`}
              d={L[streak]}
              pathLength={1}
              stroke="#FFB45E"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="0.2 1"
              className="animate-streak"
              style={{ filter: 'drop-shadow(0 0 5px rgba(242,140,40,.9))' }}
            />
          )}
        </svg>

        {/* the core */}
        <div className="pointer-events-none absolute" style={{ left: 230 - 150, top: 190 - 150, width: 300, height: 300 }}>
          <div className="absolute inset-0 animate-halo rounded-full" style={{ background: 'radial-gradient(circle, rgba(242,140,40,0.34), rgba(242,140,40,0) 62%)' }} />
        </div>
        <svg className="absolute animate-floaty" style={{ left: 170, top: 123 }} width="120" height="134" viewBox="0 0 120 134" fill="none">
          <defs>
            <linearGradient id="cTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFD08A" /><stop offset="1" stopColor="#F28C28" /></linearGradient>
            <linearGradient id="cLeft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F28C28" /><stop offset="1" stopColor="#A9500A" /></linearGradient>
            <linearGradient id="cRight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C9650F" /><stop offset="1" stopColor="#5E2E05" /></linearGradient>
          </defs>
          <path d="M10 38 L60 66 L60 124 L10 96 Z" fill="url(#cLeft)" />
          <path d="M110 38 L60 66 L60 124 L110 96 Z" fill="url(#cRight)" />
          <path d="M60 10 L110 38 L60 66 L10 38 Z" fill="url(#cTop)" />
          <g stroke="#fff" strokeOpacity=".4" strokeWidth=".9" strokeLinejoin="round">
            <path d="M60 10 L110 38 L110 96 L60 124 L10 96 L10 38 Z" />
            <path d="M10 38 L60 66 L110 38 M60 66 V124" />
          </g>
          {/* circuit traces on the faces, after the easyfind core */}
          <g stroke="#14110E" strokeOpacity=".55" strokeWidth="1.1" strokeLinecap="round">
            <path d="M22 62 L38 71 L38 90" />
            <path d="M98 62 L84 70 L84 98" />
            <path d="M60 24 L76 33 L60 42 L44 33 Z" strokeOpacity=".35" />
          </g>
          <g fill="#FFE9C9">
            <circle cx="38" cy="90" r="2" />
            <circle cx="84" cy="98" r="2" />
            <circle cx="60" cy="33" r="2.6" />
          </g>
        </svg>

        {/* A: the customer, on WhatsApp */}
        <Node lit={aLit} className="left-[40px] top-0 h-[96px] w-[380px]">
          <div className="flex items-center gap-2">
            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#25D366]">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4Z" /></svg>
            </span>
            <span className={tiny}>{o.who} · WhatsApp</span>
            <span className="flex-1" />
            <span className="text-[10px] text-side-label">12:4{i + 1}</span>
          </div>
          <div
            key={`m-${i}`}
            className="mt-2 inline-block max-w-full rounded-xl rounded-tl-sm bg-[#1F2C26] px-3 py-2 text-[13px] leading-snug text-[#E4F5EA]"
          >
            {step === 'typing' || step === 'done' ? (
              <span className="flex h-[18px] items-center gap-1">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="h-[6px] w-[6px] animate-bounce rounded-full bg-[#7FD9A0]" style={{ animationDelay: `${d * 140}ms` }} />
                ))}
              </span>
            ) : (
              <span className="animate-[fadeIn_.5s_ease]">{o.message}</span>
            )}
          </div>
        </Node>

        {/* B: the kitchen ticket */}
        <Node lit={bLit} className="left-0 top-[290px] h-[94px] w-[216px]">
          <div className="flex items-center gap-2">
            <span className={tiny}>Kitchen</span>
            <span className="flex-1" />
            {hasTicket && <span className={`rounded-full px-2 py-px text-[10px] font-bold transition-colors duration-500 ${chip}`}>{status}</span>}
          </div>
          {hasTicket ? (
            <>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="font-sans text-[13px] font-bold text-white">#{1040 + i * 7 + orders - 37}</span>
                <span className="truncate text-[12px] text-side-text">{o.lines[0]}</span>
              </div>
              <div className="mt-2.5 flex gap-1">
                {[1, 2, 3].map((n) => (
                  <span key={n} className={`h-1 flex-1 rounded-full transition-colors duration-700 ${n <= progress ? 'bg-brand' : 'bg-[#2E2822]'}`} />
                ))}
              </div>
            </>
          ) : (
            <div className="mt-2.5 flex flex-col gap-1.5">
              <span className="h-2 w-3/4 rounded-sm bg-[#2A241D]" />
              <span className="h-2 w-1/2 rounded-sm bg-[#2A241D]" />
            </div>
          )}
        </Node>

        {/* C: the money */}
        <Node lit={cLit} className="left-[244px] top-[290px] h-[94px] w-[216px]">
          <div className="flex items-center gap-2">
            <span className={tiny}>Today so far</span>
            <span className="flex-1" />
            <span className="h-[7px] w-[7px] animate-pulseRing rounded-full bg-good-bright" />
          </div>
          <div className="mt-1 font-sans text-[26px] font-bold leading-none tracking-tight text-white tabular-nums">R {rand(money)}</div>
          <div className="mt-1.5 text-[11px] text-side-text">
            <span className="tabular-nums">{orders}</span> orders
          </div>
        </Node>
      </div>
    </div>
  );
}
