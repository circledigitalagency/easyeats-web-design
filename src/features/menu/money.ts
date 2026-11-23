/** "109.99" or "109,99" -> 10999. Null when it is not a price. */
export function parseMoney(input: string): number | null {
  const t = input.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(parseFloat(t) * 100);
}

export const formatMoney = (cents: number) => `R${(cents / 100).toFixed(2)}`;
export const centsToInput = (cents: number) => (cents / 100).toFixed(2);
