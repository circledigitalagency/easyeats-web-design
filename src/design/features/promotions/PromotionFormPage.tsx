import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { useStore } from '../../components/StoreContext';
import Notice from '../../components/ui/Notice';
import TextField from '../../components/ui/TextField';
import { imageProblem } from '../menu/validate';
import { promotionsApi } from './api';
import { addDays, statusFor, todayISO } from './dates';
import PromoPreview from './PromoPreview';
import PromoPicture, { TYPE_PRESET } from './presets';
import { canChange, useActor } from './PromotionsPage';
import { TypeIcon } from './summary';
import Switch from '../../components/ui/Switch';
import { AUDIENCE_LABEL, AUDIENCES, REPEATS, type Repeat, DAY_LABELS, NAME_MAX, PROMO_TYPES, PromotionError, WHOLE_MENU, type Audience, type CouponMode, type PromoImage, type PromoType, type Promotion, type PromotionInput } from './types';
import { useMenuTargets, usePromotions } from './usePromotions';
import { validatePromotion, type Errors } from './validate';
import { dash } from '../../integration/routes';

const TYPE_HINT: Record<PromoType, [string, string]> = {
  Percentage: ['Percentage off', 'Take a percentage off selected items.'],
  'Happy Hour': ['Happy Hour', 'Recurring discount on set days and times.'],
  Coupon: ['Coupon', 'Customers enter a code at checkout.'],
  'Buy X Get Y': ['Buy X Get Y', 'Buy some, get some free.'],
};

/** What the owner is typing. Numbers stay as text so an empty box is not a 0. */
interface Draft {
  type: PromoType;
  name: string;
  pct: string;
  minSpend: string;
  buyX: string;
  getY: string;
  couponMode: CouponMode;
  code: string;
  limit: string;
  days: boolean[];
  from: string;
  until: string;
  items: string[];
  start: string;
  end: string;
  audience: Audience;
  recurring: boolean;
  repeat: Repeat;
  showOnWhatsApp: boolean;
  image?: PromoImage;
}

const blank = (): Draft => {
  const t = todayISO();
  return { type: 'Percentage', name: '', pct: '10', minSpend: '0', buyX: '2', getY: '1', couponMode: 'shareable', code: '', limit: '200', days: [true, true, true, true, true, false, false], from: '12:00', until: '14:00', items: [], start: t, end: addDays(t, 30), audience: 'All customers', recurring: false, repeat: 'weekly', showOnWhatsApp: true, image: TYPE_PRESET.Percentage };
};
const fromPromo = (p: Promotion): Draft => ({ ...p, pct: String(p.pct), minSpend: String(p.minSpend), buyX: String(p.buyX), getY: String(p.getY), limit: String(p.limit), days: [...p.days], items: [...p.items] });
const num = (s: string) => (s.trim() === '' ? NaN : Number(s));
const toInput = (d: Draft): PromotionInput => ({ ...d, name: d.name.trim(), pct: num(d.pct), minSpend: num(d.minSpend), buyX: num(d.buyX), getY: num(d.getY), limit: num(d.limit) });

const BTN = 'inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 text-sm font-bold disabled:cursor-not-allowed';
const H2 = 'm-0 font-heading text-lg font-normal tracking-tight';

export default function PromotionFormPage() {
  const { id } = useParams();
  const editing = !!id;
  const { store } = useStore();
  const actor = useActor();
  const navigate = useNavigate();
  const { data, error } = usePromotions(store.id);
  const targets = useMenuTargets(store.id);

  const original = editing ? data?.find((p) => p.id === id) : undefined;
  const title = editing ? 'Edit promotion' : 'Create promotion';

  return (
    <>
      <PageHeader title={title} description={`Pizza Palace ${store.name}`} />
      <div className="px-4 py-6 sm:px-8">
        {error ? (
          <Notice>{error}</Notice>
        ) : !data || !targets ? (
          <p className="py-16 text-center text-sm text-ink-muted">Loading…</p>
        ) : editing && !original ? (
          <Notice>We could not find that promotion at this franchise.</Notice>
        ) : original && !canChange(actor, original) ? (
          <Notice tone="warn">Only the person who created this promotion, or a franchise owner, can change it.</Notice>
        ) : original && (original.status === 'Expired' || original.status === 'Deactivated') ? (
          <Notice tone="warn">{original.status === 'Expired' ? 'Expired promotions are locked.' : 'Deactivated promotions cannot be changed.'} Create a new promotion instead.</Notice>
        ) : (
          <Form key={original?.id ?? 'new'} original={original} targets={targets} storeId={store.id} storeName={store.name} onDone={(m) => navigate(dash('/promotions'), { state: { toast: m } })} onCancel={() => navigate(dash('/promotions'))} />
        )}
      </div>
    </>
  );
}

