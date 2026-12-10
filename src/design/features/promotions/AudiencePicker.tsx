import { useEffect, useId, useState } from 'react';
import { promotionsApi } from './api';
import { AUDIENCE_HELP, AUDIENCE_LABEL, AUDIENCES, describeGroup, NO_RULES, ORDER_STEPS, RECENCY, RECENCY_LABEL, SPEND_STEPS, type Audience, type CustomGroup } from './types';

const SELECT = 'min-h-[50px] rounded-xl border border-line-strong bg-white px-3.5 text-base font-normal';

/** Who can use the promotion: a ready-made group, or your own rules with a live count of who fits. */
export default function AudiencePicker({ storeId, audience, custom, onChange, error }: { storeId: string; audience: Audience; custom?: CustomGroup; onChange: (patch: { audience?: Audience; custom?: CustomGroup }) => void; error?: string }) {
  const id = useId();
  const group = custom ?? NO_RULES;
  const [size, setSize] = useState<number | null>(null);
  const isCustom = audience === 'Custom group';

  useEffect(() => {
    if (!isCustom) return;
    let live = true;
    setSize(null);
    const t = setTimeout(() => {
      promotionsApi.audienceSize(storeId, group).then(
        (n) => live && setSize(n),
        () => live && setSize(null),
      );
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [isCustom, storeId, group.minSpend, group.minOrders, group.recency, group.goodReviewers]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch: Partial<CustomGroup>) => onChange({ custom: { ...group, ...patch } });

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Who can use it
        <select value={audience} onChange={(ev) => onChange({ audience: ev.target.value as Audience, custom: ev.target.value === 'Custom group' ? group : custom })} className={SELECT}>
          {AUDIENCES.map((a) => (
            <option key={a} value={a}>
              {AUDIENCE_LABEL[a]}
            </option>
          ))}
        </select>
        <span className="text-[13px] font-normal text-ink-muted">{AUDIENCE_HELP[audience]}</span>
      </label>

      {isCustom && (
        <fieldset className="m-0 flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-page/60 p-4">
          <legend className="sr-only">Custom group rules</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <label htmlFor={`${id}-s`} className="flex flex-col gap-1.5 text-sm font-semibold">
              Total spend
              <select id={`${id}-s`} value={group.minSpend} onChange={(e) => set({ minSpend: Number(e.target.value) })} className={SELECT}>
                {SPEND_STEPS.map((v) => (
                  <option key={v} value={v}>
                    {v ? `Over R${v.toLocaleString('en-ZA')}` : 'Any amount'}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor={`${id}-o`} className="flex flex-col gap-1.5 text-sm font-semibold">
              Orders with you
              <select id={`${id}-o`} value={group.minOrders} onChange={(e) => set({ minOrders: Number(e.target.value) })} className={SELECT}>
                {ORDER_STEPS.map((v) => (
                  <option key={v} value={v}>
                    {v ? `${v} or more` : 'Any number'}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor={`${id}-r`} className="flex flex-col gap-1.5 text-sm font-semibold">
              Last order
              <select id={`${id}-r`} value={group.recency} onChange={(e) => set({ recency: e.target.value as CustomGroup['recency'] })} className={SELECT}>
                {RECENCY.map((v) => (
                  <option key={v} value={v}>
                    {RECENCY_LABEL[v]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex min-h-[44px] items-center gap-3 text-sm font-semibold">
            <input type="checkbox" checked={group.goodReviewers} onChange={(e) => set({ goodReviewers: e.target.checked })} className="h-5 w-5 accent-[#F28C28]" />
            Only customers who rated you 4 stars or more
          </label>
          <p role="status" className="m-0 rounded-xl bg-white px-4 py-3 text-sm">
            <b>{describeGroup(group)}.</b>{' '}
            <span className="text-ink-soft">{size === null ? 'Counting…' : `About ${size.toLocaleString('en-ZA')} customers match.`}</span>
          </p>
        </fieldset>
      )}
      {error && (
        <span role="alert" className="text-[13px] font-medium text-bad">
          {error}
        </span>
      )}
    </div>
  );
}
