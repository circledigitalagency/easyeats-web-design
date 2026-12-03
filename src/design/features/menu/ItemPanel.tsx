import { useState } from 'react';
import Button from '../../components/ui/Button';
import { Modal, SidePanel } from '../../components/ui/Dialog';
import Switch from '../../components/ui/Switch';
import ItemPicture from './ItemPicture';
import { findPlaceholder, PLACEHOLDERS } from './placeholders';
import type { ItemInput, MenuItem, OptionGroup } from './types';
import { blankItem, draftToItem, imageProblem, itemToDraft, validateItem, type ItemDraft } from './validate';

interface Props {
  /** Absent means "Add item". */
  item?: MenuItem;
  groups: OptionGroup[];
  categories: string[];
  onClose: () => void;
  onSave: (item: ItemInput) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onAddCategory: (name: string) => Promise<boolean>;
  /** Stores the file and returns its URL, or undefined if it failed. */
  onUploadImage: (file: File) => Promise<string | undefined>;
}

const FIELD = 'min-h-[48px] w-full rounded-xl border bg-white px-3.5 text-[15px] outline-hidden focus:border-brand';
const err = 'text-[13px] font-medium text-bad';

export default function ItemPanel({ item, groups, categories, onClose, onSave, onDelete, onAddCategory, onUploadImage }: Props) {
  const [d, setD] = useState<ItemDraft>(() => (item ? itemToDraft(item) : blankItem()));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const [newCat, setNewCat] = useState<string | null>(null); // null = closed
  const [uploading, setUploading] = useState(false);
  const [imgProblem, setImgProblem] = useState<string | null>(null);
  const patch = (p: Partial<ItemDraft>) => setD((x) => ({ ...x, ...p }));
  const e = tried ? validateItem(d) : {};

  const setSize = (i: number, p: Partial<ItemDraft['sizes'][number]>) => patch({ sizes: d.sizes.map((s, j) => (j === i ? { ...s, ...p } : s)) });

  function setMulti(multi: boolean) {
    if (multi === d.multi) return;
    patch(multi ? { multi, sizes: [{ name: 'Small', price: d.sizes[0].price }, { name: 'Large', price: '' }] } : { multi, sizes: [{ name: '', price: d.sizes[0].price }] });
  }

  async function save() {
    setTried(true);
    if (Object.keys(validateItem(d)).length) return;
    setBusy(true);
    const ok = await onSave(draftToItem(d));
    setBusy(false);
    if (ok) onClose();
  }

  async function pickFile(f: File | undefined) {
    if (!f) return;
    const p = imageProblem(f);
    setImgProblem(p);
    if (p) return;
    setUploading(true);
    const url = await onUploadImage(f);
    setUploading(false);
    if (url) patch({ image: { kind: 'upload', url } });
  }

  async function addCategory() {
    const name = (newCat ?? '').trim();
    if (!name) return;
    if (await onAddCategory(name)) (patch({ category: categories.find((c) => c.toLowerCase() === name.toLowerCase()) ?? name }), setNewCat(null));
  }

  const img = d.image;
  const imageLabel = !img ? 'No picture yet' : img.kind === 'upload' ? 'Your own picture' : `Placeholder: ${findPlaceholder(img.id)?.label ?? img.id}`;

  const cats = d.category && !categories.includes(d.category) ? [...categories, d.category] : categories;

  return (
    <>
      <SidePanel
        title={item ? 'Edit menu item' : 'Add menu item'}
        onClose={onClose}
        footer={
          <>
            <span className="flex-1" />
            <Button variant="secondary" className="w-auto!" onClick={onClose}>
              Cancel
            </Button>
            <Button className="w-auto!" onClick={save} disabled={busy}>
              {busy ? 'Saving…' : item ? 'Save changes' : 'Add item'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-6">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            <span>
              Item name <span className="text-brand-deep">*</span>
            </span>
            <input value={d.name} onChange={(x) => patch({ name: x.target.value })} aria-invalid={!!e.name} className={`${FIELD} ${e.name ? 'border-st-declined-accent' : 'border-line-strong'}`} />
            {e.name && <span className={err}>{e.name}</span>}
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Description
            <textarea value={d.description} onChange={(x) => patch({ description: x.target.value })} rows={2} className={`${FIELD} resize-y border-line-strong py-3 font-normal`} />
          </label>

          <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
            <legend className="mb-1 p-0 text-sm font-semibold">
              Picture <span className="font-medium text-ink-muted">(optional)</span>
            </legend>
            <div className="flex items-center gap-4">
              <ItemPicture image={d.image} name={d.name || 'Item'} className="h-16 w-16 text-2xl" />
              <div className="flex flex-col items-start gap-1.5">
                <span className="text-sm text-ink-soft">
                  {uploading ? 'Uploading…' : imageLabel}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-[#D9D1C5] bg-white px-4 text-sm font-bold focus-within:border-brand hover:bg-page">
                    Upload your own
                    <input type="file" accept=".jpg,.jpeg,.png,.webp" disabled={uploading} onChange={(x) => (void pickFile(x.target.files?.[0]), (x.target.value = ''))} className="sr-only" />
                  </label>
                  {d.image && (
                    <button type="button" onClick={() => patch({ image: undefined })} className="min-h-[44px] px-2 text-sm font-bold text-bad hover:underline">
                      Remove
                    </button>
                  )}
                </div>
                <span className="text-[13px] text-ink-muted">JPG, PNG or WebP, up to 5 MB</span>
              </div>
            </div>
            {imgProblem && <span className={err}>{imgProblem}</span>}
            <span className="text-[13px] font-semibold text-ink-soft">Or pick a placeholder</span>
            <div role="radiogroup" aria-label="Placeholder pictures" className="grid grid-cols-5 gap-1.5 sm:grid-cols-6">
              {PLACEHOLDERS.map((p) => {
                const on = d.image?.kind === 'placeholder' && findPlaceholder(d.image.id)?.id === p.id;
                return (
                  <button key={p.id} type="button" role="radio" aria-checked={on} aria-label={p.label} onClick={() => (setImgProblem(null), patch({ image: { kind: 'placeholder', id: p.id } }))} title={p.label} className={`flex items-center justify-center rounded-xl border-2 p-1 ${on ? 'border-brand bg-brand-tint' : 'border-transparent hover:bg-page'}`}>
                    <ItemPicture image={{ kind: 'placeholder', id: p.id }} name={p.label} className="aspect-square w-full text-base" />
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-1 p-0 text-sm font-semibold">
              Category <span className="text-brand-deep">*</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {cats.map((c) => (
                <button key={c} type="button" aria-pressed={d.category === c} onClick={() => patch({ category: c })} className={`min-h-[44px] rounded-full border px-4 text-sm font-semibold ${d.category === c ? 'border-brand bg-brand text-brand-ink' : 'border-line-strong bg-white hover:bg-page'}`}>
                  {c}
                </button>
              ))}
              <button type="button" onClick={() => setNewCat(newCat === null ? '' : null)} className="min-h-[44px] rounded-full border border-dashed border-[#B9B1A6] px-4 text-sm font-semibold text-brand-deep hover:bg-page">
                + New category
              </button>
            </div>
            {newCat !== null && (
              <div className="flex gap-2">
                <input value={newCat} onChange={(x) => setNewCat(x.target.value)} onKeyDown={(k) => k.key === 'Enter' && (k.preventDefault(), void addCategory())} placeholder="Category name" aria-label="New category name" className={`${FIELD} border-line-strong`} />
                <Button className="w-auto! min-h-[48px]!" onClick={addCategory}>
                  Add
                </Button>
              </div>
            )}
            {e.category && <span className={err}>{e.category}</span>}
          </fieldset>

          <div role="radiogroup" aria-label="Sizes" className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Sizes</span>
            <div className="grid grid-cols-2 gap-2.5">
              {([['Single size', false], ['Multiple sizes', true]] as const).map(([label, val]) => (
                <button key={label} type="button" role="radio" aria-checked={d.multi === val} onClick={() => setMulti(val)} className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3.5 text-sm font-semibold ${d.multi === val ? 'border-brand bg-brand-tint' : 'border-line-strong bg-white'}`}>
                  <span className={`flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 ${d.multi === val ? 'border-brand' : 'border-[#8A8178]'}`}>
                    <span className={`h-2 w-2 rounded-full ${d.multi === val ? 'bg-brand' : ''}`} />
                  </span>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">
              Price <span className="text-brand-deep">*</span> <span className="font-medium text-ink-muted">(includes 15% VAT)</span>
            </span>
            {d.sizes.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                {d.multi && <input value={s.name} onChange={(x) => setSize(i, { name: x.target.value })} placeholder="Size, e.g. Large" aria-label="Size name" className={`${FIELD} ${tried && !s.name.trim() ? 'border-st-declined-accent' : 'border-line-strong'}`} />}
                <span className={`flex min-h-[48px] items-center rounded-xl border bg-white pl-3.5 ${d.multi ? 'w-[150px] flex-none' : 'flex-1'} ${e.sizes ? 'border-st-declined-accent' : 'border-line-strong'}`}>
                  <span className="mr-1.5 font-bold text-ink-soft">R</span>
                  <input value={s.price} onChange={(x) => setSize(i, { price: x.target.value })} inputMode="decimal" aria-label="Price" className="min-w-0 flex-1 bg-transparent py-3 pr-3 text-[15px] outline-hidden" />
                </span>
                {d.multi && d.sizes.length > 1 && (
                  <button type="button" aria-label="Remove size" onClick={() => patch({ sizes: d.sizes.filter((_, j) => j !== i) })} className="h-11 w-11 flex-none rounded-xl text-xl text-ink-soft hover:bg-page">
                    ×
                  </button>
                )}
              </div>
            ))}
            {e.sizes && <span className={err}>{e.sizes}</span>}
            {d.multi && (
              <button type="button" onClick={() => patch({ sizes: [...d.sizes, { name: '', price: '' }] })} className="min-h-[44px] self-start text-sm font-bold text-brand-deep hover:underline">
                + Add size
              </button>
            )}
          </div>

          <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
            <legend className="p-0 text-sm font-semibold">Questions for this item</legend>
            <span className="pb-1 text-[13px] text-ink-muted">Tick the option groups that apply, like drinks or sauces.</span>
            {groups.map((g) => {
              const on = d.groupIds.includes(g.id);
              return (
                <button key={g.id} type="button" role="checkbox" aria-checked={on} onClick={() => patch({ groupIds: on ? d.groupIds.filter((x) => x !== g.id) : [...d.groupIds, g.id] })} className="flex min-h-[48px] items-center gap-3 rounded-xl px-1 text-left hover:bg-page">
                  <span className={`flex h-[22px] w-[22px] flex-none items-center justify-center rounded-md border-2 text-white ${on ? 'border-brand bg-brand' : 'border-[#8A8178] bg-white'}`}>
                    {on && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    )}
                  </span>
                  <span className="flex-1 text-[15px] font-medium">{g.name}</span>
                  <span className="text-[13px] text-ink-muted">
                    {g.required ? 'Required' : 'Optional'} · {g.options.length} options
                  </span>
                </button>
              );
            })}
          </fieldset>

          <div className="flex items-center gap-3.5 border-t border-line pt-5">
            <Switch checked={d.available} onChange={(v) => patch({ available: v })} label="Available to order" />
            <span className="flex flex-col">
              <span className="text-[15px] font-semibold">Available to order</span>
              <span className="text-[13px] text-ink-muted">Off means sold out. Nothing is deleted.</span>
            </span>
          </div>

          {item && (
            <button type="button" onClick={() => setAskDelete(true)} className="min-h-[44px] self-start text-sm font-bold text-bad hover:underline">
              Delete this item
            </button>
          )}
        </div>
      </SidePanel>

      {askDelete && item && (
        <Modal
          alert
          title={`Delete ${item.name}?`}
          onClose={() => setAskDelete(false)}
          footer={
            <>
              <Button variant="secondary" className="w-auto!" onClick={() => setAskDelete(false)}>
                Keep item
              </Button>
              <Button variant="danger" onClick={async () => ((await onDelete(item.id)) && onClose())}>
                Delete
              </Button>
            </>
          }
        >
          <p className="m-0 text-sm leading-relaxed text-ink-soft">Active promotions that use this item will stop applying to it. To hide it for a while, switch Available off instead.</p>
        </Modal>
      )}
    </>
  );
}
