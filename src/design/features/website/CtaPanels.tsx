import { HUNGRY_PHONE_IMG, WHATSAPP_URL } from './config';
import { useRegistration } from '../membership/RegistrationProvider';
import WhatsAppQr from './WhatsAppQr';
import { ButtonLink, EYEBROW, PAGE_X, StoreIcon, WhatsAppIcon } from './parts';

/** The closing pair: one panel for people who are hungry, one for restaurant owners. */
export default function CtaPanels() {
  const register = useRegistration();
  return (
    <section aria-label="Get started" className="py-12 lg:py-16">
      <div className={`${PAGE_X} grid gap-6`}>
        <div className="relative flex flex-col overflow-hidden bg-(--s-panel1) text-white lg:min-h-[560px] lg:flex-row lg:items-center">
          <div className="flex flex-col items-start gap-5 p-6 pb-2 sm:p-9 sm:pb-2 lg:max-w-[46%] lg:py-12 lg:pl-16 lg:pr-0">
            <p className={`${EYEBROW} text-site-mute!`}>Hungry?</p>
            <h2 className="m-0 text-[30px] font-medium leading-[1.08] tracking-tight sm:text-[38px] lg:text-[52px] xl:text-[60px]">Order food on WhatsApp</h2>
            <p className="m-0 text-[15px] leading-relaxed text-site-mute sm:text-[17px] lg:text-[19px]">No app needed. Just open WhatsApp and say Hi.</p>
            <ButtonLink href={WHATSAPP_URL} variant="orange" className="mt-1 whitespace-nowrap">
              <WhatsAppIcon size={18} />
              Order on WhatsApp
            </ButtonLink>
          </div>

          {/* On a phone or tablet the picture sits under the text and runs off the bottom edge. */}
          <div className="mt-6 flex h-[300px] justify-center overflow-hidden sm:h-[360px] lg:hidden">
            <img src={HUNGRY_PHONE_IMG} alt="The EasyEats chat on WhatsApp" loading="lazy" decoding="async" className="h-auto w-[240px] self-start sm:w-[290px]" />
          </div>

          {/* On a computer the phone is tilted at the right, with the code stuck to its left edge. */}
          <div className="absolute right-[5%] top-12 hidden w-[330px] xl:w-[380px] lg:block">
            <img
              src={HUNGRY_PHONE_IMG}
              alt="The EasyEats chat on WhatsApp"
              loading="lazy"
              decoding="async"
              className="block h-auto w-full rotate-[5deg] drop-shadow-[0_30px_40px_rgba(0,0,0,0.55)]"
              style={{ transformOrigin: '50% 30%' }}
            />
            <div className="absolute -left-[150px] top-[250px] flex w-[200px] -rotate-[4deg] flex-col items-center gap-2.5 rounded-[22px] bg-white p-4 pb-3.5 text-[#141414] shadow-[0_24px_48px_rgba(0,0,0,0.5)] xl:-left-[164px] xl:top-[270px] xl:w-[208px]">
              <div className="relative p-2">
                <WhatsAppQr size={150} className="p-0! rounded-none!" />
                {['left-0 top-0 border-l-4 border-t-4 rounded-tl-lg', 'right-0 top-0 border-r-4 border-t-4 rounded-tr-lg', 'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-lg', 'bottom-0 right-0 border-b-4 border-r-4 rounded-br-lg'].map((c) => (
                  <span key={c} aria-hidden="true" className={`absolute h-[22px] w-[22px] border-site-orange ${c}`} />
                ))}
              </div>
              <p className="m-0 text-[18px] font-semibold leading-none">Scan to say Hi</p>
              <p className="m-0 -mt-1 text-center text-[12.5px] leading-snug text-[#6B665F]">Point your phone camera here</p>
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
