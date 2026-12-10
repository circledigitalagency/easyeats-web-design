import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import { Modal, Sheet } from '../../components/ui/Dialog';
import Notice from '../../components/ui/Notice';
import Switch from '../../components/ui/Switch';
import { franchiseApi } from './api';
import { blankHours, cloneHours, DAYS, formatDay } from './format';
import { FranchiseError, type Franchise, type SpecialDay, type WeeklyHours } from './types';
import { useFranchises } from './useFranchises';
import FranchisePage from './FranchisePage';
import { hoursProblems, specialProblem } from './validate';
import { dash } from '../../integration/routes';

const BTN = 'inline-flex min-h-[48px] items-center justify-center rounded-xl px-6 text-[15px] font-bold disabled:cursor-not-allowed';
const TIME = 'min-h-[44px] rounded-xl border bg-white px-3 text-base tabular-nums';
const FAILED = 'Something went wrong. Your information has been kept — please try again.';

/** The hours editor opens over the franchise list, as a dialog, and closing it goes back to the list. */
export default function HoursPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error } = useFranchises();
  const f = data?.find((x) => x.id === id);
  const back = () => navigate(dash('/franchise'));

  return (
    <>
      <FranchisePage />
      {error || !data || !f || f.status !== 'active' ? (
        <Sheet title="Edit operating hours" onClose={back} footer={<button type="button" onClick={back} className={`${BTN} ml-auto border border-[#D9D1C5] bg-white hover:bg-page`}>Close</button>}>
          {error ? <Notice>{error}</Notice> : !data ? <p className="py-10 text-center text-sm text-ink-muted">Loading…</p> : !f ? <Notice>We could not find that franchise.</Notice> : <Notice tone="warn">Operating hours are available once the franchise is approved.</Notice>}
        </Sheet>
      ) : (
        <Editor key={f.id} f={f} onClose={back} />
      )}
    </>
  );
}

const CHIP = 'inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong bg-white px-4 text-sm font-semibold hover:bg-page';

