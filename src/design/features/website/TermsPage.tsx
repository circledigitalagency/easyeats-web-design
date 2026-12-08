import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ButtonLink, EYEBROW, PAGE_X, usePageMeta } from './parts';
import { POLICIES, type TermsBlock } from './termsContent';

/** The PDF for download. It sits in public/, so replacing that file updates the link. */
export const TERMS_PDF = '/EasyEats-Terms-Conditions-and-Policies.pdf';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const BODY = 'text-[16px] leading-[1.75] text-(--s-text) opacity-80';

function Block({ b, pid }: { b: TermsBlock; pid: string }) {
  switch (b.t) {
    case 'h3': {
      const id = `${pid}-${slug(b.text)}`;
      // "Part A - ..." is a divider between halves of the document, "12. Title" is a numbered clause.
      if (/^Part [A-Z]\b/.test(b.text))
        return (
          <h3 id={id} className="m-0 mt-6 scroll-mt-24 rounded-[3px] border border-(--s-line) px-4 py-3 text-[13px] font-normal uppercase tracking-wide text-(--s-muted)">
            {b.text}
          </h3>
        );
      const m = b.text.match(/^(\d+(?:\.\d+)*\.?)\s+(.*)$/);
      return (
        <h3 id={id} className="m-0 mt-8 flex scroll-mt-24 items-baseline gap-3 text-[20px] font-normal leading-snug text-(--s-text)">
          {m ? (
            <>
              <span className="min-w-[2ch] flex-none text-(--s-muted) tabular-nums">{m[1]}</span>
              <span>{m[2]}</span>
            </>
          ) : (
            b.text
          )}
        </h3>
      );
    }
    case 'h4':
      return <h4 className="m-0 mt-3 text-[13px] font-medium uppercase tracking-wide text-(--s-muted)">{b.text}</h4>;
    case 'ul':
      return (
        <ul className={`m-0 flex list-disc flex-col gap-2 pl-6 ${BODY}`}>
          {b.items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ul>
      );
    case 'ol':
      return (
        <ol className={`m-0 flex list-decimal flex-col gap-2 pl-6 ${BODY}`}>
          {b.items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ol>
      );
    default:
      return <p className={`m-0 ${BODY}`}>{b.text}</p>;
  }
}

/**
 * Terms and Conditions with the four policies that go with them, on one page: contents list at the top,
 * each policy in turn, and the original PDF to download. The text is in termsContent.ts.
 * Opening /terms#privacy (or #terms, #refunds, #delivery, #law) scrolls to that policy.
 */
export default function TermsPage() {
  usePageMeta('Terms & Policies', 'The EasyEats Terms and Conditions, Privacy Policy, Refund, Return and Cancellation Policy, Delivery Policy, and Governing Law and Jurisdiction Policy.');
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <section className="py-16 sm:py-20" aria-labelledby="terms-title">
      <div className={`${PAGE_X} flex flex-col gap-12`}>
        <header className="flex max-w-[760px] flex-col gap-5">
          <p className={EYEBROW}>Legal</p>
          <h1 id="terms-title" className="m-0 text-[clamp(30px,3.8vw,54px)] font-normal leading-[1.08] tracking-[-0.02em]">
            Terms, Conditions and Policies
          </h1>
          <p className={`m-0 ${BODY}`}>This page has our Terms and Conditions and the four policies that go with them. This is the current draft and the wording may still change.</p>
          <div>
            <ButtonLink href={TERMS_PDF} variant="outline">
              Download as PDF
            </ButtonLink>
          </div>
        </header>

        <div className="grid gap-10 lg:grid-cols-[260px_minmax(0,760px)] lg:gap-20">
          <nav aria-label="Contents" className="h-fit rounded-[3px] border border-(--s-line) p-5 lg:sticky lg:top-24">
            <h2 className="m-0 text-[13px] font-normal uppercase tracking-wide text-(--s-muted)">Contents</h2>
            <ol className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
              {POLICIES.map((p, i) => (
                <li key={p.id} className="flex gap-3 text-[15px] leading-snug">
                  <span className="flex-none text-(--s-muted) tabular-nums">{i + 1}</span>
                  <a href={`#${p.id}`} className="text-(--s-text) hover:underline hover:underline-offset-4">
                    {p.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="flex flex-col gap-16">
            {POLICIES.map((p, i) => (
              <article key={p.id} id={p.id} aria-labelledby={`${p.id}-title`} className="flex scroll-mt-24 flex-col gap-4">
                <p className={EYEBROW}>
                  Policy {i + 1} of {POLICIES.length}
                </p>
                <h2 id={`${p.id}-title`} className="m-0 border-b border-(--s-line) pb-6 text-[clamp(26px,2.8vw,38px)] font-normal leading-tight tracking-[-0.01em]">
                  {p.title}
                </h2>
                {p.blocks.map((b, n) => (
                  <Block key={n} b={b} pid={p.id} />
                ))}
                <p className="m-0 mt-4">
                  <a href="#terms-title" className="text-[14px] text-(--s-muted) underline underline-offset-4">
                    Back to the top
                  </a>
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
