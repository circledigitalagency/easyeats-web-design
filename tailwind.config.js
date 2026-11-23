/** Design tokens taken from the EasyEats portal design (see README). */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Syne', 'Instrument Sans', 'sans-serif'],
        heading: ['"Source Serif 4"', 'Georgia', 'serif'],
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: { DEFAULT: '#F28C28', deep: '#B85A0A', tint: '#FDEBD6', ink: '#14110E' },
        ink: { DEFAULT: '#1A1612', soft: '#5A5148', muted: '#6F655A' },
        line: { DEFAULT: '#E8E2D9', soft: '#EFEAE3', strong: '#E0D9CE' },
        page: '#F6F3EE',
        // The public website keeps its own neutral palette
        site: { ink: '#1A1A1A', soft: '#5F5F5F', mute: '#B5B5B5', wash: '#F5F5F5', line: '#E8E8E8', orange: '#F4721E', tint: '#FFF3E5' },
        side: {
          DEFAULT: '#16130F',
          raised: '#1E1914',
          border: '#2A2520',
          hover: '#221D17',
          active: '#2B2016',
          text: '#CFC7BC',
          label: '#A39A8E',
        },
        good: { DEFAULT: '#2F7D3F', tint: '#E8F5EA', bright: '#4ADE80' },
        bad: { DEFAULT: '#B3261E', tint: '#FDECEA' },
        warn: { tint: '#FEF0D3', fg: '#8A4B0B' },
        // Order / status colours (fixed by BRULE-T-009)
        st: {
          incoming: { bg: '#FEF0D3', fg: '#7A3E06', accent: '#F59E0B' },
          accepted: { bg: '#DCFCE7', fg: '#166534', accent: '#3E9B4F' },
          ready: { bg: '#DBEAFE', fg: '#1E40AF', accent: '#3B82F6' },
          completed: { bg: '#E7E2DA', fg: '#4B433A', accent: '#B8B0A5' },
          declined: { bg: '#FDECEA', fg: '#8F1F18', accent: '#D0342C' },
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(26,22,18,0.04), 0 10px 24px rgba(26,22,18,0.04)',
        pop: '0 40px 80px rgba(20,17,14,0.4)',
      },
      keyframes: {
        // A light streak travelling along a path that has pathLength="1".
        streak: { '0%': { strokeDashoffset: '0.2', opacity: '1' }, '85%': { opacity: '1' }, '100%': { strokeDashoffset: '-1', opacity: '0' } },
        fadeIn: { from: { opacity: '0', transform: 'translateY(3px)' }, to: { opacity: '1', transform: 'none' } },
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-5px)' } },
        halo: { '0%,100%': { opacity: '0.55', transform: 'scale(1)' }, '50%': { opacity: '0.9', transform: 'scale(1.08)' } },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(62,155,79,0.45)' },
          '100%': { boxShadow: '0 0 0 8px rgba(62,155,79,0)' },
        },
      },
      animation: {
        pulseRing: 'pulseRing 1.6s ease-out infinite',
        streak: 'streak 0.9s cubic-bezier(.45,0,.3,1) forwards',
        floaty: 'floaty 7s ease-in-out infinite',
        halo: 'halo 4.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
