import { useId, useRef, useState, type ReactNode } from 'react';
import { documentProblem, fileSize } from './validate';

const BORDER = (error?: string, valid?: boolean) => (error ? 'border-st-declined-accent' : valid ? 'border-good-bright' : 'border-line-strong');

export function Heading({ children }: { children: ReactNode }) {
  return <h3 className="m-0 mt-2 border-b border-line-soft pb-2 font-heading text-base font-normal tracking-tight">{children}</h3>;
}

function Err({ id, children }: { id: string; children?: string }) {
  return children ? (
    <span id={id} className="text-[13px] font-medium text-bad">
      {children}
    </span>
  ) : null;
}

interface SelectProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  error?: string;
  valid?: boolean;
  hint?: string;
}

/** Native select: reachable by keyboard and screen reader for free, and on a phone it opens the system picker. */
export function SelectField({ label, value, onChange, options, placeholder = 'Select', error, valid, hint }: SelectProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={`min-h-[50px] rounded-xl border bg-white px-3.5 text-base ${BORDER(error, valid)} ${value ? 'text-ink' : 'text-ink-muted'}`}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && !error && <span className="text-[13px] text-ink-muted">{hint}</span>}
      <Err id={`${id}-err`}>{error}</Err>
    </div>
  );
}

interface RadioProps<T extends string> {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}

export function RadioField<T extends string>({ label, value, onChange, options }: RadioProps<T>) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 p-0 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className={`flex min-h-[50px] flex-1 cursor-pointer items-center gap-2.5 rounded-xl border px-4 text-[15px] font-medium ${value === o.value ? 'border-brand bg-brand-tint' : 'border-line-strong bg-white'}`}>
            <input type="radio" name={label} checked={value === o.value} onChange={() => onChange(o.value)} className="h-[18px] w-[18px] accent-brand" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CheckField({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex min-h-[44px] cursor-pointer items-start gap-3 text-[15px] leading-snug">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 flex-none accent-brand" />
      <span>{children}</span>
    </label>
  );
}

export function ReadOnlyField({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <span className="flex min-h-[50px] items-center rounded-xl border border-line bg-page px-4 text-base tabular-nums text-ink-soft">{value}</span>
      {hint && <span className="text-[13px] text-ink-muted">{hint}</span>}
    </div>
  );
}


interface UploadProps {
  label: string;
  required?: boolean;
  files: File[];
  onChange: (files: File[]) => void;
  /** Shown when the zone is empty and the step was tried (from validation). */
  error?: string;
}

/** Drag-and-drop or click. PDF only, 10 MB each (FR-568). */
export function UploadZone({ label, required, files, onChange, error }: UploadProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState('');
  const [over, setOver] = useState(false);

  function take(list: FileList | null) {
    if (!list?.length) return;
    const good: File[] = [];
    let bad = '';
    for (const f of Array.from(list)) {
      const p = documentProblem(f);
      if (p) bad = p;
      else good.push(f);
    }
    setProblem(bad);
    if (good.length) onChange([...files, ...good]);
    if (input.current) input.current.value = '';
  }

  const msg = problem || error;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </span>
      <label
        htmlFor={id}
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => (e.preventDefault(), setOver(false), take(e.dataTransfer.files))}
        className={`flex min-h-[96px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-4 text-center ${msg ? 'border-st-declined-accent' : over ? 'border-brand bg-brand-tint' : 'border-[#D9D1C5] bg-page'}`}
      >
        <span className="text-[15px] font-semibold">Drag and drop, or click to upload</span>
        <span className="text-[13px] text-ink-muted">PDF only, up to 10 MB per file</span>
        <input ref={input} id={id} type="file" accept="application/pdf,.pdf" multiple className="sr-only" onChange={(e) => take(e.target.files)} aria-describedby={msg ? `${id}-err` : undefined} />
      </label>
      <Err id={`${id}-err`}>{msg}</Err>
      {files.length > 0 && (
        <ul className="m-0 flex list-none flex-col p-0">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex min-h-[44px] items-center gap-3 border-b border-line-soft text-sm">
              <span className="min-w-0 flex-1 truncate font-medium">{f.name}</span>
              <span className="text-ink-muted tabular-nums">{fileSize(f.size)}</span>
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((_, j) => j !== i))} className="min-h-[44px] px-2 text-sm font-bold text-bad hover:underline">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
