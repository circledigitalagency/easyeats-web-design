import CtaPanels from './CtaPanels';
import { EYEBROW, PAGE_X, usePageMeta } from './parts';

const BELIEFS = [
  { title: 'Meet people where they are', text: 'Most people already live in WhatsApp. Ordering dinner should happen where the conversation already is, not in one more app.' },
  { title: 'Back local', text: 'Every restaurant, from a corner kota spot to a national franchise, deserves a simple way to reach hungry customers nearby.' },
  { title: 'Keep it simple', text: 'No downloads for customers. Clear orders and clear payouts for restaurants. If something needs a manual, we have more work to do.' },
];

const REPORTS = [
  { title: 'Daily sales', text: 'See what came in today and how the week is shaping up.' },
  { title: 'Top dishes', text: 'Know which dishes your customers keep coming back for.' },
  { title: 'Busy hours', text: 'Staff and prep for the times your kitchen is busiest.' },
];

export default function AboutPage() {
  usePageMeta('About EasyEats', 'EasyEats lets you order from your favourite local restaurants on WhatsApp, and gives restaurants a simple way to reach more customers. Now live in Johannesburg and surrounding areas.');
  return (
    <>
      <section aria-labelledby="about-title" className="py-12 lg:py-16">
        <div className={`${PAGE_X} flex flex-col gap-6`}>
          <p className={EYEBROW}>About us</p>
          <h1 id="about-title" className="m-0 max-w-[1000px] text-[clamp(30px,3.8vw,54px)] font-medium leading-[1.08] tracking-[-0.02em]">
            Good food should be <span className="text-[#F4721E]">one message</span> away.
          </h1>
          <p className="m-0 max-w-[620px] text-[16px] leading-relaxed text-[var(--s-muted)] lg:text-[18px]">
            EasyEats lets you order from your favourite local restaurants on WhatsApp. No app to download and no account to make. Say hi, share your location, pick a restaurant and pay, all in one chat.
          </p>
        </div>
      </section>

      <section aria-labelledby="what-title" className="border-t border-[var(--s-line)] py-12 lg:py-14">
        <div className={`${PAGE_X} grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16`}>
          <h2 id="what-title" className="m-0 text-[24px] font-medium tracking-tight sm:text-[28px]">What we do</h2>
          <div className="flex flex-col gap-8">
            <p className="m-0 max-w-[620px] text-[18px] font-medium leading-snug">Bringing restaurants and customers together, digitally.</p>
            <div className="grid gap-10 sm:grid-cols-2">
              <div className="flex flex-col gap-3">
                <h3 className="m-0 text-[18px] font-medium">For people who are hungry</h3>
                <p className="m-0 text-[16px] leading-relaxed text-[var(--s-muted)]">Order from local kota spots to big names. We show you what is open near you, and your order goes straight to the restaurant.</p>
              </div>
              <div className="flex flex-col gap-3">
                <h3 className="m-0 text-[18px] font-medium">For restaurants</h3>
                <p className="m-0 text-[16px] leading-relaxed text-[var(--s-muted)]">We bring you more customers in your area, from a township spot to a franchise. Go digital by accepting orders, managing collections and staying in the conversation with the people you serve.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="portal-title" className="border-t border-[var(--s-line)] py-12 lg:py-14">
        <div className={`${PAGE_X} grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16`}>
          <h2 id="portal-title" className="m-0 text-[24px] font-medium tracking-tight sm:text-[28px]">One portal behind the scenes</h2>
          <div className="flex flex-col gap-8">
            <p className="m-0 max-w-[620px] text-[16px] leading-relaxed text-[var(--s-muted)]">
              EasyEats brings your orders, menus, promotions, payouts and customer activity into one management portal. Live reports show daily sales, top dishes and busy hours, so you can make quick, informed decisions about your business.
            </p>
            <ul className="m-0 grid list-none gap-6 p-0 sm:grid-cols-3">
              {REPORTS.map((r) => (
                <li key={r.title} className="flex flex-col gap-1.5">
                  <h3 className="m-0 text-[18px] font-medium">{r.title}</h3>
                  <p className="m-0 text-[15px] leading-relaxed text-[var(--s-muted)]">{r.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="for-title" className="border-t border-[var(--s-line)] py-12 lg:py-14">
        <div className={`${PAGE_X} grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16`}>
          <h2 id="for-title" className="m-0 text-[24px] font-medium tracking-tight sm:text-[28px]">Who EasyEats is for</h2>
          <p className="m-0 max-w-[620px] text-[16px] leading-relaxed text-[var(--s-muted)]">
            EasyEats is built for restaurant partners, from single outlets to growing franchises, who want to reach their customers where they already are. If you run a food business and want to offer ordering and engagement over WhatsApp while keeping full visibility of your operations, EasyEats is for you.
          </p>
        </div>
      </section>

      <section aria-labelledby="believe-title" className="bg-[var(--s-section)] py-12 lg:py-16">
        <div className={PAGE_X}>
          <p className={EYEBROW}>What we believe</p>
          <h2 id="believe-title" className="m-0 mb-8 mt-2 text-[28px] font-bold leading-tight tracking-tight sm:text-[36px]">Three ideas we build on.</h2>
          <ol className="m-0 grid list-none gap-6 p-0 lg:grid-cols-3 lg:gap-x-16">
            {BELIEFS.map((b, i) => (
              <li key={b.title} className="flex flex-col gap-3 bg-[var(--s-card)] p-6">
                <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F4721E] text-[19px] font-bold text-[var(--s-num)]">
                  {i + 1}
                </span>
                <h3 className="m-0 text-[19px] font-medium">{b.title}</h3>
                <p className="m-0 text-[16px] leading-relaxed text-[var(--s-muted)]">{b.text}</p>
              </li>
            ))}
          </ol>
          <p className="m-0 mt-8 text-[15px] text-[var(--s-muted)]">Now live in Johannesburg and surrounding areas.</p>
        </div>
      </section>

      <CtaPanels />
    </>
  );
}
