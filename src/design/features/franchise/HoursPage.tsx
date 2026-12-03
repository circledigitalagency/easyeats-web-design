import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { Modal } from '../../components/ui/Dialog';
import Notice from '../../components/ui/Notice';
import Switch from '../../components/ui/Switch';
import { franchiseApi } from './api';
import { blankHours, cloneHours, DAYS, formatDay } from './format';
import { FranchiseError, type Franchise, type SpecialDay, type WeeklyHours } from './types';
import { useFranchises } from './useFranchises';
import { hoursProblems, specialProblem } from './validate';
import { dash } from '../../integration/routes';

const BTN = 'inline-flex min-h-[48px] items-center justify-center rounded-xl px-6 text-[15px] font-bold disabled:cursor-not-allowed';
const TIME = 'min-h-[44px] rounded-xl border bg-white px-3 text-base tabular-nums';
const FAILED = 'Something went wrong. Your information has been kept — please try again.';

export default function HoursPage() {
  const { id } = useParams();
  const { data, error } = useFranchises();
  const f = data?.find((x) => x.id === id);

  return (
    <>
      <PageHeader title="Edit operating hours" description={f ? `${f.name} · ${f.address}. Changes take effect straight away.` : undefined} />
      <div className="px-4 py-6 sm:px-8">
        {error ? (
          <Notice>{error}</Notice>
        ) : !data ? (
          <p className="py-16 text-center text-sm text-ink-muted">Loading…</p>
        ) : !f ? (
          <Notice>We could not find that franchise.</Notice>
        ) : f.status !== 'active' ? (
          <Notice tone="warn">Operating hours are available once the franchise is approved.</Notice>
        ) : (
          <Editor key={f.id} f={f} />
        )}
      </div>
    </>
  );
}

