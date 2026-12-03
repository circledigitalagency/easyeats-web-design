interface Props {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Accessible name. Required because the switch itself has no text. */
  label: string;
  disabled?: boolean;
}

export default function Switch({ checked, onChange, label, disabled }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      // The ::before stretches the tap area to 44px high without changing the look.
      className={`relative h-[26px] w-[46px] flex-none rounded-full transition-colors before:absolute before:-inset-x-1 before:-inset-y-2.5 before:content-[''] disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? 'bg-[#1F7A3A]' : 'bg-[#B9B1A6]'
      }`}
    >
      <span className={`absolute top-[3px] h-5 w-5 rounded-full bg-white shadow-sm transition-all ${checked ? 'left-[23px]' : 'left-[3px]'}`} />
    </button>
  );
}