interface FormProps {
  original?: Promotion;
  targets: string[];
  storeId: string;
  storeName: string;
  onDone: (message: string) => void;
  onCancel: () => void;
}

function Form({ original, targets, storeId, storeName, onDone, onCancel }: FormProps) {
  const actor = useActor();
  const [d, setD] = useState<Draft>(() => (original ? fromPromo(original) : blank()));
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const [pictureError, setPictureError] = useState('');
  const [dirty, setDirty] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const startLocked = !!original && statusFor(original) === 'Active';
  const input = toInput(d);
  const errors: Errors = { ...validatePromotion(input, { startLocked }), ...serverErrors };
  const e = (k: string) => (tried ? errors[k] : undefined);

  const set = (patch: Partial<Draft>) => {
    setD((x) => ({ ...x, ...patch }));
    setDirty(true);
    setProblem(null);
    setServerErrors({});
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (ev: BeforeUnloadEvent) => ev.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const toggleItem = (item: string) =>
    set({ items: item === WHOLE_MENU ? (d.items.includes(WHOLE_MENU) ? [] : [WHOLE_MENU]) : d.items.includes(item) ? d.items.filter((i) => i !== item) : [...d.items.filter((i) => i !== WHOLE_MENU), item] });

  async function pick(f: File | undefined) {
    if (!f) return;
    const p = imageProblem(f);
    setPictureError(p ?? '');
    if (p) return;
    try {
      set({ image: { kind: 'upload', url: await promotionsApi.uploadImage(storeId, f) } });
    } catch {
      setPictureError('We could not upload that picture. Please try again.');
    }
  }

  async function save() {
    setTried(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    setProblem(null);
    try {
      const saved = original ? await promotionsApi.update(storeId, actor, original.id, original.version, input) : await promotionsApi.create(storeId, actor, input);
      setDirty(false);
      onDone(statusFor(saved) === 'Scheduled' ? 'Promotion saved. It goes live at the start date you set.' : 'Promotion saved and live.');
    } catch (err) {
      const code = err instanceof PromotionError ? err.code : 'failed';
      if (code === 'duplicate_code') setServerErrors({ code: 'That code is already used at this franchise. Choose another.' });
      else if (code === 'conflict') setConflict(true);
      else if (code === 'locked') setProblem('This promotion has ended or been deactivated, so it can no longer be changed.');
      else if (code === 'forbidden') setProblem('Only the person who created this promotion, or a franchise owner, can change it.');
      else setProblem('Something went wrong. Your changes are kept. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const text = (key: keyof Draft & string, label: string, extra: { placeholder?: string; type?: string; disabled?: boolean; maxLength?: number; inputMode?: 'numeric' | 'text' } = {}) => (
    <TextField label={label} value={String(d[key] ?? '')} onChange={(v) => set({ [key]: v } as Partial<Draft>)} error={e(key)} {...extra} />
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex max-w-[760px] flex-col gap-8">
        {conflict && (
          <Notice>
            Someone else saved changes to this promotion while you were editing.{' '}
            <button type="button" onClick={() => window.location.reload()} className="font-bold underline">
              Reload to see them
            </button>
          </Notice>
        )}
        {problem && <Notice>{problem}</Notice>}

        <section aria-labelledby="s1" className="flex flex-col gap-3">
          <h2 id="s1" className={H2}>
            1. Type
          </h2>
          <div role="radiogroup" aria-labelledby="s1" className="grid gap-2 sm:grid-cols-2">
            {PROMO_TYPES.map((t) => {
              const on = d.type === t;
              return (
                <button key={t} type="button" role="radio" aria-checked={on} disabled={!!original && !on} onClick={() => set({ type: t, ...(d.image?.kind === 'upload' ? {} : { image: TYPE_PRESET[t] }) })} className={`flex min-h-[64px] items-start gap-3 rounded-xl border p-3 text-left disabled:cursor-not-allowed disabled:opacity-50 ${on ? 'border-brand bg-brand-tint' : 'border-line bg-white hover:bg-page'}`}>
                  <span className="mt-0.5 text-brand-deep">
                    <TypeIcon type={t} />
                  </span>
                  <span className="flex flex-col">
                    <span className="text-[15px] font-bold">{TYPE_HINT[t][0]}</span>
                    <span className="text-[13px] text-ink-muted">{TYPE_HINT[t][1]}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {original && <span className="text-[13px] text-ink-muted">The type cannot change once a promotion is created.</span>}
        </section>

        <section aria-labelledby="s2" className="flex flex-col gap-4">
          <h2 id="s2" className={H2}>
            2. Details
          </h2>
          <TextField label="Promotion name" value={d.name} onChange={(v) => set({ name: v })} error={e('name')} placeholder="e.g. Lunch Special 15% off" maxLength={NAME_MAX} />
          <span className="-mt-2 text-[13px] text-ink-muted">
            Shown to customers in WhatsApp. Maximum {NAME_MAX} characters ({d.name.length}/{NAME_MAX}).
          </span>

          {d.type !== 'Buy X Get Y' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {text('pct', 'Discount (%)', { inputMode: 'numeric' })}
              {(d.type === 'Percentage' || d.type === 'Coupon') && text('minSpend', 'Minimum spend (R)', { inputMode: 'numeric' })}
            </div>
          )}

          {d.type === 'Happy Hour' && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Daily from" type="time" value={d.from} onChange={(v) => set({ from: v })} error={e('from')} />
                <TextField label="Daily until" type="time" value={d.until} onChange={(v) => set({ until: v })} />
              </div>
              <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
                <legend className="mb-1 p-0 text-sm font-semibold">Days</legend>
                <div className="flex flex-wrap gap-2">
                  {DAY_LABELS.map((label, i) => (
                    <button key={label} type="button" aria-pressed={d.days[i]} onClick={() => set({ days: d.days.map((x, j) => (j === i ? !x : x)) })} className={`min-h-[44px] min-w-[52px] rounded-full border px-3 text-sm font-bold ${d.days[i] ? 'border-brand-ink bg-brand-ink text-white' : 'border-[#D9D1C5] bg-white'}`}>
                      {label}
                    </button>
                  ))}
                </div>
                {e('days') && <span role="alert" className="text-[13px] font-medium text-bad">{errors.days}</span>}
                <span className="text-[13px] text-ink-muted">It repeats on these days until the end date below.</span>
              </fieldset>
            </>
          )}

          {d.type === 'Coupon' && (
            <>
              <div role="radiogroup" aria-label="Code type" className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ['shareable', 'One shareable code', 'Anyone can use it, up to the redemption limit.'],
                    ['unique', 'Unique one-time codes', 'Each code works once. Download the list after saving.'],
                  ] as const
                ).map(([k, a, b]) => (
                  <button key={k} type="button" role="radio" aria-checked={d.couponMode === k} disabled={!!original && d.couponMode !== k} onClick={() => set({ couponMode: k })} className={`flex flex-col rounded-xl border p-3 text-left disabled:cursor-not-allowed disabled:opacity-50 ${d.couponMode === k ? 'border-brand bg-brand-tint' : 'border-line bg-white hover:bg-page'}`}>
                    <span className="text-[15px] font-bold">{a}</span>
                    <span className="text-[13px] text-ink-muted">{b}</span>
                  </button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {d.couponMode === 'shareable' && <TextField label="Coupon code" value={d.code} onChange={(v) => set({ code: v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20) })} error={e('code')} placeholder="WELCOME20" />}
                {text('limit', d.couponMode === 'shareable' ? 'Redemption limit' : 'Number of codes', { inputMode: 'numeric' })}
              </div>
            </>
          )}

          {d.type === 'Buy X Get Y' && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {text('buyX', 'Customer buys (X)', { inputMode: 'numeric' })}
                {text('getY', 'Customer gets free (Y)', { inputMode: 'numeric' })}
              </div>
              <span className="text-[13px] text-ink-muted">The free items are the same item as the ones bought. The lowest priced item is the free one.</span>
            </>
          )}
        </section>

        <section aria-labelledby="s3" className="flex flex-col gap-3">
          <div>
            <h2 id="s3" className={H2}>
              3. Picture
            </h2>
            <span className="text-[13px] text-ink-muted">Shown above your promotion in WhatsApp. We start with a picture that matches the type. Upload your own to replace it.</span>
          </div>
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex aspect-square w-40 items-center justify-center rounded-xl border border-dashed border-[#D9D1C5] bg-page text-sm text-ink-muted">{d.image ? <PromoPicture image={d.image} className="h-full w-full" /> : 'No picture yet'}</div>
            <div className="flex flex-col items-start gap-1">
              <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload your own picture" className="sr-only" onChange={(ev) => (void pick(ev.target.files?.[0]), (ev.target.value = ''))} />
              <button type="button" onClick={() => file.current?.click()} className={`${BTN} border border-[#D9D1C5] bg-white hover:bg-page`}>
                Upload your own picture
              </button>
              {d.image?.kind === 'upload' && (
                <button type="button" onClick={() => set({ image: TYPE_PRESET[d.type] })} className="min-h-[44px] px-1 text-sm font-bold text-bad hover:underline">
                  Use the default picture
                </button>
              )}
              <span className="max-w-[260px] text-[13px] text-ink-muted">JPG, PNG or WebP, up to 5 MB. Square, 1080 × 1080 px works best. A non-square picture is cropped to the centre.</span>
              {pictureError && <span role="alert" className="text-[13px] font-medium text-bad">{pictureError}</span>}
            </div>
          </div>
        </section>

        <section aria-labelledby="s4" className="flex flex-col gap-4">
          <h2 id="s4" className={H2}>
            4. Where and when
          </h2>
          <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
            <legend className="mb-1 p-0 text-sm font-semibold">Menu items it applies to</legend>
            <div className="flex flex-wrap gap-2">
              {[WHOLE_MENU, ...targets].map((t) => {
                const on = d.items.includes(t);
                return (
                  <button key={t} type="button" aria-pressed={on} onClick={() => toggleItem(t)} className={`min-h-[44px] rounded-full border px-4 text-sm font-semibold ${on ? 'border-brand bg-brand-tint text-st-incoming-fg' : 'border-[#D9D1C5] bg-white'}`}>
                    {t}
                  </button>
                );
              })}
            </div>
            {e('items') && <span role="alert" className="text-[13px] font-medium text-bad">{errors.items}</span>}
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="Starts" type="date" value={d.start} onChange={(v) => set({ start: v })} error={e('start')} disabled={startLocked} />
            <TextField label="Ends" type="date" value={d.end} onChange={(v) => set({ end: v })} error={e('end')} />
          </div>
          {startLocked && <span className="-mt-2 text-[13px] text-ink-muted">This promotion has already started, so its start date is fixed.</span>}
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Who can use it
            <select value={d.audience} onChange={(ev) => set({ audience: ev.target.value as Audience })} className="min-h-[50px] rounded-xl border border-line-strong bg-white px-3.5 text-base font-normal">
              {AUDIENCES.map((a) => (
                <option key={a} value={a}>
                  {AUDIENCE_LABEL[a]}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-col border-t border-line">
            <div className="flex items-center justify-between gap-4 py-4">
              <div className="flex flex-col">
                <span className="text-[15px] font-bold">Recurring Promotion</span>
                <span className="text-[13px] text-ink-muted">Starts again after each end date.</span>
              </div>
              <Switch checked={d.recurring} onChange={(v) => set({ recurring: v })} label="Recurring Promotion" />
            </div>
            {d.recurring && (
              <label className="-mt-1 mb-4 flex max-w-[260px] flex-col gap-1.5 text-sm font-semibold">
                Repeats every
                <select value={d.repeat} onChange={(ev) => set({ repeat: ev.target.value as Repeat })} className="min-h-[50px] rounded-xl border border-line-strong bg-white px-3.5 text-base font-normal">
                  {REPEATS.map((r) => (
                    <option key={r} value={r}>
                      {r === 'weekly' ? 'Week' : 'Month'}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="flex items-center justify-between gap-4 border-t border-line py-4">
              <div className="flex flex-col">
                <span className="text-[15px] font-bold">WhatsApp Display</span>
                <span className="text-[13px] text-ink-muted">Show in customer's WhatsApp Promos menu</span>
              </div>
              <Switch checked={d.showOnWhatsApp} onChange={(v) => set({ showOnWhatsApp: v })} label="WhatsApp Display" />
            </div>
            <span role="status" className={`-mt-1 mb-2 text-sm font-bold ${d.showOnWhatsApp ? 'text-[#1F7A3A]' : 'text-ink-muted'}`}>
              {d.showOnWhatsApp ? '✓ Will be visible in WhatsApp Promos menu' : 'Hidden from the WhatsApp Promos menu'}
            </span>
          </div>
          <span className="text-[13px] text-ink-muted">Only this franchise (Pizza Palace {storeName}) will see it. Active and Scheduled promotions can be edited. Once a promotion expires it is locked. Deactivating cannot be undone.</span>
        </section>

        <div className="flex flex-wrap gap-3 border-t border-line pt-4">
          <button type="button" onClick={onCancel} disabled={saving} className={`${BTN} min-h-[48px] border border-[#D9D1C5] bg-white px-6 hover:bg-page`}>
            Cancel
          </button>
          <button type="button" onClick={save} disabled={saving} className={`${BTN} min-h-[48px] bg-brand px-6 text-brand-ink hover:bg-[#D9731A] disabled:bg-[#E4E0DA] disabled:text-[#8A8178]`}>
            {saving ? 'Saving…' : 'Save promotion'}
          </button>
          <Link to={dash("/promotions")} className="ml-auto self-center text-sm font-semibold text-ink-soft hover:underline">
            Back to promotions
          </Link>
        </div>
      </div>

      <aside className="lg:sticky lg:top-6 lg:self-start">
        <PromoPreview p={input} storeName={`Pizza Palace ${storeName}`} />
      </aside>
    </div>
  );
}
