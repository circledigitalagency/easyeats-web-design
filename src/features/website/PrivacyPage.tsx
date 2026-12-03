import type { ReactNode } from 'react';
import { LEGAL } from './config';
import { EYEBROW, PAGE_X, usePageMeta } from './parts';

/**
 * A plain-language privacy policy written around South Africa's Protection of Personal Information Act (POPIA).
 * This is a starting draft: Legal must fill in the bracketed details in config.ts and check every statement
 * about what EasyEats collects, shares and keeps against how the product really works before it goes live.
 */
interface Block {
  id: string;
  title: string;
  body: ReactNode;
}

const P = ({ children }: { children: ReactNode }) => <p className="m-0 text-[16px] leading-relaxed text-[var(--s-muted)]">{children}</p>;
const UL = ({ items }: { items: ReactNode[] }) => (
  <ul className="m-0 flex list-disc flex-col gap-2 pl-6 text-[16px] leading-relaxed text-[var(--s-muted)]">
    {items.map((it, i) => (
      <li key={i}>{it}</li>
    ))}
  </ul>
);
const H3 = ({ children }: { children: ReactNode }) => <h3 className="m-0 mt-1 text-[17px] font-medium text-[var(--s-text)]">{children}</h3>;

const BLOCKS: Block[] = [
  {
    id: 'who',
    title: 'Who we are',
    body: (
      <>
        <P>
          EasyEats lets people order from restaurants on WhatsApp, and gives restaurants a portal to run those orders. In this policy, &ldquo;EasyEats&rdquo;, &ldquo;we&rdquo; and &ldquo;us&rdquo; mean {LEGAL.companyName}, registration number {LEGAL.registrationNumber}, of {LEGAL.address}.
        </P>
        <P>We are the &ldquo;responsible party&rdquo; under the Protection of Personal Information Act, 2013 (POPIA). That means we decide why and how your personal information is used, and we are accountable for protecting it.</P>
        <P>
          Our Information Officer is {LEGAL.informationOfficer}. You can reach them at {LEGAL.privacyEmail}.
        </P>
      </>
    ),
  },
  {
    id: 'collect',
    title: 'What we collect',
    body: (
      <>
        <H3>When you order on WhatsApp</H3>
        <UL
          items={[
            'Your WhatsApp phone number and the name on your WhatsApp profile.',
            'The location you share, or the address you type, so we can show you restaurants nearby and deliver your order.',
            'What you order, any notes you add, and the messages you send us.',
            'Whether your payment went through. Card details are entered with our payment provider, not in the chat.',
          ]}
        />
        <H3>When you list or run a restaurant</H3>
        <UL
          items={[
            'Owner and staff details: name, email address and phone number.',
            'Business details: restaurant and company names, addresses, trading hours and registration or certification documents you give us.',
            'Bank details, so we can pay you what you have earned.',
            'Your menu, prices, promotions and how you use the portal.',
          ]}
        />
        <H3>When you visit our website</H3>
        <UL items={['Basic technical information such as your browser, device and the pages you open, collected through cookies and similar tools (see Cookies below).']} />
      </>
    ),
  },
  {
    id: 'use',
    title: 'How we use it',
    body: (
      <>
        <P>We use personal information to:</P>
        <UL
          items={[
            'Show you restaurants near you, take your order and pass it to the restaurant.',
            'Arrange delivery or collection and tell you how your order is going.',
            'Take payment, pay restaurants, and keep the financial records the law requires.',
            'Set up and run restaurant accounts, and confirm who is allowed to use them.',
            'Answer your questions and fix problems.',
            'Keep the service safe, prevent fraud and misuse, and improve how EasyEats works.',
            'Send you offers and news, but only where you have agreed or the law allows it, and you can always say stop.',
          ]}
        />
      </>
    ),
  },
  {
    id: 'grounds',
    title: 'Why we are allowed to',
    body: (
      <>
        <P>POPIA says we may only use personal information when we have a lawful reason. Ours are:</P>
        <UL
          items={[
            'You have agreed (consent), for example when you share your location or opt in to marketing. You can withdraw consent at any time.',
            'We need it to carry out our agreement with you, such as delivering the order you placed.',
            'The law requires it, such as tax and accounting rules.',
            'It serves a legitimate interest of yours, ours or a third party, such as keeping the service secure, as long as it does not unfairly affect your rights.',
          ]}
        />
      </>
    ),
  },
  {
    id: 'share',
    title: 'Who we share it with',
    body: (
      <>
        <P>We share only what is needed, and only with:</P>
        <UL
          items={[
            'The restaurant you order from, who see your name, order and delivery address.',
            'Delivery partners, who see where to collect and deliver.',
            'Payment providers, who process payments for us.',
            'WhatsApp. Our chats run on WhatsApp, which is operated by Meta and has its own privacy practices.',
            'Service providers who host our systems, send messages and help us run EasyEats. They may only use the information for us, under agreements that protect it.',
            'The authorities, a court or our professional advisers, when the law requires or allows it.',
          ]}
        />
        <P>We do not sell your personal information.</P>
      </>
    ),
  },
  {
    id: 'abroad',
    title: 'Sending information outside South Africa',
    body: <P>Some of our service providers, including the ones that host our systems, may store or process information outside South Africa. When that happens we make sure the information stays protected in line with POPIA, for example by using providers in countries with strong privacy laws or with binding agreements.</P>,
  },
  {
    id: 'keep',
    title: 'How long we keep it',
    body: <P>We keep personal information only for as long as we need it for the reasons above, or for as long as the law requires. For example, financial records are kept for the period tax and accounting law requires. When we no longer need information, we delete it or make it anonymous.</P>,
  },
  {
    id: 'safe',
    title: 'How we keep it safe',
    body: <P>We use reasonable technical and organisational measures to protect personal information from loss, misuse and unauthorised access. Access is limited to people who need it to do their work. No system is perfectly secure. If something goes wrong that puts your information at risk, we will tell you and the Information Regulator as POPIA requires.</P>,
  },
  {
    id: 'rights',
    title: 'Your rights',
    body: (
      <>
        <P>Under POPIA you can:</P>
        <UL
          items={[
            'Ask us whether we hold personal information about you, and ask for a copy.',
            'Ask us to correct information that is wrong, or to delete information we should no longer keep.',
            'Object to us using your information, and withdraw consent you gave earlier.',
            'Opt out of marketing messages at any time.',
            'Complain to the Information Regulator if you think we have handled your information unlawfully.',
          ]}
        />
        <P>
          To use any of these rights, write to our Information Officer at {LEGAL.privacyEmail}. We may need to confirm who you are first. The Information Regulator&apos;s details are at{' '}
          <a href="https://inforegulator.org.za" target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--s-text)] underline underline-offset-4">
            inforegulator.org.za
          </a>
          .
        </P>
      </>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies',
    body: (
      <>
        <P>Cookies are small files a website saves on your device. We use them to keep the website working and, where you agree, to understand how it is used so we can improve it.</P>
        <UL
          items={[
            'Necessary cookies keep the site and the restaurant portal working, for example keeping you signed in. These cannot be switched off.',
            'Analytics cookies, if we use them, tell us which pages are visited. We will ask you first.',
          ]}
        />
        <P>You can also block or delete cookies in your browser settings. Some parts of the site may not work without the necessary ones.</P>
      </>
    ),
  },
  {
    id: 'children',
    title: 'Children',
    body: <P>EasyEats is meant for adults. We do not knowingly collect personal information from anyone under 18. If you think a child has given us information, tell us and we will delete it.</P>,
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: <P>We may update this policy from time to time. The date at the top shows when it last changed. If we make a big change, we will let you know in a way you are likely to see.</P>,
  },
  {
    id: 'contact',
    title: 'Contact us',
    body: (
      <P>
        Questions about this policy, or about your information? Contact our Information Officer, {LEGAL.informationOfficer}, at {LEGAL.privacyEmail}.
      </P>
    ),
  },
];

