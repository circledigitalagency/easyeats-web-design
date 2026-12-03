import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'link';

const BASE = 'inline-flex items-center justify-center font-bold transition-colors disabled:cursor-not-allowed';
const VARIANT: Record<Variant, string> = {
  primary: 'min-h-[52px] w-full rounded-xl bg-brand px-6 text-base text-brand-ink hover:bg-[#D9731A] disabled:bg-[#E4E0DA] disabled:text-[#8A8178]',
  secondary: 'min-h-[52px] w-full rounded-xl border border-[#D9D1C5] bg-white px-6 text-base text-ink hover:bg-page',
  danger: 'min-h-[48px] rounded-xl bg-bad px-6 text-[15px] text-white hover:opacity-90',
  link: 'min-h-[44px] px-0 text-sm text-brand-deep hover:underline',
};

export default function Button({ variant = 'primary', className = '', type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={`${BASE} ${VARIANT[variant]} ${className}`} {...rest} />;
}
