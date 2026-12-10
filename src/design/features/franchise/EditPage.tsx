import Switch from '../../components/ui/Switch';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import Notice from '../../components/ui/Notice';
import TextField from '../../components/ui/TextField';
import { franchiseApi } from './api';
import { ReadOnlyField, SelectField } from './fields';
import FranchisePicture from './FranchisePicture';
import { formatStamp } from './format';
import { ACCOUNT_TYPES, FOOD_TYPES, type CoreFields, type Franchise } from './types';
import { useBanks, useFranchises } from './useFranchises';
import { pictureProblem, validateCore } from './validate';
import { dash } from '../../integration/routes';
import { useAuth } from '../auth/AuthContext';
import { casesApi } from '../cases/api';
import Accordion from '../../components/ui/Accordion';
import { paymentsApi } from '../payments/api';
import type { BankAccount } from '../payments/types';
import { dayLabel } from '../reports/calc';

const BTN = 'inline-flex min-h-[48px] items-center justify-center rounded-xl px-6 text-[15px] font-bold disabled:cursor-not-allowed';
const FAILED = 'Something went wrong. Your information has been kept — please try again.';
/** Changing these needs EasyEats to check it, so it goes to Support as a case instead of being applied. */
const COMPANY: [keyof CoreFields, string][] = [
  ['restaurantName', 'Restaurant name'],
  ['foodType', 'Type of food'],
  ['address', 'Street address'],
  ['companyName', 'Company name'],
  ['companyAddress', 'Company address'],
  ['regNo', 'Company registration number'],
  ['taxNo', 'Tax number'],
];
const ROLE_TITLE = { owner: 'Franchise Owner', manager: 'Store Manager', sales: 'Sales', admin: 'Administrator' } as const;
const KEYS: (keyof CoreFields)[] = ['restaurantName', 'foodType', 'address', 'companyName', 'companyAddress', 'regNo', 'taxNo', 'bankId', 'accountNo', 'accountType'];

