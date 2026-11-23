/** South African cellphone numbers. Accepts "82 555 0147", "082 555 0147", "+27 82 555 0147". Returns E.164 or null. */
export function normaliseZaPhone(input: string): string | null {
  const digits = input.replace(/[\s()-]/g, '');
  const m = /^(?:\+27|0027|27|0)?([1-9]\d{8})$/.exec(digits);
  return m ? `+27${m[1]}` : null;
}

/** "+27821110147" -> "+27 82 111 0147" */
export function formatZaPhone(e164: string): string {
  const m = /^\+27(\d{2})(\d{3})(\d{4})$/.exec(e164);
  return m ? `+27 ${m[1]} ${m[2]} ${m[3]}` : e164;
}

/** "+27 ••• ••• 0147" for display next to recovery prompts. */
export function maskPhone(e164: string): string {
  return `+27 ••• ••• ${e164.slice(-4)}`;
}
