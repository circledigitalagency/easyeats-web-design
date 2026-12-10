import { WHATSAPP_URL } from './config';
import { useRegistration } from '../membership/RegistrationProvider';
import WhatsAppQr from './WhatsAppQr';
import { ButtonLink, EYEBROW, PAGE_X, StoreIcon, WhatsAppIcon } from './parts';

const HAND_URL = 'https://res.cloudinary.com/dfxorvtuc/image/upload/v1796302369/Hand_and_iPhone_16_Pro_m6b9zy.png';

/** The closing pair: one panel for people who are hungry, one for restaurant owners. */
export default function CtaPanels() {
  const register = useRegistration();
  return (
    <section aria-label="Get started" className="py-12 lg:py-16">
      <div className={`${PAGE_X} grid gap-6 lg:grid-cols-2`}>
        <div className="relative flex min-h-[340px] flex-col justify-between gap-8 overflow-hidden bg-(--s-panel1) pl-6 pt-8 text-white sm:flex-row sm:pl-9 sm:pt-10">
          <div className="flex flex-col items-start gap-5 pb-2 pr-6 sm:max-w-[60%] sm:pb-10 sm:pr-0">
            <p className={`${EYEBROW} text-site-mute!`}>Hungry?</p>
            <h2 className="m-0 text-[26px] font-medium leading-[1.12] tracking-tight sm:text-[32px] xl:text-[38px]">Order food on WhatsApp</h2>
            <p className="m-0 text-[15px] leading-relaxed text-site-mute sm:text-[16px]">No app needed. Just open WhatsApp and say Hi.</p>
            <ButtonLink href={WHATSAPP_URL} variant="orange" className="mt-1 whitespace-nowrap">
              <WhatsAppIcon size={18} />
              Order on WhatsApp
            </ButtonLink>
          </div>
          <div className="absolute right-6 top-6 hidden w-[128px] flex-col items-center gap-2 text-center lg:flex">
            <WhatsAppQr size={112} />
            <p className="m-0 text-[13px] leading-snug text-site-mute">On a computer? Scan this with your phone to start.</p>
          </div>
          <img src={HAND_URL} alt="A hand holding a phone that shows the EasyEats ordering chat on WhatsApp" loading="lazy" className="-mr-6 ml-auto h-[230px] w-auto max-w-none self-end object-contain object-bottom sm:mx-0 sm:h-[280px]" />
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
