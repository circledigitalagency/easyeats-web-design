import type { PasswordRule } from '../../lib/password';

/** Live checklist under a new-password field. */
export default function PasswordRules({ rules }: { rules: PasswordRule[] }) {
  return (
    <ul aria-label="Password rules" className="m-0 flex list-none flex-col gap-1.5 p-0">
      {rules.map((r) => (
        <li key={r.id} className={`flex items-center gap-2.5 text-sm ${r.ok ? 'text-st-accepted-fg' : 'text-ink-soft'}`}>
          <span aria-hidden="true" className={`inline-flex h-5 w-5 flex-none items-center justify-center rounded-full text-xs font-extrabold ${r.ok ? 'bg-st-accepted-bg' : 'bg-line-soft text-[#8A8178]'}`}>
            {r.ok ? '✓' : '•'}
          </span>
          <span>
            {r.label}
            <span className="sr-only">{r.ok ? ', done' : ', not yet'}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
