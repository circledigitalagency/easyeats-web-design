import Icon from '../../components/Icon';
import { DOC_LABEL } from '../franchise/types';
import { DOCS, STEPS } from './joinInfo';

/** The first screen of the registration: what joining involves and what to have ready. */
/** Two frames: what the steps are, then which documents to have ready. */
export default function JoinOverview({ page }: { page: 0 | 1 }) {
  return (
    <div className="flex flex-col gap-7">
      {page === 0 && (
      <>
      <div className="flex flex-col gap-2">
        <p className="m-0 text-xs font-bold uppercase tracking-[0.18em] text-brand-deep">Become a member</p>
        <h3 className="m-0 font-heading text-[30px] font-normal leading-tight tracking-tight">How to join EasyEats</h3>
        <p className="m-0 text-[15px] leading-relaxed text-ink-soft">Joining EasyEats takes a few guided steps. Review what you will need below, then start your registration when you are ready.</p>
      </div>

      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {STEPS.map(([title, body], i) => (
          <li key={title} className="rounded-2xl border border-line bg-white px-5 py-4 shadow-card">
            <h4 className="m-0 text-base font-bold">
              {i + 1}. {title}
            </h4>
            <p className="m-0 mt-1 text-[14px] leading-relaxed text-ink-soft">{body}</p>
          </li>
        ))}
      </ol>
      </>
      )}

      {page === 1 && (
      <section aria-labelledby="docs-need" className="flex flex-col gap-2">
        <h4 id="docs-need" className="m-0 font-heading text-xl font-normal tracking-tight">
          Documents you will need
        </h4>
        <ul className="m-0 flex list-none flex-col p-0">
          {DOCS.map(([zone, note]) => (
            <li key={zone} className="flex items-center gap-3 border-t border-line-soft py-3 first:border-t-0">
              <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-brand-tint text-brand-deep">
                <Icon name="document" size={18} strokeWidth={1.9} />
              </span>
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <span className="text-[15px] font-bold">{DOC_LABEL[zone]}</span>
                {note && <span className="text-[13px] text-ink-muted">{note}</span>}
              </span>
            </li>
          ))}
        </ul>
        <p className="m-0 text-[13px] leading-relaxed text-ink-muted">Documents must be PDFs, up to 10 MB each. After you submit, EasyEats reviews your application. Your restaurant only starts trading once it is approved.</p>
      </section>
      )}
    </div>
  );
}