function Card({ title, hint, badge, summary, defaultOpen = false, signal = 0, children }: { title: string; hint?: string; badge?: string; summary?: string; defaultOpen?: boolean; signal?: number; children?: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  // A failed save opens every section so the problem can be seen.
  useEffect(() => {
    if (signal) setOpen(true);
  }, [signal]);
  return (
    <Accordion title={title} hint={hint} badge={badge} summary={summary} open={open} onToggle={() => setOpen((x) => !x)}>
      {children}
    </Accordion>
  );
}

export default function EditPage() {
  const { id } = useParams();
  const { data, error } = useFranchises();
  const f = data?.find((x) => x.id === id);

  return (
    <>
      <PageHeader title="Edit franchise" description={f ? `${f.name}. Changes only apply to this franchise. Last updated ${formatStamp(f.updatedAt)}.` : undefined} />
      <div className="px-4 py-6 sm:px-8">
        {error ? (
          <Notice>{error}</Notice>
        ) : !data ? (
          <p className="py-16 text-center text-sm text-ink-muted">Loading…</p>
        ) : !f ? (
          <Notice>We could not find that franchise.</Notice>
        ) : f.status !== 'active' ? (
          <Notice tone="warn">Details can be edited once the franchise is approved.</Notice>
        ) : (
          <WithDetails f={f} />
        )}
      </div>
    </>
  );
}

/** The list only has the summary, so the details are fetched before the form opens. Otherwise saving would overwrite them with blanks. */
function WithDetails({ f }: { f: Franchise }) {
  const [details, setDetails] = useState<Franchise['details'] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    franchiseApi.details(f.id).then(
      (d) => alive && setDetails(d),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [f.id]);
  if (failed) return <Notice>We could not load the details. Please try again.</Notice>;
  if (!details) return <p className="py-16 text-center text-sm text-ink-muted">Loading…</p>;
  return <Form key={f.id} f={{ ...f, details }} />;
}

function Form({ f }: { f: Franchise }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { banks, failed: banksFailed, retry } = useBanks();
  const [v, setV] = useState<CoreFields>(() => Object.fromEntries(KEYS.map((k) => [k, f.details[k]])) as unknown as CoreFields);
  const [sameAddress, setSameAddress] = useState(() => !!f.details.address.trim() && f.details.companyAddress.trim() === f.details.address.trim());
  /** The bank account EasyEats has already confirmed. Once it is confirmed it can only be changed through Support. */
  const [account, setAccount] = useState<BankAccount | null>(null);
  useEffect(() => {
    let alive = true;
    paymentsApi.banking(f.id).then((b) => alive && setAccount(b.account), () => undefined);
    return () => {
      alive = false;
    };
  }, [f.id]);
  const [tried, setTried] = useState(false);
  const [signal, setSignal] = useState(0);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  // undefined = leave the picture as it is, File = replace it, null = go back to the placeholder.
  const [picture, setPicture] = useState<File | null | undefined>(undefined);
  const [preview, setPreview] = useState<string | undefined>(undefined);
  const [pictureError, setPictureError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!(picture instanceof File)) return setPreview(undefined);
    const url = URL.createObjectURL(picture);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [picture]);
  const shownPicture = picture === null ? undefined : (preview ?? f.image);
  const errors = validateCore(KEYS, v, banks);
  const set = (patch: Partial<CoreFields>) => (setV((x) => ({ ...x, ...patch })), setFailed(false));
  const e = (k: keyof CoreFields) => (tried ? errors[k] : undefined);
  const text = (k: keyof CoreFields, label: string, optional = false) => <TextField label={optional ? `${label} (optional)` : label} value={v[k]} onChange={(x) => set({ [k]: x })} error={e(k)} />;
  const bank = banks.find((b) => b.id === v.bankId);

  async function save() {
    setTried(true);
    if (Object.keys(errors).length) return setSignal((n) => n + 1);
    setSaving(true);
    setFailed(false);
    try {
      // Company details are not changed here. They are sent to Support to check, and everything else saves now.
      const changed = COMPANY.filter(([k]) => v[k].trim() !== f.details[k].trim());
      const apply = { ...v };
      for (const [k] of changed) apply[k] = f.details[k];
      await franchiseApi.updateDetails(f.id, apply);
      if (picture !== undefined) await franchiseApi.setImage(f.id, picture);
      let ref = '';
      if (changed.length && user) {
        const c = await casesApi.create(
          {
            title: `Details change: ${f.name}`,
            category: 'Account & Users',
            storeId: f.id,
            description: `Please update the details for ${f.name}:\n${changed.map(([k, label]) => `${label}: ${f.details[k] || '(empty)'} → ${v[k].trim() || '(empty)'}`).join('\n')}`,
            files: [],
          },
          { name: `${user.firstName} ${user.surname}`, role: 'franchise', title: ROLE_TITLE[user.role] },
        );
        ref = c.ref;
      }
      navigate(dash('/franchise'), { state: { toast: ref ? `Details updated. Your change is with Support as case ${ref}.` : 'Franchise details updated successfully.' } });
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <div className="flex max-w-[860px] flex-col gap-5">
      {failed && <Notice>{FAILED}</Notice>}

      <Card title="Owners" summary="Managed by each owner" signal={0}>
        <p className="m-0 text-[14px] text-ink-soft">Owners can't be changed here. Each owner updates their own details from their EasyEats account.</p>
      </Card>

      <Card title="Picture" hint="Shown to customers on WhatsApp." summary={shownPicture ? 'Picture added' : 'No picture yet'}>
        <div className="flex items-center gap-4">
          <FranchisePicture src={shownPicture} name={v.restaurantName} className="h-24 w-24" />
          <div className="flex flex-col items-start gap-1">
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-label="Upload picture"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const p = pictureProblem(file);
                setPictureError(p ?? '');
                if (!p) (setPicture(file), setFailed(false));
                e.target.value = '';
              }}
            />
            <button type="button" onClick={() => fileInput.current?.click()} className="min-h-[44px] rounded-xl border border-[#D9D1C5] bg-white px-4 text-sm font-bold hover:bg-page">
              {shownPicture ? 'Change picture' : 'Upload picture'}
            </button>
            {shownPicture && (
              <button type="button" onClick={() => (setPicture(null), setPictureError(''))} className="min-h-[44px] px-1 text-sm font-bold text-bad hover:underline">
                Remove picture
              </button>
            )}
            <span className="text-[13px] text-ink-muted">Square works best. JPG, PNG or WebP, up to 5 MB. It is cropped to a square.</span>
            {pictureError && <span role="alert" className="text-[13px] font-medium text-bad">{pictureError}</span>}
          </div>
        </div>
      </Card>

      <Card title="Franchise" defaultOpen signal={signal} summary={`${v.restaurantName} · ${v.foodType || 'No food type'}`} hint="Changes here open a support case so EasyEats can check them. The current details stay until Support has done it." badge="Checked by Support">
        <div className="grid gap-4 sm:grid-cols-2">
          {text('restaurantName', 'Restaurant name')}
          <SelectField label="Type of food" value={v.foodType} onChange={(x) => set({ foodType: x })} options={FOOD_TYPES.map((t) => ({ value: t, label: t }))} error={e('foodType')} />
          <div className="sm:col-span-2">{text('address', 'Street address')}</div>
        </div>
      </Card>

      <Card title="Business" signal={signal} summary={v.companyName || 'Not filled in'} hint="Changes here open a support case so EasyEats can check them." badge="Checked by Support">
      <div className="grid gap-4 sm:grid-cols-2">
        {text('companyName', 'Company name')}
        <div className="flex flex-col gap-3 sm:col-span-2">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-2">
            <span className="text-sm font-semibold">Company address is the same as the restaurant address</span>
            <Switch checked={sameAddress} onChange={(on) => (setSameAddress(on), on && set({ companyAddress: v.address }))} label="Company address is the same as the restaurant address" />
          </div>
          {sameAddress ? <p className="m-0 rounded-xl bg-page px-4 py-3 text-sm text-ink-soft">{v.address || 'Fill in the restaurant street address above first.'}</p> : text('companyAddress', 'Street address')}
        </div>
        {text('regNo', 'Company registration number')}
        {text('taxNo', 'Tax number', true)}
      </div>
      </Card>

      <Card title="Bank account" signal={signal} summary={account ? `${account.bankName} •••• ${account.accountLast4}` : bank?.name || 'Not set'} hint="Where we pay your orders into.">
      {account ? (
        <>
          <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
            {[
              ['Bank', account.bankName],
              ['Branch code', account.branchCode],
              ['Account number', `•••• ${account.accountLast4}`],
              ['Account type', account.accountType],
            ].map(([k, val]) => (
              <div key={k}>
                <dt className="text-xs font-bold uppercase tracking-wide text-ink-muted">{k}</dt>
                <dd className="m-0 mt-1 text-[15px]">{val}</dd>
              </div>
            ))}
          </dl>
          <p className="m-0 text-[13px] text-ink-muted">
            Confirmed with a micro-deposit on {dayLabel(account.verifiedOn)}. To change this account,{' '}
            <Link to={dash('/support')} className="font-bold text-brand-deep underline">
              contact Support
            </Link>
            .
          </p>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Bank" value={v.bankId} onChange={(x) => set({ bankId: x })} options={banks.map((b) => ({ value: b.id, label: b.name }))} placeholder="Select your bank" error={e('bankId')} />
        <ReadOnlyField label="Branch code" value={bank?.branchCode ?? '—'} hint="Filled in from your bank. You cannot edit it." />
        {text('accountNo', 'Account number')}
        <SelectField label="Account type" value={v.accountType} onChange={(x) => set({ accountType: x })} options={ACCOUNT_TYPES.map((t) => ({ value: t, label: t }))} error={e('accountType')} />
        </div>
      )}
      </Card>
      {banksFailed && (
        <Notice>
          We could not load the list of banks, so banking details cannot be changed right now.{' '}
          <button type="button" onClick={retry} className="font-bold underline">
            Retry
          </button>
        </Notice>
      )}

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-page/95 px-1 py-4 backdrop-blur">
        <button type="button" onClick={() => navigate(dash('/franchise'))} disabled={saving} className={`${BTN} border border-[#D9D1C5] bg-white hover:bg-page`}>
          Cancel
        </button>
        <button type="button" onClick={save} disabled={saving} className={`${BTN} bg-brand text-brand-ink hover:bg-[#D9731A] disabled:bg-[#E4E0DA] disabled:text-[#8A8178]`}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  );
}
