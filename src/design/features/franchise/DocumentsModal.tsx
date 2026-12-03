import { useEffect, useState } from 'react';
import Button from '../../components/ui/Button';
import { Modal } from '../../components/ui/Dialog';
import Notice from '../../components/ui/Notice';
import { franchiseApi } from './api';
import { formatStamp } from './format';
import { DOC_LABEL, type DocZone, type Franchise, type FranchiseDocument } from './types';
import { fileSize } from './validate';

const ORDER: DocZone[] = ['food', 'licence', 'halal', 'tax', 'cipc', 'banking', 'id'];

/** Extra line under a document type, taken from what was typed in the wizard. */
function detail(f: Franchise, zone: DocZone): string | null {
  const d = f.details;
  if (zone === 'licence' && d.licenceNo) return `Licence no. ${d.licenceNo}`;
  if (zone === 'halal' && d.certifier) return `${d.certifier}${d.halalExpiry ? ` · expires ${new Date(`${d.halalExpiry}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}` : ''}`;
  return null;
}

/** Read-only view of what was uploaded with the application, for any status. */
export default function DocumentsModal({ franchise, onClose }: { franchise: Franchise; onClose: () => void }) {
  const [docs, setDocs] = useState<FranchiseDocument[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    franchiseApi.listDocuments(franchise.id).then(
      (x) => live && setDocs(x),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [franchise.id]);

  const zones = ORDER.filter((z) => docs?.some((d) => d.zone === z));

  return (
    <Modal title="Documents" onClose={onClose} footer={<Button onClick={onClose}>Close</Button>}>
      <p className="m-0 mb-4 text-[13px] text-ink-muted">
        {franchise.name} · Ref {franchise.reference}. Uploaded with the application. To change a document, the application has to be replaced.
      </p>
      {failed && <Notice>We could not load the documents. Please try again.</Notice>}
      {!docs && !failed && <p className="py-8 text-center text-sm text-ink-muted">Loading documents…</p>}
      {docs && zones.length === 0 && <p className="m-0 rounded-xl bg-page px-4 py-8 text-center text-sm text-ink-soft">No documents were uploaded with this application.</p>}
      <div className="flex flex-col gap-5">
        {zones.map((z) => (
          <section key={z} aria-label={DOC_LABEL[z]}>
            <h3 className="m-0 text-xs font-bold uppercase tracking-wider text-ink-muted">{DOC_LABEL[z]}</h3>
            {detail(franchise, z) && <p className="m-0 mt-0.5 text-[13px] text-ink-soft">{detail(franchise, z)}</p>}
            <ul className="m-0 mt-2 flex list-none flex-col divide-y divide-line-soft rounded-xl border border-line p-0">
              {docs!.filter((d) => d.zone === z).map((d) => (
                <li key={d.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span aria-hidden="true" className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-bad-tint text-[11px] font-extrabold text-st-declined-fg">
                    PDF
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span title={d.name} className="truncate text-sm font-semibold">{d.name}</span>
                    <span className="text-xs text-ink-muted">
                      {fileSize(d.size)} · uploaded {formatStamp(d.uploadedAt)}
                    </span>
                  </span>
                  {d.url ? (
                    <span className="flex gap-1.5">
                      <a href={d.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#D9D1C5] bg-white px-3.5 text-[13px] font-bold hover:bg-page">
                        View<span className="sr-only"> {d.name}</span>
                      </a>
                      <a href={d.url} download={d.name} className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#D9D1C5] bg-white px-3.5 text-[13px] font-bold hover:bg-page">
                        Download<span className="sr-only"> {d.name}</span>
                      </a>
                    </span>
                  ) : (
                    <span className="text-xs text-ink-muted">Not available</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}
