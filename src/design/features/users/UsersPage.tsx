import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import { useStore } from '../../components/StoreContext';
import Toast, { useToast } from '../../components/Toast';
import Button from '../../components/ui/Button';
import { Modal } from '../../components/ui/Dialog';
import Notice from '../../components/ui/Notice';
import { formatZaPhone } from '../../lib/phone';
import { useAuth } from '../auth/AuthContext';
import { usersApi } from './api';
import { canManageMember, ROLE_NAME, STATUS_LABEL, UsersError, type MemberStatus, type TeamMember } from './types';
import UserFormModal from './UserFormModal';
import { Pager, usePaged } from '../../components/ui/Pager';

type Tab = 'all' | 'active' | 'awaiting' | 'inactive';
const TABS: [Tab, string][] = [
  ['all', 'All'],
  ['active', 'Active'],
  ['awaiting', 'Awaiting activation'],
  ['inactive', 'Inactive'],
];
const inTab = (m: TeamMember, t: Tab) => t === 'all' || (t === 'awaiting' ? m.status === 'pending' || m.status === 'expired' : m.status === t);

const CHIP: Record<MemberStatus, { bg: string; fg: string; icon: string }> = {
  active: { bg: '#DCFCE7', fg: '#166534', icon: 'M5 12.5l4.5 4.5L19 7.5' },
  pending: { bg: '#FEF0D3', fg: '#7A3E06', icon: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.5V12l3 2' },
  expired: { bg: '#FDECEA', fg: '#8F1F18', icon: 'M12 8v5M12 16.5v.01' },
  inactive: { bg: '#E7E2DA', fg: '#4B433A', icon: 'M6 12h12' },
};
const RANK: Record<TeamMember['status'], number> = { active: 0, pending: 1, expired: 2, inactive: 3 };
const GLYPH = {
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  off: 'M9 11a4 4 0 100-8 4 4 0 000 8zM3 21v-1a6 6 0 0112 0v1M17 8l5 5M22 8l-5 5',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  on: 'M9 11a4 4 0 100-8 4 4 0 000 8zM3 21v-1a6 6 0 0112 0v1M16 11l2 2 4-4',
} as const;
const ICON_BTN = 'inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#D9D1C5] bg-white text-ink-soft hover:bg-page hover:text-ink';
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function Glyph({ name }: { name: keyof typeof GLYPH }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={GLYPH[name]} />
    </svg>
  );
}

