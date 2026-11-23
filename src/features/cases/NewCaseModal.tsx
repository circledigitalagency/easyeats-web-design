import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../components/StoreContext';
import Button from '../../components/ui/Button';
import { Modal } from '../../components/ui/Dialog';
import Notice from '../../components/ui/Notice';
import TextField from '../../components/ui/TextField';
import { useAuth } from '../auth/AuthContext';
import { ROLE_LABEL } from '../auth/permissions';
import { casesApi } from './api';
import { CATEGORIES, FILE_ACCEPT, fileSize, MAX_FILE_BYTES, MAX_FILES, type Category } from './types';

const SELECT = 'min-h-[48px] w-full rounded-xl border-2 border-line-strong bg-white px-3.5 text-[15px] focus:border-brand focus:outline-none';

export interface Prefill {
  /** Reference of the case this follows up. */
  follow: string;
  about: string;
  category: Category;
}

/** Start a case without leaving the page you are on. */
export default function NewCaseModal({ prefill, onClose }: { prefill?: Prefill; onClose: () => void }) {
  const { user } = useAuth();
  const { store, stores } = useStore();
  const navigate = useNavigate();
  const follow = prefill?.follow;
  const [title, setTitle] = useState(follow ? `Follow-up: ${prefill!.about}` : '');
  const [category, setCategory] = useState<Category>(prefill?.category ?? CATEGORIES[0]);
  const [storeId, setStoreId] = useState(store.id);
  const [description, setDescription] = useState(follow ? `This is a follow-up to ${follow}.\n\n` : '');
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [errs, setErrs] = useState<{ title?: string; description?: string }>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function pick(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    let problem: string | null = null;
    for (const f of Array.from(list)) {
      if (f.size > MAX_FILE_BYTES) problem = `${f.name} is over ${MAX_FILE_BYTES / 1024 / 1024} MB`;
      else if (!FILE_ACCEPT.split(',').includes(f.type)) problem = `${f.name} is not an image or PDF`;
      else if (next.length >= MAX_FILES) problem = `You can attach up to ${MAX_FILES} files`;
      else next.push(f);
    }
    setFileError(problem);
    setFiles(next);
    if (input.current) input.current.value = '';
  }

  async function submit() {
    const e: typeof errs = {};
    if (!title.trim()) e.title = 'Add a short subject';
    if (description.trim().length < 10) e.description = 'Tell us a little more so we can help, at least 10 characters';
    setErrs(e);
    setFail(false);
    if (e.title || e.description || !user) return;
    setBusy(true);
    try {
      const c = await casesApi.create({ title, category, storeId, description, files }, { name: `${user.firstName} ${user.surname}`, role: 'franchise', title: ROLE_LABEL[user.role] });
      navigate(`/cases/${c.id}`, { state: { created: c.ref } });
    } catch {
      setFail(true);
      setBusy(false);
    }
  }

  return (
    <Modal
      title={follow ? 'Follow-up case' : 'New case'}
      onClose={onClose}
      footer={
        <>
          <span className="flex-1" />
          <Button variant="secondary" className="!w-auto" onClick={onClose}>
            Cancel
          </Button>
          <Button className="!w-auto" onClick={submit} disabled={busy}>
            {busy ? 'Sending…' : 'Send case'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <p className="m-0 text-sm text-ink-muted">Tell us what is happening. We usually reply within one business day.</p>
          <TextField label="Subject" value={title} onChange={(v) => (setTitle(v), setErrs((x) => ({ ...x, title: undefined })))} error={errs.title} placeholder="e.g. Printer not connecting" autoComplete="off" autoFocus />
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Category
              <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value as Category)} className={SELECT}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Store
              <select aria-label="Store" value={storeId} onChange={(e) => setStoreId(e.target.value)} disabled={stores.length < 2} className={`${SELECT} disabled:bg-page`}>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Description
            <textarea
              value={description}
              onChange={(e) => (setDescription(e.target.value), setErrs((x) => ({ ...x, description: undefined })))}
              rows={7}
              placeholder="What is happening, when did it start, and what have you already tried?"
              aria-invalid={!!errs.description}
              className={`w-full resize-y rounded-xl border-2 bg-white px-3.5 py-3 text-[15px] font-normal focus:outline-none ${errs.description ? 'border-bad' : 'border-line-strong focus:border-brand'}`}
            />
            {errs.description && <span className="text-[13px] font-medium text-bad">{errs.description}</span>}
          </label>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <input ref={input} type="file" accept={FILE_ACCEPT} multiple hidden onChange={(e) => pick(e.target.files)} aria-label="Attachment" data-testid="file" />
              <button type="button" onClick={() => input.current?.click()} disabled={files.length >= MAX_FILES} className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#D9D1C5] bg-white px-3.5 text-[13px] font-bold hover:bg-page disabled:opacity-50">
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 11l-8.5 8.5a5 5 0 01-7-7L13 4a3.5 3.5 0 015 5l-8.5 8.5a2 2 0 01-3-3L14 7.5" />
                </svg>
                Add attachment
              </button>
              <span className="text-xs text-ink-muted">Images or PDF, up to {MAX_FILES} files and 5 MB each.</span>
            </div>
            {files.length > 0 && (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {files.map((f, i) => (
                  <li key={f.name + i} className="inline-flex items-center gap-2 rounded-full bg-page px-3 py-1 text-[13px]">
                    {f.name} <span className="text-ink-muted">{fileSize(f.size)}</span>
                    <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="px-1 font-bold text-ink-muted hover:text-ink">
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {fileError && <span className="text-[13px] font-medium text-bad">{fileError}</span>}
          </div>

          <p className="m-0 text-[13px] text-ink-muted">Please do not share passwords or card numbers. We will never ask for them.</p>
          {fail && <Notice>We could not send your case. Please try again.</Notice>}
      </div>
    </Modal>
  );
}
