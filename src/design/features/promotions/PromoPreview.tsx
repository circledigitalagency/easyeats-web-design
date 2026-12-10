import PromoPicture from './presets';
import { previewBody, previewUntil } from './summary';
import { AUDIENCE_LABEL, describeGroup, NO_RULES, type PromotionInput } from './types';

/** "What customers see": the promotion as a radio row in the WhatsApp Promotions screen (FR-242). Picture crops square. */
export default function PromoPreview({ p, storeName }: { p: PromotionInput; storeName: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">What customers see</span>
      <div role="img" aria-label={`WhatsApp preview: ${p.name || 'Untitled promotion'}. ${previewBody(p)}`} className="overflow-hidden rounded-2xl border border-line bg-[#EFEAE2]">
        <div className="flex items-center justify-between bg-[#075E54] px-4 py-2.5 text-[13px] font-semibold text-white">
          <span>Back</span>
          <span>Promotions</span>
          <span className="w-8" />
        </div>
        <div className="flex flex-col gap-2 p-3">
          <span className="text-xs font-semibold text-ink-soft">Pick a deal</span>
          <div className="flex items-center gap-3 rounded-xl bg-white p-3">
            {p.image && <PromoPicture image={p.image} className="h-14 w-14 flex-none" />}
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-sm font-bold">{p.name || 'Untitled promotion'}</span>
              <span className="text-[13px] leading-snug text-ink-soft">{previewBody(p)}</span>
              {p.description?.trim() && <span className="text-[13px] leading-snug text-ink-muted">{p.description.trim()}</span>}
              <span className="text-xs text-ink-muted">{previewUntil(p)}</span>
            </span>
            <span aria-hidden="true" className="flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 border-[#075E54]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#075E54]" />
            </span>
          </div>
        </div>
        <div className="border-t border-[#DDD6CB] bg-white py-2.5 text-center text-[13px] font-bold text-[#075E54]">Add deal to order →</div>
      </div>
      <span className="text-xs leading-snug text-ink-muted">
        Shown as a radio row in the Promotions screen on WhatsApp, for {p.audience === 'Custom group' ? describeGroup(p.custom ?? NO_RULES) : AUDIENCE_LABEL[p.audience]} at {storeName}. Pictures are square.{!p.showOnWhatsApp && ' This promotion is hidden from that menu.'}
      </span>
    </div>
  );
}
