import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** Rendered at the right end of the label row, for example "Forgot password?". */
  labelAside?: ReactNode;
  /** Rendered inside the field at the right, for example a Show/Hide button. */
  trailing?: ReactNode;
  prefix?: string;
  /** Show the green border and tick once the field has been checked and is fine (FR-569). */
  valid?: boolean;
}

export default function TextField({ label, value, onChange, error, labelAside, trailing, prefix, valid, className = '', id: idProp, ...input }: Props) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const errId = `${id}-err`;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center text-sm font-semibold">
        <label htmlFor={id}>{label}</label>
        <span className="flex-1" />
        {labelAside}
      </div>
      <div className={`relative flex items-center overflow-hidden rounded-xl border bg-white ${error ? 'border-st-declined-accent' : valid ? 'border-good-bright' : 'border-line-strong'}`}>
        {prefix && <span className="flex min-h-[50px] items-center border-r border-line-strong bg-page px-3.5 font-bold text-ink-soft">{prefix}</span>}
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? errId : undefined}
          className={`min-h-[50px] min-w-0 flex-1 bg-white px-4 text-base outline-hidden ${trailing ? 'pr-20' : error || valid ? 'pr-10' : ''} ${className}`}
          {...input}
        />
        {trailing && <span className="absolute right-1.5">{trailing}</span>}
        {!trailing && (error || valid) && (
          <span aria-hidden="true" className={`pointer-events-none absolute right-3.5 text-lg font-bold ${error ? 'text-st-declined-accent' : 'text-good'}`}>
            {error ? '×' : '✓'}
          </span>
        )}
      </div>
      {error && (
        <span id={errId} className="text-[13px] font-medium text-bad">
          {error}
        </span>
      )}
    </div>
  );
}
