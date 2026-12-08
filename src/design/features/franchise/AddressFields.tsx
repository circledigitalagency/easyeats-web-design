import TextField from '../../components/ui/TextField';
import { SelectField } from './fields';
import type { AddressParts } from './address';
import { PROVINCES } from './types';

interface Props {
  value: AddressParts;
  onChange: (next: AddressParts) => void;
  /** Messages by part. Pass them only once the person has tried to continue. */
  errors?: Partial<Record<keyof AddressParts, string>>;
  /** Put something in front of every label, for example "Company". */
  prefix?: string;
}

/** Street, suburb, city, province and postal code. Used for the restaurant and the company. */
export default function AddressFields({ value, onChange, errors = {}, prefix = '' }: Props) {
  const set = (patch: Partial<AddressParts>) => onChange({ ...value, ...patch });
  const name = (s: string) => (prefix ? `${prefix} ${s.toLowerCase()}` : s);
  return (
    <div className="flex flex-col gap-4">
      <TextField label={name('Street')} value={value.street} onChange={(v) => set({ street: v })} error={errors.street} />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label={name('Suburb')} value={value.suburb} onChange={(v) => set({ suburb: v })} error={errors.suburb} />
        <TextField label={name('City')} value={value.city} onChange={(v) => set({ city: v })} error={errors.city} />
        <SelectField label={name('Province')} value={value.province} onChange={(v) => set({ province: v })} options={PROVINCES.map((p) => ({ value: p, label: p }))} error={errors.province} />
        <TextField label={name('Postal code')} value={value.postal} onChange={(v) => set({ postal: v })} error={errors.postal} />
      </div>
    </div>
  );
}