export default function PrivacyPage() {
  usePageMeta('Privacy policy | EasyEats', 'How EasyEats collects, uses, shares and protects your personal information under South Africa’s POPIA, and the rights you have over it.');
  return (
    <div className={`${PAGE_X} py-10 lg:py-14`}>
      <header className="mb-10 flex max-w-[760px] flex-col gap-4">
        <p className={EYEBROW}>Legal</p>
        <h1 className="m-0 text-[clamp(28px,3.4vw,44px)] font-medium leading-[1.1] tracking-[-0.02em]">Privacy policy</h1>
        <p className="m-0 text-[15px] text-[var(--s-muted)]">Last updated: {LEGAL.lastUpdated}</p>
        <p className="m-0 text-[17px] leading-relaxed text-[var(--s-muted)]">Your information is yours. This page explains what we collect when you use EasyEats, why we need it, who sees it and what you can do about it.</p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-16">
        <nav aria-label="On this page" className="lg:sticky lg:top-8 lg:self-start">
          <p className="m-0 mb-3 text-sm uppercase tracking-wide text-[var(--s-muted)]">On this page</p>
          <ol className="m-0 flex list-none flex-col p-0">
            {BLOCKS.map((b) => (
              <li key={b.id}>
                <a href={`#${b.id}`} className="inline-flex min-h-[44px] items-center text-[14px] text-[var(--s-text)] hover:underline">
                  {b.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="flex max-w-[720px] flex-col gap-10">
          {BLOCKS.map((b, i) => (
            <section key={b.id} id={b.id} aria-labelledby={`${b.id}-t`} className="flex scroll-mt-8 flex-col gap-4">
              <h2 id={`${b.id}-t`} className="m-0 text-[22px] font-medium tracking-tight sm:text-[26px]">
                <span aria-hidden="true" className="mr-3 text-[var(--s-muted)]">{String(i + 1).padStart(2, '0')}</span>
                {b.title}
              </h2>
              {b.body}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
