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
          <div className="flex flex-col items-start gap-5 pb-2 pr-6 sm:min-w-0 sm:flex-1 sm:pb-10 sm:pr-0">
            <p className={`${EYEBROW} text-site-mute!`}>Hungry?</p>
            <h2 className="m-0 text-[26px] font-medium leading-[1.12] tracking-tight sm:text-[32px] xl:text-[38px]">Order food on WhatsApp</h2>
            <p className="m-0 text-[15px] leading-relaxed text-site-mute sm:text-[16px]">No app needed. Just open WhatsApp and say Hi.</p>
            <ButtonLink href={WHATSAPP_URL} variant="orange" className="mt-1 whitespace-nowrap">
              <WhatsAppIcon size={18} />
              Order on WhatsApp
            </ButtonLink>
          </div>
          <div className="flex flex-col items-center justify-end gap-2 self-stretch pr-6 sm:w-[42%] sm:flex-none sm:pr-6 lg:pr-8">
            <div className="hidden w-[150px] flex-col items-center gap-2 text-center lg:flex">
              <style>{`@keyframes ee-scan{0%,100%{top:8%}50%{top:88%}}@media (prefers-reduced-motion:reduce){.ee-scan{animation:none!important;top:50%!important}}`}</style>
              {/* Viewfinder corners and a scan line, as if the phone below is aiming at the code. */}
              <div className="relative p-2.5">
                <WhatsAppQr size={104} />
                {['left-0 top-0 border-l-[3px] border-t-[3px] rounded-tl-lg', 'right-0 top-0 border-r-[3px] border-t-[3px] rounded-tr-lg', 'bottom-0 left-0 border-b-[3px] border-l-[3px] rounded-bl-lg', 'bottom-0 right-0 border-b-[3px] border-r-[3px] rounded-br-lg'].map((c) => (
                  <span key={c} aria-hidden="true" className={`absolute h-5 w-5 border-site-orange ${c}`} />
                ))}
                <span aria-hidden="true" className="ee-scan absolute left-2.5 right-2.5 h-[2px] rounded-full bg-site-orange shadow-[0_0_8px_2px_rgba(242,140,40,0.7)]" style={{ animation: 'ee-scan 2.6s ease-in-out infinite' }} />
              </div>
              <p className="m-0 text-[13px] leading-snug text-site-mute">On a computer? Point your phone camera here to start.</p>
            </div>
            <img src={HAND_URL} alt="A hand holding a phone that shows the EasyEats ordering chat on WhatsApp" loading="lazy" className="-mb-px h-[190px] w-auto max-w-none object-contain object-bottom lg:h-[200px]" />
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
