import { useState } from 'react';
import Button from '../../components/ui/Button';
import { Modal } from '../../components/ui/Dialog';
import Notice from '../../components/ui/Notice';
import TextField from '../../components/ui/TextField';
import { formatZaPhone, normaliseZaPhone } from '../../lib/phone';
import type { Role, Store } from '../auth/types';
import { usersApi } from './api';
import { UsersError, type MemberInput, type TeamMember } from './types';

const SELECT = 'min-h-[48px] w-full rounded-xl border-2 border-line-strong bg-white px-3.5 text-[15px] focus:border-brand focus:outline-hidden';
const ALL = '__all';

interface Props {
  stores: Store[];
  /** Present when editing. */
  member?: TeamMember;
  /** A manager inviting: the role is fixed to sales and the store to the manager's own. */
  salesOnly?: boolean;
  onClose: () => void;
  onSaved: (m: TeamMember, created: boolean) => void;
}

/** Add or edit one person. The same fields either way, except the email is fixed once it exists. */
export default function UserFormModal({ stores, member, salesOnly = false, onClose, onSaved }: Props) {
  const editing = !!member;
  const [first, setFirst] = useState(member?.firstName ?? '');
  const [last, setLast] = useState(member?.surname ?? '');
  const [email, setEmail] = useState(member?.email ?? '');
  const [phone, setPhone] = useState(member?.phone ? formatZaPhone(member.phone).replace('+27 ', '') : '');
  const [role, setRole] = useState<Role>(salesOnly ? 'sales' : (member?.role ?? 'manager'));
  const [store, setStore] = useState<string>(member ? (member.storeId ?? (member.role === 'owner' ? ALL : '')) : salesOnly && stores.length === 1 ? stores[0].id : '');
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<string | null>(null);

  async function save() {
    const e: Record<string, string> = {};
    if (!first.trim()) e.first = 'Enter a first name';
    if (!last.trim()) e.last = 'Enter a surname';
    if (!editing && !/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Enter a valid email address';
    if (!normaliseZaPhone(phone)) e.phone = 'Enter a valid South African number, like 82 555 0147';
    if (role !== 'owner' && !store) e.store = 'Choose the store they work at';
    setErrs(e);
    setFail(null);
    if (Object.keys(e).length) return;
    const input: MemberInput = { firstName: first, surname: last, email, phone, role, storeId: store && store !== ALL ? store : null };
    setBusy(true);
    try {
      const saved = editing ? await usersApi.update(member.id, input) : await usersApi.create(input);
      onSaved(saved, !editing);
    } catch (er) {
      if (er instanceof UsersError && er.code === 'email_taken') setErrs({ email: 'That email is already used by another account' });
      else if (er instanceof UsersError && er.code === 'last_owner') setErrs({ role: 'There must always be at least one active owner' });
      else if (er instanceof UsersError && er.code === 'store_required') setErrs({ store: 'Choose the store they work at' });
      else setFail('We could not save this. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={editing ? `Edit ${member.firstName}` : salesOnly ? 'Add a sales user' : 'Add a user'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" className="w-auto!" onClick={onClose}>
            Cancel
          </Button>
          <Button className="w-auto!" onClick={save} disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Add user'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {!editing && <Notice tone="info">We email them a link to activate their account. A temporary password is made for them and they must change it when they first sign in.</Notice>}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="First name" value={first} onChange={setFirst} error={errs.first} autoComplete="off" autoFocus />
          <TextField label="Surname" value={last} onChange={setLast} error={errs.last} autoComplete="off" />
        </div>
        {editing ? (
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-ink-soft">Email</span>
            <span className="wrap-break-word text-[15px] font-semibold">{member.email}</span>
            <span className="text-xs text-ink-muted">This is their login. They can change it themselves in Settings.</span>
          </div>
        ) : (
          <TextField label="Email" type="email" inputMode="email" value={email} onChange={setEmail} error={errs.email} autoComplete="off" />
        )}
        <TextField label="Cellphone" value={phone} onChange={setPhone} error={errs.phone} prefix="+27" inputMode="tel" autoComplete="off" />
        <div className="grid gap-4 sm:grid-cols-2">
          {salesOnly ? (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold">Role</span>
              <span className="flex min-h-[48px] items-center text-[15px] font-semibold">Sales</span>
            </div>
          ) : (
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Role
            <select
              aria-label="Role"
              value={role}
              onChange={(e) => {
                const r = e.target.value as Role;
                setRole(r);
                if (r === 'owner' && !store) setStore(ALL);
                if (r !== 'owner' && store === ALL) setStore('');
              }}
              className={SELECT}
            >
              <option value="manager">Store manager</option>
              <option value="sales">Sales</option>
              <option value="owner">Additional owner</option>
            </select>
            {errs.role && <span className="text-[13px] font-medium text-bad">{errs.role}</span>}
          </label>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Store
            <select aria-label="Store" value={store} onChange={(e) => setStore(e.target.value)} disabled={salesOnly && stores.length === 1} className={SELECT} aria-invalid={!!errs.store}>
              {role === 'owner' ? <option value={ALL}>All stores</option> : <option value="">Select a store</option>}
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {errs.store && <span className="text-[13px] font-medium text-bad">{errs.store}</span>}
          </label>
        </div>
        <p className="m-0 text-[13px] text-ink-muted">{role === 'owner' ? 'Owners can open every page.' : role === 'sales' ? 'Sales people work Transactions for their store. They cannot see anything else.' : 'Managers only see the store they are assigned to.'}</p>
        {fail && <Notice>{fail}</Notice>}
      </div>
    </Modal>
  );
}
