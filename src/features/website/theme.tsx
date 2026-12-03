import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';

export type SiteTheme = 'light' | 'dark';

/**
 * Every colour the public pages use that changes with the theme. Pages read them as bg-[var(--s-card)] and so on,
 * so a page never needs to know which theme is on.
 */
export const TOKENS = {
  light: { page: '#FFFFFF', text: '#1A1A1A', muted: '#5F5F5F', section: '#F5F5F5', card: '#FFFFFF', line: '#E8E8E8', panel1: '#1A1A1A', panel2: '#F5F5F5', foot: '#1A1A1A', pill: '#FFF3E5', btn: '#1A1A1A', btnFg: '#FFFFFF', num: '#FFFFFF' },
  dark: { page: '#0F0F0F', text: '#F2F0EC', muted: '#A8A39A', section: '#171717', card: '#222222', line: '#2A2A2A', panel1: '#1A1A1A', panel2: '#1F1F1F', foot: '#0A0A0A', pill: '#2A1C10', btn: '#F2F0EC', btnFg: '#141414', num: '#141414' },
} as const;

export const cssVars = (t: SiteTheme): CSSProperties =>
  Object.fromEntries([...Object.entries(TOKENS[t]).map(([k, v]) => [`--s-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, v]), ['colorScheme', t]]) as CSSProperties;

const KEY = 'easyeats-site-theme';
const Ctx = createContext<SiteTheme>('light');
export const useSiteTheme = () => useContext(Ctx);

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** A saved choice wins. With none, the visitor's own device setting decides. */
export const resolveTheme = (saved: string | null, systemDark: boolean): SiteTheme => (saved === 'dark' || saved === 'light' ? saved : systemDark ? 'dark' : 'light');

const readSaved = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const systemQuery = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null);

/**
 * The theme for the public site. It follows the visitor's device setting, live, until they use the switch.
 * Using the switch is a choice, so it is remembered on this device and the device setting stops deciding.
 */
export function useThemeState(): [SiteTheme, () => void] {
  const [saved, setSaved] = useState<string | null>(readSaved);
  const [systemDark, setSystemDark] = useState(() => !!systemQuery()?.matches);

  useEffect(() => {
    const q = systemQuery();
    if (!q) return;
    const on = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);

  const theme = resolveTheme(saved, systemDark);
  const toggle = () => {
    const next: SiteTheme = theme === 'dark' ? 'light' : 'dark';
    setSaved(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: the choice just lasts until the page closes */
    }
  };
  return [theme, toggle];
}

export function ThemeProvider({ theme, children }: { theme: SiteTheme; children: ReactNode }) {
  return <Ctx.Provider value={theme}>{children}</Ctx.Provider>;
}

/** The light/dark switch. One button, announced as a switch. */
export function ThemeSwitch({ theme, onToggle }: { theme: SiteTheme; onToggle: () => void }) {
  const dark = theme === 'dark';
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="Dark mode" onClick={onToggle} className="inline-flex min-h-[44px] items-center gap-2.5 text-[15px] font-medium">
      <span className="hidden sm:inline">{dark ? 'Dark' : 'Light'}</span>
      <span aria-hidden="true" className={`relative h-[26px] w-[46px] rounded-full transition-colors ${dark ? 'bg-[#F4721E]' : 'bg-[#B9B9B9]'}`}>
        <span className={`absolute top-[3px] flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#1A1A1A] shadow transition-all ${dark ? 'left-[23px]' : 'left-[3px]'}`}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            {dark ? <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" /> : (<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" /></>)}
          </svg>
        </span>
      </span>
    </button>
  );
}
