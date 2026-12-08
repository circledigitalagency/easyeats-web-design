import Notice from '../../../components/ui/Notice';
import { CheckField } from '../fields';
import { formatPhone, maskAccount } from '../format';
import type { Bank } from '../types';
import { addressText, companyAddressOf, type Draft, type Step } from './draft';

interface Props {
  d: Draft;
  set: (patch: Partial<Draft>) => void;
  banks: Bank[];
  goTo: (s: Step) => void;
  duplicate: boolean;
}

export default function ReviewStep({ d, set, banks, goTo, duplicate }: Props) {
  const bank = banks.find((b) => b.id === d.bankId);
  const docNames = [...d.documents.food, ...(d.alcohol ? d.documents.licence : []), ...(d.halal ? d.documents.halal : []), ...d.documents.tax, ...d.documents.cipc, ...d.documents.banking, ...Object.values(d.ownerIds).flat()].map((f) => f.name).join(', ');

  const groups: { title: string; step: Step; rows: [string, string][] }[] = [
    {
      title: 'Owner details',
      step: 1,
      rows: d.owners.map((o, i) => {
        const x = o.kind === 'verified' ? o.profile : o.data;
        return [`Owner ${i + 1}`, `${x.name} ${x.surname} · ${x.email} · ${formatPhone(x.phone)}`];
      }),
    },
    {
      title: 'Franchise details',
      step: 2,
      rows: [
        ['Restaurant name', d.restaurantName],
        ['Type of food', d.foodType],
        ['Alcohol service', d.alcohol ? 'Alcohol' : 'Non-alcohol'],
        ['Halal certified', d.halal ? 'Yes' : 'No'],
        ['Address', addressText(d)],
        ['Company', `${d.companyName}, ${companyAddressOf(d)}`],
      ],
    },
    {
      title: 'Business details',
      step: 3,
      rows: [
        ['Registration number', d.regNo],
        ['Tax number', d.taxNo || 'Not provided'],
        ...(d.alcohol ? ([['Alcohol licence', d.licenceNo]] as [string, string][]) : []),
        ['Bank', bank ? `${bank.name} · branch ${bank.branchCode}` : ''],
        ['Account', `${maskAccount(d.accountNo)} · ${d.accountType}`],
        ['Documents', docNames || 'None uploaded'],
      ],
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {duplicate && <Notice>A franchise with this restaurant name and address already exists on your profile. Please check before resubmitting.</Notice>}

      {groups.map((g) => (
        <section key={g.title} aria-label={g.title} className="flex flex-col">
          <div className="flex items-center border-b border-line pb-1">
            <h3 className="m-0 flex-1 font-heading text-base font-normal tracking-tight">{g.title}</h3>
            <button type="button" onClick={() => goTo(g.step)} aria-label={`Edit ${g.title.toLowerCase()}`} className="min-h-[44px] px-2 text-sm font-bold text-brand-deep hover:underline">
              Edit
            </button>
          </div>
          <dl className="m-0">
            {g.rows.map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5 border-b border-line-soft py-2.5 sm:flex-row sm:gap-4">
                <dt className="text-sm text-ink-muted sm:w-44 sm:flex-none">{k}</dt>
                <dd className="m-0 min-w-0 wrap-break-word text-[15px] font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <div className="flex flex-col gap-1">
        <CheckField checked={d.accurate} onChange={(v) => set({ accurate: v })}>
          I confirm the information provided is accurate and complete.
        </CheckField>
        <CheckField checked={d.terms} onChange={(v) => set({ terms: v })}>
          I have read and agree to the{' '}
          <a href="/terms" target="_blank" rel="noopener noreferrer" className="font-bold text-brand-deep underline">
            Terms and Conditions
          </a>{' '}
          <span className="text-sm text-ink-muted">(opens in a new tab, your answers are kept)</span>
        </CheckField>
        {!(d.accurate && d.terms) && <p className="m-0 text-[13px] text-ink-muted">Tick both boxes to submit.</p>}
      </div>
    </div>
  );
}
