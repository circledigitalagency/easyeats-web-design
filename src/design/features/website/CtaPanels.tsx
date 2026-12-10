import { HUNGRY_PHONE_IMG, WHATSAPP_URL } from './config';
import { useRegistration } from '../membership/RegistrationProvider';
import WhatsAppQr from './WhatsAppQr';
import { ButtonLink, EYEBROW, PAGE_X, StoreIcon, WhatsAppIcon } from './parts';

/** The closing pair: one panel for people who are hungry, one for restaurant owners. */
export default function CtaPanels() {
  const register = useRegistration();
  return (
    <section aria-label="Get started" className="py-12 lg:py-16">
      <div className={`${PAGE_X} grid gap-6 xl:grid-cols-[1.6fr_1fr]`}>
        <div className="relative flex flex-col overflow-hidden bg-(--s-panel1) text-white md:min-h-[360px]">
          <div className="flex flex-col items-start gap-4 p-6 pb-0 sm:p-9 sm:pb-0 md:h-full md:w-[48%] md:justify-center md:p-9 md:pr-6">
            <p className={`${EYEBROW} text-site-mute!`}>Hungry?</p>
            <h2 className="m-0 text-[30px] font-medium leading-[1.08] tracking-tight sm:text-[38px] md:text-[34px] xl:text-[40px]">Order food on WhatsApp</h2>
            <p className="m-0 text-[15px] leading-relaxed text-site-mute sm:text-[16px]">No app needed. Just open WhatsApp and say Hi.</p>
            <ButtonLink href={WHATSAPP_URL} variant="orange" className="mt-1 whitespace-nowrap">
              <WhatsAppIcon size={18} />
              Order on WhatsApp
            </ButtonLink>
          </div>

          {/* Only the top of the phone shows: under the text on a phone, at the right of it from tablet width up. The code sits on its edge on a computer. */}
          <div className="relative mt-6 flex h-[300px] justify-center overflow-hidden sm:h-[360px] md:absolute md:inset-y-0 md:right-0 md:mt-0 md:h-auto md:w-[46%] md:overflow-visible md:pt-8">
            <div className="relative w-[240px] self-start sm:w-[290px] md:w-[260px] xl:w-[290px]">
              <img
                src={HUNGRY_PHONE_IMG}
                alt="The EasyEats chat on WhatsApp"
                loading="lazy"
                decoding="async"
                className="block h-auto w-full md:rotate-[5deg] md:drop-shadow-[0_24px_32px_rgba(0,0,0,0.55)]"
                style={{ transformOrigin: '50% 30%' }}
              />
              <div className="absolute -left-[92px] top-[112px] hidden w-[170px] -rotate-[4deg] flex-col items-center gap-2 rounded-[20px] bg-white p-3.5 pb-3 text-[#141414] shadow-[0_20px_40px_rgba(0,0,0,0.5)] lg:flex">
                <div className="relative p-2">
                  <WhatsAppQr size={110} className="p-0! rounded-none!" />
                  {['left-0 top-0 border-l-4 border-t-4 rounded-tl-lg', 'right-0 top-0 border-r-4 border-t-4 rounded-tr-lg', 'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-lg', 'bottom-0 right-0 border-b-4 border-r-4 rounded-br-lg'].map((c) => (
                    <span key={c} aria-hidden="true" className={`absolute h-5 w-5 border-site-orange ${c}`} />
                  ))}
                </div>
                <p className="m-0 text-[15px] font-semibold leading-none">Scan to say Hi</p>
                <p className="m-0 -mt-0.5 text-center text-[11px] leading-snug text-[#6B665F]">Point your camera here</p>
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
