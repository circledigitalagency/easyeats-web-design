import { HUNGRY_PHONE_IMG, WHATSAPP_URL } from './config';
import { useRegistration } from '../membership/RegistrationProvider';
import WhatsAppQr from './WhatsAppQr';
import { ButtonLink, EYEBROW, PAGE_X, StoreIcon, WhatsAppIcon } from './parts';

/** The closing pair: one panel for people who are hungry, one for restaurant owners. */
export default function CtaPanels() {
  const register = useRegistration();
  return (
    <section aria-label="Get started" className="py-12 lg:py-16">
      <div className={`${PAGE_X} grid gap-6 lg:grid-cols-[1.2fr_1fr] xl:grid-cols-[1.6fr_1fr]`}>
        <div className="relative flex flex-col overflow-hidden bg-(--s-panel1) text-white xl:min-h-[600px]">
          <div className="flex flex-col items-start gap-5 p-6 pb-0 sm:p-9 sm:pb-0 xl:h-full xl:min-h-[600px] xl:w-[46%] xl:justify-center xl:p-12 xl:pr-0">
            <p className={`${EYEBROW} text-site-mute!`}>Hungry?</p>
            <h2 className="m-0 text-[30px] font-medium leading-[1.08] tracking-tight sm:text-[38px] xl:text-[44px] min-[1500px]:text-[52px]">Order food on WhatsApp</h2>
            <p className="m-0 text-[15px] leading-relaxed text-site-mute sm:text-[17px]">No app needed. Just open WhatsApp and say Hi.</p>
            <ButtonLink href={WHATSAPP_URL} variant="orange" className="mt-1 whitespace-nowrap">
              <WhatsAppIcon size={18} />
              Order on WhatsApp
            </ButtonLink>
          </div>

          {/* The phone sits under the text and runs off the bottom edge. On a computer it tilts to the right, with the code stuck to its left edge. */}
          <div className="relative mt-6 flex h-[300px] justify-center overflow-hidden sm:h-[360px] lg:h-[350px] lg:justify-end lg:pr-12 xl:absolute xl:inset-y-0 xl:overflow-visible xl:right-0 xl:mt-0 xl:h-auto xl:w-[52%] xl:justify-center xl:pr-0 xl:pt-12">
            <div className="relative w-[240px] self-start sm:w-[290px] lg:w-[250px] xl:w-[300px]">
              <img
                src={HUNGRY_PHONE_IMG}
                alt="The EasyEats chat on WhatsApp"
                loading="lazy"
                decoding="async"
                className="block h-auto w-full lg:rotate-[5deg] lg:drop-shadow-[0_24px_32px_rgba(0,0,0,0.55)]"
                style={{ transformOrigin: '50% 30%' }}
              />
              <div className="absolute -left-[96px] top-10 hidden w-[170px] -rotate-[4deg] flex-col items-center gap-2 rounded-[20px] bg-white p-3.5 pb-3 text-[#141414] shadow-[0_20px_40px_rgba(0,0,0,0.5)] lg:flex xl:-left-[100px] xl:top-[300px] xl:w-[200px]">
                <div className="relative p-2">
                  <WhatsAppQr size={118} className="p-0! rounded-none!" />
                  {['left-0 top-0 border-l-4 border-t-4 rounded-tl-lg', 'right-0 top-0 border-r-4 border-t-4 rounded-tr-lg', 'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-lg', 'bottom-0 right-0 border-b-4 border-r-4 rounded-br-lg'].map((c) => (
                    <span key={c} aria-hidden="true" className={`absolute h-5 w-5 border-site-orange ${c}`} />
                  ))}
                </div>
                <p className="m-0 text-[16px] font-semibold leading-none">Scan to say Hi</p>
                <p className="m-0 -mt-0.5 text-center text-[11.5px] leading-snug text-[#6B665F]">Point your phone camera here</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex min-h-[340px] flex-col justify-between gap-8 bg-(--s-panel2) p-6 sm:flex-row sm:p-9">
          <div className="flex flex-col items-start gap-5 sm:max-w-[56%]">
            <p className={EYEBROW}>Restaurant owner?</p>
            <h2 className="m-0 text-[26px] font-medium leading-[1.12] tracking-tight sm:text-[32px] xl:text-[38px]">Become a member</h2>
            <p className="m-0 text-[15px] leading-relaxed text-(--s-muted) sm:text-[16px]">Join EasyEats and reach more customers in your area, from a township spot to a franchise.</p>
            <ButtonLink onClick={register.open} className="mt-1">
              Join now <span aria-hidden="true">→</span>
            </ButtonLink>
          </div>
          <StoreIcon className="h-[140px] w-auto self-end sm:h-[170px]" />
        </div>
      </div>
    </section>
  );
}