/** Owners manage everyone. A manager sees and invites only the sales people at their own store. */
export default function UsersPage() {
  const { user, can } = useAuth();
  const { stores } = useStore();
  const salesOnly = !can('users.manage');
  const toast = useToast();
  const [data, setData] = useState<TeamMember[] | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [form, setForm] = useState<{ member?: TeamMember } | null>(null);
  const [off, setOff] = useState<TeamMember | null>(null);
  const [del, setDel] = useState<TeamMember | null>(null);
  const [delError, setDelError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const storeIds = useMemo(() => stores.map((s) => s.id), [stores]);
  const load = () => {
    setError(false);
    usersApi.list().then(
      (all) => setData(salesOnly ? all.filter((m) => canManageMember(user?.role, storeIds, m)) : all),
      () => setError(true),
    );
  };
  useEffect(load, []);

  const storeName = (id: string | null, role: TeamMember['role']) => (id ? (stores.find((s) => s.id === id)?.name ?? id) : role === 'owner' ? 'All stores' : 'Not assigned');
  const replace = (m: TeamMember) => setData((d) => d && d.map((x) => (x.id === m.id ? m : x)));
  const isMe = (m: TeamMember) => m.email.toLowerCase() === user?.email.toLowerCase();

  const expired = useMemo(() => (data ?? []).filter((m) => m.status === 'expired'), [data]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data ?? [])
      .filter((m) => inTab(m, tab) && (!needle || `${m.firstName} ${m.surname} ${m.email}`.toLowerCase().includes(needle)))
      // You first, then active people, then those still to activate, then inactive ones. Newest first within each.
      .sort((a, b) => (isMe(a) ? -1 : isMe(b) ? 1 : RANK[a.status] - RANK[b.status] || b.addedAt.localeCompare(a.addedAt)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, tab, q]);
  const paged = usePaged(rows, `${tab}|${q}`);

  async function resend(ms: TeamMember[]) {
    setBusy(ms.map((m) => m.id).join());
    try {
      const sent = await usersApi.resendActivation(ms.map((m) => m.id));
      sent.forEach(replace);
      toast.show(sent.length === 1 ? `New link sent to ${sent[0].email}` : `New links sent to ${sent.length} people`);
    } catch {
      toast.show('We could not send the link. Please try again.');
    } finally {
      setBusy(null);
    }
  }
  async function reactivate(m: TeamMember) {
    setBusy(m.id);
    try {
      replace(await usersApi.setActive(m.id, true));
      toast.show(`${m.firstName} can sign in again`);
    } catch {
      toast.show('We could not do that. Please try again.');
    } finally {
      setBusy(null);
    }
  }
  const [offError, setOffError] = useState<string | null>(null);
  async function deactivate() {
    if (!off) return;
    setBusy(off.id);
    setOffError(null);
    try {
      replace(await usersApi.setActive(off.id, false));
      toast.show(`${off.firstName} can no longer sign in`);
      setOff(null);
    } catch (e) {
      setOffError(e instanceof UsersError && e.code === 'last_owner' ? 'There must always be at least one active owner.' : 'We could not do that. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!del) return;
    setBusy(del.id);
    setDelError(null);
    try {
      await usersApi.remove(del.id);
      setData((d) => d && d.filter((x) => x.id !== del.id));
      toast.show(`${del.firstName} ${del.surname} was deleted`);
      setDel(null);
    } catch {
      setDelError('We could not delete this person. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  const count = (t: Tab) => (data ?? []).filter((m) => inTab(m, t)).length;

  return (
    <>
      <PageHeader title="Users" description={salesOnly ? 'The sales people who can work Transactions for your store.' : 'The store managers, sales people and additional owners who can sign in to your franchises.'}>
        <span className="flex-1" />
        <button type="button" data-tour="users-add" onClick={() => setForm({})} className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-brand px-5 text-[15px] font-bold text-brand-ink hover:bg-[#D9731A]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add user
        </button>
      </PageHeader>

      <div className="flex flex-col gap-5 px-4 py-6 sm:px-8">
        {error && (
          <Notice>
            We could not load your users.{' '}
            <button type="button" onClick={load} className="font-bold underline">
              Try again
            </button>
          </Notice>
        )}
        {expired.length > 0 && tab !== 'active' && tab !== 'inactive' && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[14px] bg-warn-tint px-4 py-2 text-sm font-medium text-st-incoming-fg">
            <span>
              {expired.length} activation {expired.length === 1 ? 'link has' : 'links have'} expired, so {expired.length === 1 ? 'that person' : 'those people'} cannot finish setting up yet.
            </span>
            <button type="button" disabled={!!busy} onClick={() => void resend(expired)} className="min-h-[44px] text-sm font-bold underline disabled:opacity-60">
              Send new {expired.length === 1 ? 'link' : 'links to all'}
            </button>
          </div>
        )}

        {!data ? (
          <p className="py-16 text-center text-sm text-ink-muted">{error ? '' : 'Loading your users…'}</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" aria-label="Status" className="flex flex-wrap gap-1.5">
                {TABS.map(([k, label]) => (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-[44px] rounded-full px-5 text-sm font-semibold ${tab === k ? 'bg-brand-ink text-white' : 'text-ink-soft hover:bg-white'}`}>
                    {label} <span className={`ml-1 tabular-nums ${tab === k ? 'text-side-text' : 'text-ink-muted'}`}>{count(k)}</span>
                  </button>
                ))}
              </div>
              <input type="search" aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" className="min-h-[44px] w-full rounded-xl border border-line-strong bg-white px-3 text-sm sm:w-[260px]" />
            </div>

            <div role="table" aria-label="Users" className="overflow-hidden rounded-2xl border border-line bg-white">
              <div role="row" className="hidden bg-[#FBF9F6] px-5 py-3 text-xs font-bold uppercase tracking-wider text-ink-muted md:flex md:gap-3">
                <span role="columnheader" className="flex-[2.4]">Name</span>
                <span role="columnheader" className="flex-[1.1]">Role</span>
                <span role="columnheader" className="flex-[1.3]">Store</span>
                <span role="columnheader" className="flex-[1.9]">Status</span>
                <span role="columnheader" className="flex-1">Added</span>
                <span role="columnheader" className="w-[148px] text-right">Actions</span>
              </div>
              {rows.length === 0 && <p className="m-0 px-5 py-10 text-center text-sm text-ink-muted">{q ? 'No one matches that search.' : 'No one has been added yet. Add a store manager, salesperson or another owner when you are ready.'}</p>}
              {paged.shown.map((m) => {
                const chip = CHIP[m.status];
                const name = `${m.firstName} ${m.surname}`;
                const waiting = m.status === 'pending' || m.status === 'expired';
                return (
                  <div key={m.id} role="row" className="flex flex-col gap-3 border-t border-line-soft px-5 py-4 first:border-t-0 md:flex-row md:items-center md:gap-3">
                    <div role="cell" className="min-w-0 md:flex-[2.4]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-bold">{name}</span>
                        {isMe(m) && <span className="rounded-full bg-brand-tint px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-deep">You</span>}
                      </div>
                      <div className="wrap-break-word text-[13px] text-ink-muted">{m.email}</div>
                      {m.phone && <div className="text-[13px] text-ink-muted">{formatZaPhone(m.phone)}</div>}
                    </div>
                    <div role="cell" className="text-sm font-medium md:flex-[1.1]">{ROLE_NAME[m.role]}</div>
                    <div role="cell" className={`text-sm md:flex-[1.3] ${m.storeId || m.role === 'owner' ? '' : 'text-ink-muted'}`}>{storeName(m.storeId, m.role)}</div>
                    <div role="cell" className="md:flex-[1.9]">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-bold" style={{ backgroundColor: chip.bg, color: chip.fg }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d={chip.icon} />
                        </svg>
                        {STATUS_LABEL[m.status]}
                      </span>
                    </div>
                    <div role="cell" className="text-[13px] text-ink-soft md:flex-1">{day(m.addedAt)}</div>
                    <div role="cell" className="flex gap-1.5 md:w-[148px] md:justify-end">
                      {isMe(m) ? (
                        <span className="text-xs text-ink-muted">Edit yourself in Settings</span>
                      ) : (
                        <>
                          {waiting && (
                            <button type="button" disabled={!!busy} onClick={() => void resend([m])} className={ICON_BTN} aria-label={`Send ${name} a new activation link`} title="Send a new activation link">
                              <Glyph name="mail" />
                            </button>
                          )}
                          <button type="button" onClick={() => setForm({ member: m })} className={ICON_BTN} aria-label={`Edit ${name}`} title="Edit">
                            <Glyph name="edit" />
                          </button>
                          {m.status === 'active' && (
                            <button type="button" onClick={() => (setOffError(null), setOff(m))} className={ICON_BTN} aria-label={`Deactivate ${name}`} title="Deactivate">
                              <Glyph name="off" />
                            </button>
                          )}
                          {m.status === 'inactive' && (
                            <>
                              <button type="button" disabled={!!busy} onClick={() => void reactivate(m)} className={ICON_BTN} aria-label={`Reactivate ${name}`} title="Reactivate">
                                <Glyph name="on" />
                              </button>
                              <button type="button" onClick={() => (setDelError(null), setDel(m))} className={`${ICON_BTN} hover:text-bad`} aria-label={`Delete ${name}`} title="Delete">
                                <Glyph name="trash" />
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {rows.length > 0 && <Pager page={paged.page} pageSize={paged.size} total={paged.total} noun="people" onPage={paged.setPage} />}
          </>
        )}
      </div>

      {form && (
        <UserFormModal
          stores={stores}
          member={form.member}
          salesOnly={salesOnly}
          onClose={() => setForm(null)}
          onSaved={(m, created) => {
            setData((d) => (d ? (created ? [...d, m] : d.map((x) => (x.id === m.id ? m : x))) : d));
            setForm(null);
            toast.show(created ? `Invitation sent to ${m.email}` : `${m.firstName} updated`);
          }}
        />
      )}

      {off && (
        <Modal
          title={`Deactivate ${off.firstName}?`}
          alert
          onClose={() => setOff(null)}
          footer={
            <>
              <Button variant="secondary" className="w-auto!" onClick={() => setOff(null)}>
                Keep active
              </Button>
              <Button variant="danger" onClick={() => void deactivate()} disabled={busy === off.id}>
                {busy === off.id ? 'Deactivating…' : 'Deactivate'}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3">
            <p className="m-0 text-[15px] leading-relaxed">
              {off.firstName} {off.surname} will not be able to sign in. Their account and history are kept, and you can reactivate them at any time.
            </p>
            {offError && <Notice>{offError}</Notice>}
          </div>
        </Modal>
      )}
      {del && (
        <Modal
          title={`Delete ${del.firstName}?`}
          alert
          onClose={() => setDel(null)}
          footer={
            <>
              <Button variant="secondary" className="w-auto!" onClick={() => setDel(null)}>
                Keep
              </Button>
              <Button variant="danger" onClick={() => void remove()} disabled={busy === del.id}>
                {busy === del.id ? 'Deleting…' : 'Delete'}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3">
            <p className="m-0 text-[15px] leading-relaxed">
              {del.firstName} {del.surname} will be removed for good. Their past activity stays in your records. To let them back in later you would have to invite them again.
            </p>
            {delError && <Notice>{delError}</Notice>}
          </div>
        </Modal>
      )}
      <Toast message={toast.message} side="left" />
    </>
  );
}
