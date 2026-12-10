import { useEffect, useRef, useState } from 'react';
import { Modal, Sheet } from '../../../components/ui/Dialog';
import Notice from '../../../components/ui/Notice';
import CopyButton from '../../../components/CopyButton';
import Icon from '../../../components/Icon';
import { normaliseZaPhone } from '../../../lib/phone';
import { membershipApi } from '../../membership/api';
import JoinOverview from '../../membership/JoinOverview';
import VerifyContactModal from '../../membership/VerifyContactModal';
import { franchiseApi } from '../api';
import { useBanks } from '../useFranchises';
import type { Errors } from '../validate';
import { FranchiseError, type ApplicationInput, type Franchise, type SubmitReceipt, type WizardContext } from '../types';
import BusinessStep from './BusinessStep';
import DetailsStep from './DetailsStep';
import { blankDraft, draftFromRejected, firstBadStep, toInput, validateStep, type Draft, type Step } from './draft';
import OwnersStep from './OwnersStep';
import ReviewStep from './ReviewStep';

const STEP_NAMES = ['Owner details', 'Franchise details', 'Business details', 'Review'];

const FAILED = 'Something went wrong. Your information has been kept. Please try again.';
const TERMS_CHANGED = 'The Terms and Conditions were updated while you were filling this in. Please read them again and tick the box to confirm.';

interface Props {
  /** The rejected application being replaced, when reapplying (FR-601). */
  rejected?: Franchise;
  onClose: () => void;
  /** Called once the application is saved, so the list can refresh. */
  onSubmitted: () => void;
  /** A new member has no signed-in profile yet: the page hands over who they are instead of loading it. */
  context?: WizardContext;
  /** Replaces the signed-in submit, for a new member's application. */
  submitWith?: (input: ApplicationInput) => Promise<SubmitReceipt>;
  /** Heading and words on the final screen, when the default does not fit. */
  title?: string;
  done?: { heading: string; lines: string[]; button: string };
  /** The public registration: the first owner proves their email and phone with a code before the form carries on. */
  verifyContact?: boolean;
  /** Opens on the "How to join" screen before the first step. */
  welcome?: boolean;
}

const BTN = 'inline-flex min-h-[48px] items-center justify-center rounded-xl px-6 text-[15px] font-bold transition-colors disabled:cursor-not-allowed';