function Editor({ f }: { f: Franchise }) {
  const navigate = useNavigate();
  const blank = f.hours === null;
  const [hours, setHours] = useState<WeeklyHours>(() => (f.hours ? cloneHours(f.hours) : blankHours()));
  const [specials, setSpecials] = useState<SpecialDay[]>(() => f.specials.map((s) => ({ ...s })));
  const [dirty, setDirty] = useState(false);
  const [dialog, setDialog] = useState<'save' | 'leave' | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const problems = hoursProblems(hours);
  const canSave = Object.keys(problems).length === 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const edit = (fn: (h: WeeklyHours) => void) => {
    const h = cloneHours(hours);
    fn(h);
    setHours(h);
    setDirty(true);
    setFailed(false);
  };

  async function save() {
    setSaving(true);
    setFailed(false);
    try {
      await franchiseApi.saveHours(f.id, hours, specials);
      setDirty(false);
      navigate(dash('/franchise'), { state: { toast: 'Operating hours updated successfully.' } });
    } catch (e) {
      setDialog(null);
      setFailed(true);
      if (!(e instanceof FranchiseError)) console.error(e);
    } finally {
      setSaving(false);
    }
  }

  const copyTo = (from: number, include: (j: number) => boolean) => edit((h) => h.forEach((x, j) => j !== from && include(j) && ((x.open = h[from].open), (x.slots = h[from].slots.map((s) => ({ ...s }))))));

  return (
    <div className="flex max-w-[820px] flex-col gap-6">
      {blank && !dirty && <Notice tone="info">No hours set yet. Every day starts as Closed. Open the days you trade and save.</Notice>}
      {failed && <Notice>{FAILED}</Notice>}

      <ul className="m-0 flex list-none flex-col p-0">
        {hours.map((d, i) => (
          <li key={DAYS[i]} className="flex flex-col gap-2 border-b border-line-soft py-3">
            <div className="flex items-center gap-4">
              <span className="w-28 flex-none text-[15px] font-bold">{DAYS[i]}</span>
              <Switch checked={d.open} onChange={(v) => edit((h) => void (h[i].open = v))} label={`${DAYS[i]} open`} />
              <span className={`text-sm font-semibold ${d.open ? 'text-st-accepted-fg' : 'text-ink-muted'}`}>{d.open ? 'Open' : 'Closed'}</span>
            </div>
            <div className={`flex flex-col gap-2 sm:pl-32 ${d.open ? '' : 'opacity-40'}`}>
              {d.slots.map((s, k) => (
                <div key={k} className="flex flex-wrap items-center gap-2">
                  <input type="time" aria-label={`${DAYS[i]} opens${d.slots.length > 1 ? ` (window ${k + 1})` : ''}`} value={s.from} disabled={!d.open} onChange={(e) => edit((h) => void (h[i].slots[k].from = e.target.value))} className={`${TIME} ${problems[i] ? 'border-st-declined-accent' : 'border-line-strong'}`} />
                  <span className="text-sm text-ink-muted">to</span>
                  <input type="time" aria-label={`${DAYS[i]} closes${d.slots.length > 1 ? ` (window ${k + 1})` : ''}`} value={s.to} disabled={!d.open} onChange={(e) => edit((h) => void (h[i].slots[k].to = e.target.value))} className={`${TIME} ${problems[i] ? 'border-st-declined-accent' : 'border-line-strong'}`} />
                </div>
              ))}
              {problems[i] && <span role="alert" className="text-[13px] font-medium text-bad">{problems[i]}</span>}
              {d.open && (
                <div className="flex flex-wrap gap-x-4">
                  <button type="button" onClick={() => edit((h) => (h[i].slots.length > 1 ? h[i].slots.pop() : h[i].slots.push({ from: '17:00', to: '21:00' })))} className="min-h-[44px] text-[13px] font-bold text-brand-deep hover:underline">
                    {d.slots.length > 1 ? 'Remove split shift' : '+ Add split shift'}
                  </button>
                  <button type="button" onClick={() => copyTo(i, () => true)} className="min-h-[44px] text-[13px] font-bold text-ink-soft hover:underline">
                    Copy {DAYS[i]} to all days
                  </button>
                  <button type="button" onClick={() => copyTo(i, (j) => j < 5)} className="min-h-[44px] text-[13px] font-bold text-ink-soft hover:underline">
                    Copy {DAYS[i]} to weekdays
                  </button>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>

      <Specials specials={specials} onChange={(s) => (setSpecials(s), setDirty(true), setFailed(false))} />

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <button type="button" onClick={() => (dirty ? setDialog('leave') : navigate(dash('/franchise')))} className={`${BTN} border border-[#D9D1C5] bg-white hover:bg-page`}>
          Cancel
        </button>
        <button type="button" disabled={!canSave} onClick={() => setDialog('save')} className={`${BTN} bg-brand text-brand-ink hover:bg-[#D9731A] disabled:bg-[#E4E0DA] disabled:text-[#8A8178]`}>
          Save hours
        </button>
        <Link to={dash("/franchise")} className="ml-auto text-sm font-semibold text-ink-soft hover:underline">
          Back to franchises
        </Link>
      </div>

      {dialog === 'save' && (
        <Modal
          alert
          title="Save these operating hours?"
          onClose={() => setDialog(null)}
          footer={
            <>
              <button type="button" onClick={() => setDialog(null)} disabled={saving} className={`${BTN} border border-[#D9D1C5] bg-white hover:bg-page`}>
                Cancel
              </button>
              <button type="button" onClick={save} disabled={saving} className={`${BTN} bg-brand text-brand-ink hover:bg-[#D9731A] disabled:bg-[#E4E0DA]`}>
                {saving ? 'Saving…' : 'Save'}
              </button>
            </>
          }
        >
          <p className="m-0 text-[15px] text-ink-soft">They will take effect immediately for active franchises.</p>
        </Modal>
      )}
      {dialog === 'leave' && (
        <Modal
          alert
          title="Unsaved changes"
          onClose={() => setDialog(null)}
          footer={
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setDialog(null)} className={`${BTN} border border-[#D9D1C5] bg-white hover:bg-page`}>
                Keep editing
              </button>
              <button type="button" onClick={() => (setDirty(false), navigate(dash('/franchise')))} className={`${BTN} bg-bad text-white hover:opacity-90`}>
                Leave without saving
              </button>
              <button type="button" disabled={!canSave || saving} onClick={save} className={`${BTN} bg-brand text-brand-ink hover:bg-[#D9731A] disabled:bg-[#E4E0DA] disabled:text-[#8A8178]`}>
                {saving ? 'Saving…' : 'Save & close'}
              </button>
            </div>
          }
        >
          <p className="m-0 text-[15px] text-ink-soft">You have unsaved changes to operating hours. Save before leaving?</p>
          {!canSave && <p className="mb-0 mt-2 text-[13px] text-bad">Fix the times marked in red before saving.</p>}
        </Modal>
      )}
    </div>
  );
}

function Specials({ specials, onChange }: { specials: SpecialDay[]; onChange: (s: SpecialDay[]) => void }) {
  const [draft, setDraft] = useState({ date: '', closed: true, from: '10:00', to: '18:00' });
  const [problem, setProblem] = useState<string | null>(null);
  const sorted = [...specials].sort((a, b) => a.date.localeCompare(b.date));

  function add() {
    const p = specialProblem(draft, specials);
    setProblem(p);
    if (p) return;
    onChange([...specials, { id: `s${Date.now()}`, ...draft }]);
    setDraft({ date: '', closed: true, from: '10:00', to: '18:00' });
  }

  return (
    <section aria-label="Special hours" className="flex flex-col gap-3">
      <div>
        <h3 className="m-0 font-heading text-lg font-normal tracking-tight">Special hours</h3>
        <p className="m-0 text-sm text-ink-muted">Public holidays or events when your times differ from the week above.</p>
      </div>
      {sorted.length > 0 && (
        <ul className="m-0 flex list-none flex-col p-0">
          {sorted.map((s) => (
            <li key={s.id} className="flex min-h-[48px] items-center gap-3 border-b border-line-soft text-[15px]">
              <span className="w-32 font-semibold">{formatDay(s.date)}</span>
              <span className="flex-1 text-ink-soft">{s.closed ? 'Closed' : `${s.from} to ${s.to}`}</span>
              <button type="button" aria-label={`Remove ${formatDay(s.date)}`} onClick={() => onChange(specials.filter((x) => x.id !== s.id))} className="min-h-[44px] px-2 text-sm font-bold text-bad hover:underline">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Date
          <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} className={`${TIME} border-line-strong`} />
        </label>
        <div className="flex min-h-[44px] items-center gap-2 text-sm font-semibold">
          <Switch checked={draft.closed} onChange={(v) => setDraft({ ...draft, closed: v })} label="Closed all day" />
          Closed
        </div>
        {!draft.closed && (
          <div className="flex items-center gap-2">
            <input type="time" aria-label="Special opening time" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} className={`${TIME} border-line-strong`} />
            <span className="text-sm text-ink-muted">to</span>
            <input type="time" aria-label="Special closing time" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className={`${TIME} border-line-strong`} />
          </div>
        )}
        <button type="button" onClick={add} className="min-h-[44px] rounded-xl border border-[#D9D1C5] bg-white px-4 text-sm font-bold hover:bg-page">
          Add special hours
        </button>
      </div>
      {problem && <span role="alert" className="text-[13px] font-medium text-bad">{problem}</span>}
    </section>
  );
}
