import hero from './assets/hero.webp';
import CtaPanels from './CtaPanels';
import { WHATSAPP_URL } from './config';
import { ButtonLink, EYEBROW, PAGE_X, usePageMeta, WhatsAppIcon } from './parts';

const STEPS = [
  { title: 'Message EasyEats', text: 'Open WhatsApp and say Hi. That is all it takes to get started: no download, no account, no sign-up.' },
  { title: 'Share your location', text: 'Drop your pin and we will show you every restaurant available near you right now, from kotas to sushi.' },
  { title: 'Order and pay', text: 'Browse menus, customise your order and pay, all inside WhatsApp. Your food is on its way.' },
];

export default function HomePage() {
  usePageMeta('EasyEats: Good food. Near you. One chat.', 'Order from your favourite restaurants, from local kota spots to big names, all on WhatsApp. No app needed. Now live in Johannesburg and surrounding areas.');
  return (
    <>
      <section aria-labelledby="hero-title" className="overflow-hidden">
        <div className="mx-auto flex max-w-[1280px] flex-col items-stretch gap-12 pb-12 pl-5 pt-8 sm:pl-10 lg:flex-row lg:items-center lg:gap-6 lg:pb-0 lg:pl-16 lg:pt-0">
          <div className="flex flex-col items-start gap-5 pr-5 sm:pr-10 lg:w-[48%] lg:flex-none lg:pr-0">
            <p className="m-0 inline-flex items-center gap-3 rounded-full bg-[#FFF3E5] px-3.5 py-1.5 text-[13px] sm:text-sm">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#F4721E]" />
              Now live in Johannesburg and surrounding areas.
            </p>
            <h1 id="hero-title" className="m-0 text-[clamp(36px,4.6vw,66px)] font-medium leading-[1.05] tracking-[-0.02em]">
              Good food.
              <br />
              Near You.
              <br />
              <span className="text-[#F4721E]">One chat.</span>
            </h1>
            <p className="m-0 max-w-[520px] text-[16px] leading-relaxed text-[#5F5F5F] sm:text-[17px] lg:text-[19px]">Order from your favourite restaurants, from local kota spots to big names, all on WhatsApp. No app needed.</p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href={WHATSAPP_URL}>
                <WhatsAppIcon size={18} />
                Order on WhatsApp
              </ButtonLink>
              <ButtonLink to="/become-a-member" variant="outline">
                List your restaurant <span aria-hidden="true">→</span>
              </ButtonLink>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <img src={hero} alt="EasyEats on WhatsApp: a phone showing the choice of cravings next to the full chat on a laptop" width="1800" height="1783" fetchPriority="high" className="ml-auto block h-auto w-full max-w-none lg:w-[104%] lg:max-w-[780px]" />
          </div>
        </div>
      </section>

      <section id="how" aria-labelledby="how-title" className="bg-[#F5F5F5] py-12 lg:py-16">
        <div className={PAGE_X}>
          <p className={EYEBROW}>Simple by design</p>
          <h2 id="how-title" className="m-0 mb-8 mt-2 text-[30px] font-bold leading-tight tracking-tight sm:text-[38px] lg:mb-10 lg:text-[46px]">
            How it works.
          </h2>
          <ol className="m-0 grid list-none gap-6 p-0 lg:grid-cols-3 lg:gap-x-16">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-3 bg-white p-6">
                <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F4721E] text-[19px] font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="m-0 text-[19px] font-medium">{s.title}</h3>
                <p className="m-0 text-[16px] leading-relaxed text-[#5F5F5F]">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <CtaPanels />
    </>
  );
}
