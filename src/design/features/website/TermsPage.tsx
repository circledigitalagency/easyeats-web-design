import { PAGE_X, usePageMeta } from './parts';

/**
 * Terms and Conditions. Intentionally empty: the text has not been supplied yet.
 * Put it inside the <article> below. The page already has the site header, footer and styling.
 */
export default function TermsPage() {
  usePageMeta('Terms & Conditions', 'The EasyEats Terms and Conditions of service.');
  return (
    <section className="py-16 sm:py-20" aria-labelledby="terms-title">
      <div className={`${PAGE_X} flex flex-col gap-8`}>
        <h1 id="terms-title" className="m-0 text-[clamp(30px,3.8vw,54px)] font-medium leading-[1.08] tracking-[-0.02em]">
          Terms &amp; Conditions
        </h1>
        <article className="min-h-[50vh]">{/* Terms text goes here. */}</article>
      </div>
    </section>
  );
}
