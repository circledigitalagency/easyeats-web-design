import Notice from '../../../components/ui/Notice';
import TextField from '../../../components/ui/TextField';
import { CheckField, Heading, RadioField, SelectField } from '../fields';
import { FOOD_TYPES, PROVINCES } from '../types';
import AddressFields from '../AddressFields';
import { splitAddress } from '../address';
import Switch from '../../../components/ui/Switch';
import type { Errors } from '../validate';
import { addressText, type Draft } from './draft';

interface Props {
  d: Draft;
  set: (patch: Partial<Draft>) => void;
  errors: Errors;
  tried: boolean;
  /** The registered company, for "Same as registered company". */
  company: { name: string; address: string };
}

export default function DetailsStep({ d, set, errors, tried, company }: Props) {
  const e = (k: string) => (tried ? errors[k] : undefined);
  const ok = (k: string, v: string) => tried && !errors[k] && !!v.trim();
  const text = (k: keyof Draft & string, label: string, extra: { placeholder?: string } = {}) => (
    <TextField label={label} value={d[k] as string} onChange={(v) => set({ [k]: v } as Partial<Draft>)} error={e(k)} valid={ok(k, d[k] as string)} {...extra} />
  );

  function sameCompany(on: boolean) {
    set(on ? { sameCompany: true, companySameAddress: false, companyName: company.name, companyAddress: company.address, companyManualAddress: false, companyParts: splitAddress(company.address) } : { sameCompany: false });
  }

  return (
    <div className="flex flex-col gap-4">
      {text('restaurantName', 'Restaurant name')}
      <SelectField label="Type of food" value={d.foodType} onChange={(v) => set({ foodType: v })} options={FOOD_TYPES.map((f) => ({ value: f, label: f }))} error={e('foodType')} valid={ok('foodType', d.foodType)} />
      <div className="grid gap-3 sm:grid-cols-2">
        <RadioField label="Alcohol service" value={d.alcohol ? 'yes' : 'no'} onChange={(v) => set({ alcohol: v === 'yes' })} options={[{ value: 'yes', label: 'Alcohol' }, { value: 'no', label: 'Non-alcohol' }]} />
        <RadioField label="Halal certified" value={d.halal ? 'yes' : 'no'} onChange={(v) => set({ halal: v === 'yes' })} options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} />
      </div>
      {errors.conflict && <Notice>{errors.conflict}</Notice>}

      <Heading>Where is the restaurant?</Heading>
      {d.manualAddress ? (
        <>
          {text('street', 'Street')}
          <div className="grid gap-3 sm:grid-cols-2">
            {text('suburb', 'Suburb')}
            {text('city', 'City')}
            <SelectField label="Province" value={d.province} onChange={(v) => set({ province: v })} options={PROVINCES.map((p) => ({ value: p, label: p }))} error={e('province')} valid={ok('province', d.province)} />
            {text('postal', 'Postal code')}
          </div>
        </>
      ) : (
        text('address', 'Street address', { placeholder: 'Start typing the address' })
      )}
      <button type="button" onClick={() => set({ manualAddress: !d.manualAddress })} className="min-h-[44px] self-start text-sm font-bold text-brand-deep hover:underline">
        {d.manualAddress ? 'Search for the address instead' : 'Enter address manually'}
      </button>

      <Heading>Company</Heading>
      {company.name && (
        <CheckField checked={d.sameCompany} onChange={sameCompany}>
          Same as registered company
        </CheckField>
      )}
      {text('companyName', 'Company name')}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-2">
        <span className="text-sm font-semibold">Company address is the same as the restaurant address</span>
        <Switch checked={d.companySameAddress} onChange={(on) => set({ companySameAddress: on, sameCompany: false })} label="Company address is the same as the restaurant address" />
      </div>
      {d.companySameAddress ? (
        <p className="m-0 rounded-xl bg-page px-4 py-3 text-sm text-ink-soft">{addressText(d) || 'Fill in the restaurant address above first.'}</p>
      ) : d.companyManualAddress ? (
        <AddressFields
          value={d.companyParts}
          onChange={(p) => set({ companyParts: p, sameCompany: false })}
          errors={tried ? { street: errors.coStreet, suburb: errors.coSuburb, city: errors.coCity, province: errors.coProvince, postal: errors.coPostal } : {}}
        />
      ) : (
        text('companyAddress', 'Street address', { placeholder: 'Start typing the address' })
      )}
      {!d.companySameAddress && (
        <button type="button" onClick={() => set({ companyManualAddress: !d.companyManualAddress })} className="min-h-[44px] self-start text-sm font-bold text-brand-deep hover:underline">
          {d.companyManualAddress ? 'Search for the address instead' : 'Enter address manually'}
        </button>
      )}
    </div>
  );
}
