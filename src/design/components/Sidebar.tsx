import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import Icon from './Icon';
import { useStore } from './StoreContext';
import { useAuth } from '../features/auth/AuthContext';
import { ROLE_LABEL } from '../features/auth/permissions';
import { visibleGroups } from '../features/navigation/navConfig';
import { useNavBadges } from '../features/navigation/useNavBadges';
import { dash } from '../integration/routes';
import { TOUR_EVENT } from './WelcomeTour';

export default function Sidebar() {
  const { stores, store, setStoreId, canSwitch } = useStore();
  const { user, can, signOut } = useAuth();
  const badges = useNavBadges(store.id);
  const [open, setOpen] = useState(false);
  const groups = visibleGroups(can);
  const roleLabel = user ? ROLE_LABEL[user.role] : '';
  const fullName = user ? `${user.firstName} ${user.surname.charAt(0)}.` : '';
  const initials = user ? `${user.firstName.charAt(0)}${user.surname.charAt(0)}` : '';

  return (
    <div className="flex min-h-full flex-col bg-side text-side-text md:h-full md:min-h-0">
      <div className="flex flex-col gap-1.5 px-5 pb-5 pt-7">
        <span className="font-display text-[26px] font-extrabold tracking-tight text-white">
          Easy<span className="text-brand">Eats</span>
        </span>
        <span className="text-[11px] uppercase tracking-[0.16em] text-side-label">Vendor Portal</span>
      </div>

      <div className="border-b border-side-border px-4 pb-5">
        <button
          data-tour="store"
          type="button"
          onClick={() => canSwitch && setOpen((o) => !o)}
          aria-expanded={canSwitch ? open : undefined}
          aria-label={canSwitch ? 'Switch store' : 'Your store'}
          disabled={!canSwitch}
          className="flex w-full items-center gap-3 rounded-2xl border border-[#2E2822] bg-side-raised p-3 text-left text-white"
        >
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand font-sans text-[15px] font-bold text-brand-ink">
            {store.initials}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] font-semibold">{user?.organisation ?? "EasyEats"}</span>
            <span className="text-xs text-[#B3AA9E]">{store.name} · {roleLabel}</span>
          </span>
          {canSwitch && <Icon name="chevronDown" size={16} strokeWidth={2.2} className="text-[#B3AA9E]" />}
        </button>

        {canSwitch && open && (
          <div className="mt-2 flex flex-col gap-0.5 rounded-2xl border border-[#2E2822] bg-side-raised p-1.5">
            {stores.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setStoreId(s.id);
                  setOpen(false);
                }}
                className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-2.5 text-left text-sm font-medium text-white hover:bg-[#2A241D]"
              >
                <span className="flex h-7 w-7 flex-none items-center justify-center rounded-[9px] bg-[#2E2822] font-sans text-[11px] font-bold text-brand">
                  {s.initials}
                </span>
                <span className="flex-1">{s.name}</span>
                {s.id === store.id && <Icon name="check" size={16} strokeWidth={2.6} className="text-brand" />}
              </button>
            ))}
            {can('franchise.manage') && (
            <NavLink
              to={dash("/franchise/new")}
              className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-2.5 text-sm font-semibold text-[#F5A24B] hover:bg-[#2A241D]"
            >
              <span className="flex h-7 w-7 flex-none items-center justify-center rounded-[9px] border border-dashed border-[#5A4A3A]">
                <Icon name="plus" size={14} strokeWidth={2.6} />
              </span>
              Add franchise location
            </NavLink>
            )}
          </div>
        )}
      </div>

      <nav aria-label="Portal" className="flex flex-1 flex-col gap-5 px-3 py-4 md:min-h-0 md:overflow-y-auto">
        {groups.map((g) => (
          <div key={g.label} className="flex flex-col gap-1">
            <span className="px-3 pb-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-side-label">
              {g.label}
            </span>
            {g.items.map((it) => (
              <NavLink
                key={it.to}
                data-tour={`nav-${it.to}`}
                to={dash(it.to)}
                end={it.to === '/'}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors ${
                    isActive ? 'bg-side-active text-brand' : 'text-side-text hover:bg-side-hover hover:text-white'
                  }`
                }
              >
                <Icon name={it.icon} />
                <span className="flex-1">{it.label}</span>
                {it.badge && !!badges[it.badge.key] && (
                  <span
                    className={`inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-[7px] text-xs font-bold text-brand-ink ${
                      it.badge.tone === 'brand' ? 'bg-brand' : 'bg-good-bright'
                    }`}
                  >
                    {badges[it.badge.key]}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(TOUR_EVENT))}
        className="mx-5 mb-2 min-h-[44px] rounded-xl px-3 text-left text-sm font-semibold text-side-text hover:bg-side-hover"
      >
        Take a tour
      </button>
      <div className="flex items-center gap-3 border-t border-side-border px-5 py-4">
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-side-border text-[13px] font-semibold text-side-text">
          {initials}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold text-white">{fullName}</span>
          <span className="text-xs text-[#B3AA9E]">{roleLabel}</span>
        </span>
        <button
          type="button"
          onClick={() => void signOut()}
          className="min-h-[44px] rounded-xl px-3 text-sm font-semibold text-[#F5A24B] hover:bg-side-hover"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