function Editor({ f, onClose }: { f: Franchise; onClose: () => void }) {
  const navigate = useNavigate();
  const blank = f.hours === null;
  const [hours, setHours] = useState<WeeklyHours>(() => (f.hours ? cloneHours(f.hours) : blankHours()));
  const [specials, setSpecials] = useState<SpecialDay[]>(() => f.specials.map((s) => ({ ...s })));
  const [dirty, setDirty] = useState(false);
  const [dialog, setDialog] = useState<'save' | 'leave' | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const problems = hoursProblems(hours);
  const specialProblems = specials.map((s, i) => specialProblem(s, specials.filter((_, j) => j !== i)));
  const canSave = dirty && Object.keys(problems).length === 0 && specialProblems.every((p) => !p);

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
  const editSpecials = (next: SpecialDay[]) => (setSpecials(next), setDirty(true), setFailed(false));
  const patchSpecial = (id: string, patch: Partial<SpecialDay>) => editSpecials(specials.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const close = () => (dirty ? setDialog('leave') : onClose());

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

  const copyMonday = (include: (j: number) => boolean) => edit((h) => h.forEach((x, j) => j !== 0 && include(j) && ((x.open = h[0].open), (x.slots = h[0].slots.map((s) => ({ ...s }))))));

  return (
    <>
      <Sheet
        title="Edit operating hours"
        onClose={close}
        header={<p className="m-0 text-[15px] text-ink-muted">{f.name}</p>}
        footer={
          <>
            {dirty && <span className="text-sm text-ink-muted">Unsaved changes</span>}
            <span className="flex-1" />
            <button type="button" onClick={close} className={`${BTN} border border-line-strong bg-white hover:bg-page`}>
              Cancel
            </button>
            <button type="button" disabled={!canSave} onClick={() => setDialog('save')} className={`${BTN} bg-brand text-brand-ink hover:bg-[#D9731A] disabled:bg-[#E4E0DA] disabled:text-[#8A8178]`}>
              Save
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {blank && !dirty && <Notice tone="info">No hours set yet. Every day starts as Closed. Open the days you trade and save.</Notice>}
          {failed && <Notice>{FAILED}</Notice>}

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => copyMonday(() => true)} className={CHIP}>
              <Icon name="copy" size={16} strokeWidth={2} />
              Copy Monday to all days
            </button>
            <button type="button" onClick={() => copyMonday((j) => j < 5)} className={CHIP}>
              <Icon name="copy" size={16} strokeWidth={2} />
              Copy Monday to weekdays
            </button>
          </div>

          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {hours.map((d, i) => (
              <li key={DAYS[i]} className="flex flex-col gap-2 rounded-2xl border border-line p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <Switch checked={d.open} onChange={(v) => edit((h) => void (h[i].open = v))} label={`${DAYS[i]} open`} />
                  <span className="text-[16px] font-bold">{DAYS[i]}</span>
                  {!d.open && <span className="text-[15px] italic text-ink-muted">Closed</span>}
                </div>
                {d.open && (
                  <div className="flex flex-col gap-2 sm:items-end">
                    {d.slots.map((s, k) => (
                      <div key={k} className="flex flex-wrap items-center gap-2">
                        <input type="time" aria-label={`${DAYS[i]} opens${d.slots.length > 1 ? ` (window ${k + 1})` : ''}`} value={s.from} onChange={(e) => edit((h) => void (h[i].slots[k].from = e.target.value))} className={`${TIME} ${problems[i] ? 'border-st-declined-accent' : 'border-line-strong'}`} />
                        <span className="text-ink-muted">–</span>
                        <input type="time" aria-label={`${DAYS[i]} closes${d.slots.length > 1 ? ` (window ${k + 1})` : ''}`} value={s.to} onChange={(e) => edit((h) => void (h[i].slots[k].to = e.target.value))} className={`${TIME} ${problems[i] ? 'border-st-declined-accent' : 'border-line-strong'}`} />
                      </div>
                    ))}
                    {problems[i] && <span role="alert" className="text-[13px] font-medium text-bad">{problems[i]}</span>}
                    <button type="button" onClick={() => edit((h) => (h[i].slots.length > 1 ? h[i].slots.pop() : h[i].slots.push({ from: '17:00', to: '21:00' })))} className="inline-flex min-h-[36px] items-center gap-1.5 bg-transparent text-sm font-bold text-brand-deep hover:underline">
                      {d.slots.length > 1 ? 'Remove split shift' : (<><Icon name="plus" size={14} strokeWidth={2.4} /> Add split shift</>)}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <section aria-label="Special hours" className="flex flex-col gap-3 pt-2">
            <div className="flex items-center justify-between gap-3">
              <h3 className="m-0 text-sm font-bold uppercase tracking-wide text-ink-muted">Special hours</h3>
              <button type="button" onClick={() => editSpecials([...specials, { id: `s${Date.now()}`, date: '', closed: true, from: '09:00', to: '18:00' }])} className="inline-flex min-h-[40px] items-center gap-1.5 bg-transparent text-sm font-bold text-brand-deep hover:underline">
                <Icon name="plus" size={14} strokeWidth={2.4} /> Add date
              </button>
            </div>
            {specials.length === 0 && <p className="m-0 text-sm text-ink-muted">Public holidays or events when your times differ from the week above.</p>}
            {specials.map((s, i) => (
              <div key={s.id} className="flex flex-col gap-1 rounded-2xl border border-line p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <input type="date" aria-label="Special date" value={s.date} onChange={(e) => patchSpecial(s.id, { date: e.target.value })} className={`${TIME} ${specialProblems[i] ? 'border-st-declined-accent' : 'border-line-strong'}`} />
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-[15px] font-semibold">
                    <input type="checkbox" className="h-[18px] w-[18px] accent-[#F28C28]" checked={s.closed} onChange={(e) => patchSpecial(s.id, { closed: e.target.checked })} />
                    Closed
                  </label>
                  {!s.closed && (
                    <span className="inline-flex items-center gap-2">
                      <input type="time" aria-label="Special opening time" value={s.from} onChange={(e) => patchSpecial(s.id, { from: e.target.value })} className={`${TIME} border-line-strong`} />
                      <span className="text-ink-muted">–</span>
                      <input type="time" aria-label="Special closing time" value={s.to} onChange={(e) => patchSpecial(s.id, { to: e.target.value })} className={`${TIME} border-line-strong`} />
                    </span>
                  )}
                  <button type="button" aria-label={s.date ? `Remove ${formatDay(s.date)}` : 'Remove this date'} onClick={() => editSpecials(specials.filter((x) => x.id !== s.id))} className="ml-auto h-11 w-11 rounded-xl bg-transparent text-xl leading-none text-ink-muted hover:bg-page">
                    ×
                  </button>
                </div>
                {specialProblems[i] && <span role="alert" className="text-[13px] font-medium text-bad">{s.date ? specialProblems[i] : 'Please choose a date'}</span>}
              </div>
            ))}
          </section>
        </div>
      </Sheet>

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
              <button type="button" onClick={() => (setDirty(false), onClose())} className={`${BTN} bg-bad text-white hover:opacity-90`}>
                Leave without saving
              </button>
              <button type="button" disabled={!canSave || saving} onClick={save} className={`${BTN} bg-brand text-brand-ink hover:bg-[#D9731A] disabled:bg-[#E4E0DA] disabled:text-[#8A8178]`}>
                {saving ? 'Saving…' : 'Save & close'}
              </button>
            </div>
          }
        >
          <p className="m-0 text-[15px] text-ink-soft">You have unsaved changes to operating hours. Save before leaving?</p>
          {!canSave && <p className="mb-0 mt-2 text-[13px] text-bad">Fix the entries marked in red before saving.</p>}
        </Modal>
      )}
    </>
  );
}
