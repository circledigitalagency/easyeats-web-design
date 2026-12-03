import Notice from '../../../components/ui/Notice';
import TextField from '../../../components/ui/TextField';
import { Heading, ReadOnlyField, SelectField, UploadZone } from '../fields';
import { ACCOUNT_TYPES, CERTIFIERS, type ApplicationZone, type Bank } from '../types';
import type { Errors } from '../validate';
import { isPublic, type Draft } from './draft';

interface Props {
  d: Draft;
  set: (patch: Partial<Draft>) => void;
  errors: Errors;
  tried: boolean;
  banks: Bank[];
  banksFailed: boolean;
  retryBanks: () => void;
}

export default function BusinessStep({ d, set, errors, tried, banks, banksFailed, retryBanks }: Props) {
  const e = (k: string) => (tried ? errors[k] : undefined);
  const ok = (k: string, v: string) => tried && !errors[k] && !!v.trim();
  const text = (k: keyof Draft & string, label: string, extra: { placeholder?: string; type?: string; optional?: boolean } = {}) => (
    <TextField label={extra.optional ? `${label} (optional)` : label} value={d[k] as string} onChange={(v) => set({ [k]: v } as Partial<Draft>)} error={e(k)} valid={ok(k, d[k] as string)} placeholder={extra.placeholder} type={extra.type} />
  );
  const docs = (zone: ApplicationZone) => (files: File[]) => set({ documents: { ...d.documents, [zone]: files } });
  const bank = banks.find((b) => b.id === d.bankId);

  return (
    <div className="flex flex-col gap-4">
      <Heading>Company registration</Heading>
      <div className="grid gap-3 sm:grid-cols-2">
        {text('regNo', 'Company registration number', { placeholder: '2019/123456/07' })}
        {text('taxNo', 'Tax number', { optional: true })}
      </div>

      {d.alcohol && (
        <>
          <Heading>Alcohol licence</Heading>
          {text('licenceNo', 'Alcohol licence number')}
          <UploadZone label="Liquor licence document" required files={d.documents.licence} onChange={docs('licence')} error={e('licenceDoc')} />
        </>
      )}

      {d.halal && (
        <>
          <Heading>Halal certification</Heading>
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField label="Certifier" value={d.certifier} onChange={(v) => set({ certifier: v })} options={CERTIFIERS.map((c) => ({ value: c, label: c }))} placeholder="Select a certifier" error={e('certifier')} valid={ok('certifier', d.certifier)} />
            {text('halalExpiry', 'Certificate expiry date', { type: 'date' })}
          </div>
          <UploadZone label="Halal certificate" required files={d.documents.halal} onChange={docs('halal')} error={e('halalDoc')} />
        </>
      )}

      <Heading>Banking</Heading>
      {banksFailed && (
        <Notice>
          We could not load the list of banks, so we cannot accept banking details right now. Your answers are kept.{' '}
          <button type="button" onClick={retryBanks} className="font-bold underline">
            Retry
          </button>
        </Notice>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField label="Bank" value={d.bankId} onChange={(v) => set({ bankId: v })} options={banks.map((b) => ({ value: b.id, label: b.name }))} placeholder="Select your bank" error={e('bankId')} valid={ok('bankId', d.bankId)} />
        <ReadOnlyField label="Branch code" value={bank?.branchCode ?? 'Choose a bank first'} hint="Filled in from your bank. You cannot edit it." />
        {text('accountNo', 'Account number', { placeholder: 'Digits only' })}
        <SelectField label="Account type" value={d.accountType} onChange={(v) => set({ accountType: v })} options={ACCOUNT_TYPES.map((a) => ({ value: a, label: a }))} error={e('accountType')} valid={ok('accountType', d.accountType)} />
      </div>

      <Heading>Documents</Heading>
      <UploadZone label="Food compliance certificate" required files={d.documents.food} onChange={docs('food')} error={e('foodDoc')} />
      <UploadZone label="Tax certificate" required={isPublic(d)} files={d.documents.tax} onChange={docs('tax')} error={e('taxDoc')} />
      <UploadZone label="Company registration (CIPC) certificate" required={isPublic(d)} files={d.documents.cipc} onChange={docs('cipc')} error={e('cipcDoc')} />
      <UploadZone label="Proof of banking" required={isPublic(d)} files={d.documents.banking} onChange={docs('banking')} error={e('bankingDoc')} />
    </div>
  );
}
