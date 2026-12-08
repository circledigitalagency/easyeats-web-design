import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ButtonLink, EYEBROW, PAGE_X, usePageMeta } from './parts';
import { POLICIES, type TermsBlock } from './termsContent';

/** The PDF for download. It sits in public/, so replacing that file updates the link. */
export const TERMS_PDF = '/EasyEats-Terms-Conditions-and-Policies.pdf';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function Block({ b, pid }: { b: TermsBlock; pid: string }) {
  switch (b.t) {
    case 'h3':
      return (
        <h3 id={`${pid}-${slug(b.text)}`} className="m-0 mt-6 scroll-mt-24 text-[20px] font-medium leading-snug text-(--s-text)">
          {b.text}
        </h3>
      );
    case 'h4':
      return <h4 className="m-0 mt-2 text-[17px] font-medium text-(--s-text)">{b.text}</h4>;
    case 'ul':
      return (
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-6 text-[16px] leading-relaxed text-(--s-muted)">
          {b.items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ul>
      );
    case 'ol':
      return (
        <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-6 text-[16px] leading-relaxed text-(--s-muted)">
          {b.items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ol>
      );
    default:
      return <p className="m-0 text-[16px] leading-relaxed text-(--s-muted)">{b.text}</p>;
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
      <div className={`${PAGE_X} flex flex-col gap-10`}>
        <header className="flex max-w-[760px] flex-col gap-5">
          <p className={EYEBROW}>Legal</p>
          <h1 id="terms-title" className="m-0 text-[clamp(30px,3.8vw,54px)] font-medium leading-[1.08] tracking-[-0.02em]">
            Terms, Conditions and Policies
          </h1>
          <p className="m-0 text-[16px] leading-relaxed text-(--s-muted)">
            This page has our Terms and Conditions and the four policies that go with them. This is the current draft and the wording may still change.
          </p>
          <div>
            <ButtonLink href={TERMS_PDF} variant="outline">
              Download as PDF
            </ButtonLink>
          </div>
        </header>

        <nav aria-label="Contents" className="max-w-[760px] rounded-[3px] border border-(--s-line) p-6">
          <h2 className="m-0 text-[20px] font-medium">Contents</h2>
          <ol className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
            {POLICIES.map((p, i) => (
              <li key={p.id}>
                <a href={`#${p.id}`} className="text-[16px] text-(--s-text) underline underline-offset-4 hover:opacity-70">
                  {i + 1}. {p.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {POLICIES.map((p, i) => (
          <article key={p.id} id={p.id} aria-labelledby={`${p.id}-title`} className="flex max-w-[760px] scroll-mt-24 flex-col gap-4 border-t border-(--s-line) pt-10">
            <h2 id={`${p.id}-title`} className="m-0 text-[clamp(24px,2.6vw,34px)] font-medium leading-tight tracking-[-0.01em]">
              {i + 1}. {p.title}
            </h2>
            {p.blocks.map((b, n) => (
              <Block key={n} b={b} pid={p.id} />
            ))}
            <p className="m-0 mt-2">
              <a href="#terms-title" className="text-[14px] text-(--s-muted) underline underline-offset-4">
                Back to the top
              </a>
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