export default function FranchiseWizard({ rejected, onClose, onSubmitted, context, submitWith, title: titleProp, done, verifyContact, welcome }: Props) {
  const reapply = !!rejected;
  const { banks, failed: banksFailed, retry } = useBanks();
  const [ctx, setCtx] = useState<WizardContext | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [d, setD] = useState<Draft | null>(null);
  const [intro, setIntro] = useState(!!welcome);
  const [introPage, setIntroPage] = useState<0 | 1>(0);
  const [step, setStep] = useState<Step>(1);
  const [tried, setTried] = useState<Partial<Record<Step, boolean>>>({});
  const [dirty, setDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [reference, setReference] = useState<string | null>(null);
  // The email and phone that were verified, so going back and forward does not ask again, and changing either does.
  const [verified, setVerified] = useState<string | null>(null);
  const [contact, setContact] = useState<{ email: string; phone: string } | null>(null);
  const [checking, setChecking] = useState(false);
  const key = useRef(crypto.randomUUID());
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    (context ? Promise.resolve(context) : franchiseApi.loadWizardContext()).then(
      (c) => {
        if (!live) return;
        setCtx(c);
        setD(rejected ? draftFromRejected(c.owners, rejected) : blankDraft(c.owners));
      },
      () => live && setLoadFailed(true),
    );
    return () => {
      live = false;
    };
  }, [rejected, context]);

  // FR-591: warn on browser refresh / close while there is unsaved application data.
  useEffect(() => {
    if (!dirty || reference) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, reference]);

  useEffect(() => {
    top.current?.scrollIntoView?.({ block: 'start' });
  }, [step]);

  const set = (patch: Partial<Draft>) => {
    setD((cur) => cur && { ...cur, ...patch });
    setDirty(true);
    setProblem(null);
    setDuplicate(false);
  };

  const errors = d ? validateStep(step, d, banks) : {};
  // The conflict (VAL-FRN-020) shows as soon as both answers are given, whichever came first.
  const live: Errors = step === 2 && errors.conflict ? { conflict: errors.conflict } : {};
  const shown = tried[step] ? errors : live;

  const askClose = () => (reference || !dirty ? onClose() : setConfirmDiscard(true));

  async function next() {
    if (!d || checking) return;
    const e = validateStep(step, d, banks);
    setTried((t) => ({ ...t, [step]: true }));
    if (Object.keys(e).length) return;
    if (step === 1 && verifyContact) {
      const first = d.owners[0];
      const phone = first?.kind === 'new' ? normaliseZaPhone(first.data.phone) : null;
      if (first?.kind === 'new' && phone) {
        setChecking(true);
        setProblem(null);
        try {
          for (const o of d.owners) {
            if (o.kind !== 'new') continue;
            if (!(await membershipApi.emailAvailable(o.data.email.trim()))) {
              setProblem(`${o.data.email.trim()} is already registered on EasyEats. Use a different email address.`);
              return;
            }
          }
        } finally {
          setChecking(false);
        }
        const email = first.data.email.trim();
        if (verified !== `${email.toLowerCase()}|${phone}`) return setContact({ email, phone });
      }
    }
    setStep((s) => (s + 1) as Step);
  }

  async function submit() {
    if (!d || processing || !d.accurate || !d.terms) return;
    const bad = firstBadStep(d, banks);
    if (bad) {
      setTried((t) => ({ ...t, [bad]: true }));
      setStep(bad);
      return;
    }
    setProcessing(true);
    setProblem(null);
    setDuplicate(false);
    try {
      const r = await (submitWith ?? franchiseApi.submit)(toInput(d, key.current, rejected?.reference));
      setReference(r.reference);
      onSubmitted();
    } catch (err) {
      if (err instanceof FranchiseError && err.code === 'duplicate') setDuplicate(true);
      else if (err instanceof FranchiseError && err.code === 'terms_changed') {
        set({ terms: false });
        setProblem(TERMS_CHANGED);
      } else setProblem(FAILED);
    } finally {
      setProcessing(false);
    }
  }

  const title = titleProp ?? (reapply ? 'Reapply: Add New Franchise' : 'Add New Franchise');

  if (reference) {
    return (
      <Sheet title={title} onClose={onClose} footer={<><span className="flex-1" /><button type="button" onClick={onClose} className={`${BTN} bg-brand text-brand-ink hover:bg-[#D9731A]`}>{done?.button ?? 'Done'}</button></>}>
        <div className="flex flex-col items-center gap-3 px-2 py-8 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-st-accepted-bg text-st-accepted-fg">
            <Icon name="check" size={30} strokeWidth={2.6} />
          </span>
          <h3 className="m-0 font-heading text-2xl font-normal tracking-tight">{done?.heading ?? 'Your franchise has been submitted for review'}</h3>
          <p className="m-0 flex flex-wrap items-center justify-center gap-2.5 text-[15px] text-ink-soft">
            <span>
              Reference: <strong className="tabular-nums text-ink">{reference}</strong>
            </span>
            <CopyButton value={reference} label="Copy reference" />
          </p>
          {(done?.lines ?? ['You will be notified once it is approved. It will not be active until then.', 'Our admin team has been notified via Jira with all your submitted information and documents.']).map((l, i) => (
            <p key={l} className={`m-0 max-w-[460px] leading-relaxed ${i === 0 ? 'text-[15px] text-ink-soft' : 'text-sm text-ink-muted'}`}>{l}</p>
          ))}
        </div>
      </Sheet>
    );
  }

  if (intro) {
    return (
      <Sheet
        title={introPage === 0 ? 'How to join EasyEats' : 'Documents you will need'}
        eyebrow={introPage === 0 ? 'Become a member' : undefined}
        onClose={onClose}
        footer={
          <>
            {introPage === 0 ? (
              <button type="button" onClick={onClose} className={`${BTN} border border-[#D9D1C5] bg-white hover:bg-page`}>
                Cancel
              </button>
            ) : (
              <button type="button" aria-label="Back to the steps" onClick={() => setIntroPage(0)} className={`${BTN} w-12 border border-[#D9D1C5] bg-white px-0! hover:bg-page`}>
                <Icon name="arrowLeft" size={20} strokeWidth={2.4} />
              </button>
            )}
            <span className="flex flex-1 items-center justify-center gap-2" role="group" aria-label={`Page ${introPage + 1} of 2`}>
              {[0, 1].map((i) => (
                <span key={i} className={`h-2 rounded-full transition-all ${introPage === i ? 'w-6 bg-brand' : 'w-2 bg-line-strong'}`} />
              ))}
            </span>
            {introPage === 0 ? (
              <button type="button" aria-label="Next: documents you will need" onClick={() => setIntroPage(1)} className={`${BTN} w-12 bg-brand px-0! text-brand-ink hover:bg-[#D9731A]`}>
                <Icon name="arrowRight" size={20} strokeWidth={2.4} />
              </button>
            ) : (
              <button type="button" onClick={() => setIntro(false)} className={`${BTN} bg-brand text-brand-ink hover:bg-[#D9731A]`}>
                Start registration
              </button>
            )}
          </>
        }
      >
        <JoinOverview page={introPage} />
      </Sheet>
    );
  }

  const header = (
    <ol aria-label="Progress" className="m-0 flex list-none items-center gap-2 p-0">
      {STEP_NAMES.map((n, i) => {
        const done = i + 1 < step;
        const cur = i + 1 === step;
        return (
          <li key={n} aria-current={cur ? 'step' : undefined} className="flex flex-1 items-center gap-2">
            <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full border text-sm font-bold ${done ? 'border-good bg-good text-white' : cur ? 'border-brand bg-brand text-brand-ink' : 'border-[#D9D1C5] bg-white text-ink-muted'}`}>{done ? '✓' : i + 1}</span>
            <span className={`hidden text-sm sm:inline ${cur ? 'font-bold text-ink' : 'font-medium text-ink-muted'}`}>{n}</span>
            {i < 3 && <span className={`h-px flex-1 ${done ? 'bg-good' : 'bg-line'}`} />}
          </li>
        );
      })}
    </ol>
  );

  const ready = !!d?.accurate && !!d?.terms;
  const footer = (
    <>
      <button type="button" onClick={() => (step === 1 ? askClose() : setStep((s) => (s - 1) as Step))} disabled={processing} className={`${BTN} border border-[#D9D1C5] bg-white hover:bg-page`}>
        {step === 1 ? 'Cancel' : 'Back'}
      </button>
      <span className="flex-1" />
      <button type="button" onClick={step === 4 ? submit : next} disabled={!d || processing || checking || (step === 4 && !ready)} className={`${BTN} bg-brand text-brand-ink hover:bg-[#D9731A] disabled:bg-[#E4E0DA] disabled:text-[#8A8178]`}>
        {processing ? 'Submitting…' : checking ? 'Checking…' : step === 4 ? 'Submit application' : 'Next'}
      </button>
    </>
  );

  return (
    <>
      <Sheet title={title} onClose={askClose} header={header} footer={footer}>
        <div ref={top} className="flex flex-col gap-5">
          {rejected && step !== 4 && (
            <Notice tone="info">We have filled this in from your rejected application {rejected.reference}. Please review everything, and upload your documents again.</Notice>
          )}
          {problem && <Notice>{problem}</Notice>}
          {loadFailed ? (
            <Notice>We could not load your owner details. Close this and try again.</Notice>
          ) : !d || !ctx ? (
            <p className="m-0 py-10 text-center text-sm text-ink-muted">Loading…</p>
          ) : step === 1 ? (
            <OwnersStep d={d} set={set} errors={shown} tried={!!tried[1]} />
          ) : step === 2 ? (
            <DetailsStep d={d} set={set} errors={shown} tried={!!tried[2]} company={ctx.company} />
          ) : step === 3 ? (
            <BusinessStep d={d} set={set} errors={shown} tried={!!tried[3]} banks={banks} banksFailed={banksFailed} retryBanks={retry} />
          ) : (
            <ReviewStep d={d} set={set} banks={banks} goTo={setStep} duplicate={duplicate} />
          )}
        </div>
      </Sheet>

      {contact && (
        <VerifyContactModal
          email={contact.email}
          phone={contact.phone}
          onBack={() => setContact(null)}
          onVerified={() => {
            setVerified(`${contact.email.toLowerCase()}|${contact.phone}`);
            setContact(null);
            setStep(2);
          }}
        />
      )}

      {confirmDiscard && (
        <Modal
          alert
          title="Discard this franchise application?"
          onClose={() => setConfirmDiscard(false)}
          footer={
            <>
              <button type="button" onClick={() => setConfirmDiscard(false)} className={`${BTN} border border-[#D9D1C5] bg-white hover:bg-page`}>
                Keep editing
              </button>
              <button type="button" onClick={onClose} className={`${BTN} bg-bad text-white hover:opacity-90`}>
                Discard
              </button>
            </>
          }
        >
          <p className="m-0 text-[15px] text-ink-soft">All entered information will be lost.</p>
        </Modal>
      )}
    </>
  );
}
