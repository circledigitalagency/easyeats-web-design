import { useEffect, useRef, type ReactNode } from 'react';

/** Open dialogs, top last. Only the top one reacts to Escape and Tab. */
const stack: symbol[] = [];

const FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Escape closes, Tab stays inside, focus returns to what opened it, page behind does not scroll. */
function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const me = Symbol('dialog');
    stack.push(me);
    const opener = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>('input,textarea,select') ?? el?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? el)?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close.current();
      } else if (e.key === 'Tab' && el) {
        const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (!items.length) return;
        const a = items[0];
        const z = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) (e.preventDefault(), z.focus());
        else if (!e.shiftKey && document.activeElement === z) (e.preventDefault(), a.focus());
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(me), 1);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, []);
  return ref;
}

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Role "alertdialog" for confirmations. */
  alert?: boolean;
}

/** Slides in from the right. For editing one thing. */
export function SidePanel({ title, onClose, children, footer }: Props) {
  const ref = useDialog(onClose);
  return (
    <div className="fixed inset-0 z-70 flex justify-end bg-brand-ink/45" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className="flex h-full w-full max-w-[520px] flex-col bg-white shadow-pop outline-hidden">
        <div className="flex items-center gap-3 border-b border-line px-6 py-4">
          <h2 className="m-0 flex-1 font-heading text-[22px] font-normal tracking-tight">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="h-11 w-11 rounded-xl text-2xl leading-none text-ink-soft hover:bg-page">
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex items-center gap-3 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

/** Centred. For short tasks and confirmations. */
export function Modal({ title, onClose, children, footer, alert }: Props) {
  const ref = useDialog(onClose);
  return (
    <div className="fixed inset-0 z-75 flex items-center justify-center bg-brand-ink/45 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role={alert ? 'alertdialog' : 'dialog'} aria-modal="true" aria-label={title} tabIndex={-1} className="flex max-h-[90vh] w-full max-w-[480px] flex-col rounded-2xl bg-white shadow-pop outline-hidden">
        <div className="flex items-center gap-3 px-6 pb-2 pt-5">
          <h2 className="m-0 flex-1 font-heading text-xl font-normal tracking-tight">{title}</h2>
          {!alert && (
            <button type="button" aria-label="Close" onClick={onClose} className="h-11 w-11 rounded-xl text-2xl leading-none text-ink-soft hover:bg-page">
              ×
            </button>
          )}
        </div>
        <div className="overflow-y-auto px-6 pb-5">{children}</div>
        {footer && <div className="flex justify-end gap-3 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

interface SheetProps extends Props {
  /** Sits under the title, for example a step indicator. */
  header?: ReactNode;
  /** Keeps the title for screen readers but does not draw it. */
  hideTitle?: boolean;
  /** A small label above the title. */
  eyebrow?: string;
}

/** Large centred dialog that fills the screen on a phone. For multi-step tasks such as the franchise wizard. */
export function Sheet({ title, onClose, children, footer, header, hideTitle, eyebrow }: SheetProps) {
  const ref = useDialog(onClose);
  return (
    <div className="fixed inset-0 z-70 flex items-stretch justify-center bg-brand-ink/45 md:items-center md:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className="flex h-full w-full flex-col border-2 border-line-strong bg-white shadow-pop outline-hidden md:h-auto md:max-h-[92vh] md:max-w-[780px] md:rounded-2xl">
        <div className="flex items-center gap-3 px-6 pb-2 pt-5">
          <div className="flex flex-1 flex-col gap-1">
            {eyebrow && <p className="m-0 text-xs font-bold uppercase tracking-[0.18em] text-brand-deep">{eyebrow}</p>}
            <h2 className={`m-0 font-heading text-[22px] font-normal tracking-tight ${hideTitle ? 'sr-only' : ''}`}>{title}</h2>
          </div>
          {hideTitle && <span className="flex-1" />}
          <button type="button" aria-label="Close" onClick={onClose} className="h-11 w-11 rounded-xl text-2xl leading-none text-ink-soft hover:bg-page">
            ×
          </button>
        </div>
        {header && <div className="border-b border-line px-6 pb-4">{header}</div>}
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex items-center gap-3 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}
