import { useEffect, useState } from 'react';
import Icon from './Icon';

/** Copies a value to the clipboard and says so for a moment. Falls back to a hidden textarea where the clipboard API is blocked. */
export default function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        /* nothing more to try */
      }
      ta.remove();
    }
    setCopied(true);
  };

  return (
    <button type="button" onClick={copy} className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#D9D1C5] bg-white px-3 text-[13px] font-semibold text-ink hover:bg-page">
      <Icon name={copied ? 'check' : 'copy'} size={14} strokeWidth={2.2} />
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </button>
  );
}
