import { useState } from 'react';
import Button from '../../components/ui/Button';
import { Modal } from '../../components/ui/Dialog';
import Notice from '../../components/ui/Notice';
import { downloadTemplate } from './csv';
import type { ImportResult } from './types';

const MAX = 2_000_000;

interface Props {
  onClose: () => void;
  onImport: (file: File) => Promise<ImportResult | undefined>;
}

export default function ImportModal({ onClose, onImport }: Props) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  async function pick(f: File | undefined) {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith('.csv')) return setProblem('That is not a .csv file.');
    if (f.size > MAX) return setProblem('That file is larger than 2 MB.');
    setProblem(null);
    setBusy(true);
    setResult((await onImport(f)) ?? null);
    setBusy(false);
  }

  const what = result?.kind === 'groups' ? 'option groups' : 'items';

  return (
    <Modal title="Import menu from CSV" onClose={onClose} footer={result ? <Button className="w-auto!" onClick={onClose}>Done</Button> : undefined}>
      {!result ? (
        <div className="flex flex-col gap-4">
          <p className="m-0 text-sm leading-relaxed text-ink-soft">Add many items at once. Upload your option groups first if your menu uses questions.</p>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void pick(e.dataTransfer.files[0]);
            }}
            className="flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#D9D1C5] px-4 py-6 text-center hover:border-brand focus-within:border-brand"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#B85A0A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
            </svg>
            <span className="text-[15px] font-bold">{busy ? 'Importing…' : 'Click to upload a CSV'}</span>
            <span className="text-[13px] text-ink-muted">or drag and drop · .csv, up to 2 MB</span>
            <input type="file" accept=".csv,text/csv" disabled={busy} onChange={(e) => (void pick(e.target.files?.[0]), (e.target.value = ''))} className="sr-only" />
          </label>
          {problem && <Notice>{problem}</Notice>}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => downloadTemplate('menu')} className="min-h-[44px] rounded-xl border border-[#D9D1C5] px-4 text-sm font-bold hover:bg-page">
              Download menu template
            </button>
            <button type="button" onClick={() => downloadTemplate('groups')} className="min-h-[44px] rounded-xl border border-[#D9D1C5] px-4 text-sm font-bold hover:bg-page">
              Download option groups template
            </button>
          </div>
          <span className="text-[13px] leading-relaxed text-ink-muted">Option groups columns: Question, Required, Allow Multiple, Min Selections, Max Selections, Option Name, Additional Price, Display Order.</span>
        </div>
      ) : (
        <div className="flex flex-col gap-4" aria-live="polite">
          <Notice tone={result.errors.length ? 'warn' : 'good'}>
            {result.added + result.updated === 0
              ? `Nothing was imported.`
              : `Imported ${result.added + result.updated} ${what}: ${result.added} added, ${result.updated} updated.`}
            {result.errors.length > 0 && ` ${result.errors.length} ${result.errors.length === 1 ? 'problem' : 'problems'} to fix.`}
          </Notice>
          {result.errors.length > 0 && (
            <ul className="m-0 flex max-h-[220px] list-none flex-col gap-1.5 overflow-y-auto p-0 text-sm">
              {result.errors.map((x, i) => (
                <li key={i} className="flex gap-3 border-t border-line-soft pt-1.5">
                  <span className="w-[56px] flex-none font-semibold tabular-nums text-ink-muted">Row {x.row}</span>
                  <span>{x.message}</span>
                </li>
              ))}
            </ul>
          )}
          {result.errors.length > 0 && <span className="text-[13px] text-ink-muted">Rows with problems were skipped. Fix them in your file and upload it again; matching items are updated, not duplicated.</span>}
        </div>
      )}
    </Modal>
  );
}
