import { useState } from 'react';
import PageHeader from '../../components/PageHeader';
import Toast, { useToast } from '../../components/Toast';
import { Accordion, type SectionIcon } from './parts';
import { AlertsSection, EmailSection, PasswordSection, PhoneSection, ProfileSection, SecurityInfoSection, StoreSection } from './sections';

type Id = 'profile' | 'security' | 'email' | 'phone' | 'password' | 'store' | 'alerts';

/** The same five sections as the old portal, in our look. Store contact and alerts are added at the end. */
export default function SettingsPage() {
  const [open, setOpen] = useState<Id | null>('profile');
  const toast = useToast();
  const t = toast.show;

  const sections: { id: Id; icon: SectionIcon; title: string; sub?: string; body: React.ReactNode }[] = [
    { id: 'profile', icon: 'profile', title: 'Profile information', sub: 'Your personal details and linked franchise.', body: <ProfileSection toast={t} /> },
    { id: 'security', icon: 'security', title: 'Security information', sub: 'Last login, password change and where you are signed in.', body: <SecurityInfoSection toast={t} /> },
    { id: 'email', icon: 'email', title: 'Change email address', sub: 'Update the email address you use to log in.', body: <EmailSection toast={t} /> },
    { id: 'phone', icon: 'phone', title: 'Change cellphone number', sub: 'Changes require verification with a code sent to the new number.', body: <PhoneSection toast={t} /> },
    { id: 'password', icon: 'password', title: 'Change password', sub: "You'll need to confirm by email before the change takes effect.", body: <PasswordSection toast={t} /> },
    { id: 'store', icon: 'store', title: 'Store contact', sub: 'Store phone and the language of the reminder call.', body: <StoreSection toast={t} /> },
    { id: 'alerts', icon: 'bell', title: 'Alerts on this device', sub: 'New order alerts and reminders in this browser.', body: <AlertsSection /> },
  ];

  return (
    <>
      <PageHeader title="Settings" description="Your account, how we reach your store, and how you hear about new orders." />
      <div className="max-w-[860px] px-4 py-6 sm:px-8">
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          {sections.map((s) => (
            <Accordion key={s.id} icon={s.icon} title={s.title} sub={s.sub} open={open === s.id} onToggle={() => setOpen(open === s.id ? null : s.id)}>
              {s.body}
            </Accordion>
          ))}
        </div>
      </div>
      <Toast message={toast.message} side="left" />
    </>
  );
}
