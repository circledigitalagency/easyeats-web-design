import { useState } from 'react';
import Notice from '../../components/ui/Notice';
import type { CatalogFile } from './types';

/** Design said "JPG or PNG"; the sample upload was a PDF. PDF is allowed here until that is decided. */
const ALLOWED = ['pdf', 'jpg', 'jpeg', 'png'];
const MAX = 10_000_000;

const size = (b: number) => (b >= 1_000_000 ? `${(b / 1_000_000).toFixed(2)} MB` : `${(b / 1000).toFixed(2)} KB`);
const when = (t: number) => new Date(t).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });

interface Props {
  catalogs: CatalogFile[];
  canManage: boolean;
  onUpload: (f: File) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}

export default function CatalogTab({ catalogs, canManage, onUpload, onDelete }: Props) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  async function pick(f: File | undefined) {
    if (!f) return;
    const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED.includes(ext)) return setProblem('That file type is not allowed. Use a PDF, JPG or PNG.');
    if (f.size > MAX) return setProblem('That file is larger than 10 MB.');
    setProblem(null);
    setBusy(true);
    await onUpload(f);
    setBusy(false);
  }

  return (
    <section aria-label="Menu catalog" className="flex max-w-[760px] flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 font-heading text-[22px] font-normal tracking-tight">Menu catalog</h2>
        <p className="m-0 text-sm text-ink-soft">Upload your menu as a picture or PDF. Customers can open it from WhatsApp. The latest upload becomes the active catalog.</p>
      </div>

      {canManage && (
        <>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void pick(e.dataTransfer.files[0]);
            }}
            className="flex min-h-[150px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#D9D1C5] bg-white px-6 py-8 text-center hover:border-brand focus-within:border-brand"
          >
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#B85A0A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
            </svg>
            <span className="text-[15px] font-bold">{busy ? 'Uploading…' : 'Drag and drop, or click to upload'}</span>
            <span className="text-[13px] text-ink-muted">PDF, JPG or PNG, up to 10 MB</span>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={busy} onChange={(e) => (void pick(e.target.files?.[0]), (e.target.value = ''))} className="sr-only" />
          </label>
          {problem && <Notice>{problem}</Notice>}
        </>
      )}

      <div className="flex flex-col">
        <span className="pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">Uploaded catalogs</span>
        {catalogs.length === 0 && <span className="py-6 text-sm text-ink-muted">Nothing uploaded yet.</span>}
        {catalogs.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line-soft py-3">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-tint text-brand-deep">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 3h8l4 4v14H6zM14 3v4h4" />
              </svg>
            </span>
            <span className="flex min-w-[200px] flex-1 flex-col">
              <span className="break-all text-[15px] font-semibold">{c.fileName}</span>
              <span className="text-[13px] text-ink-muted">
                {size(c.sizeBytes)} · Uploaded {when(c.uploadedAt)}
              </span>
            </span>
            {c.active && <span className="rounded-full bg-st-accepted-bg px-3 py-0.5 text-xs font-bold text-st-accepted-fg">Active</span>}
            {c.url && (
              <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center rounded-xl px-4 text-sm font-bold hover:bg-page">
                View
              </a>
            )}
            {canManage &&
              (confirm === c.id ? (
                <span className="flex items-center gap-1">
                  <button type="button" onClick={() => setConfirm(null)} className="min-h-[44px] rounded-xl px-3 text-sm font-bold hover:bg-page">
                    Keep
                  </button>
                  <button type="button" onClick={async () => (await onDelete(c.id), setConfirm(null))} className="min-h-[44px] rounded-xl bg-bad px-4 text-sm font-bold text-white hover:opacity-90">
                    Delete it
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirm(c.id)} className="min-h-[44px] rounded-xl px-4 text-sm font-bold text-bad hover:bg-bad-tint">
                  Delete
                </button>
              ))}
          </div>
        ))}
      </div>
    </section>
  );
}
