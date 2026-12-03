/**
 * The order-ready code. Made on the server when an order is marked Ready, sent to whoever will present it
 * (the customer for collection, the driver for delivery), and typed in by restaurant staff to prove the handover.
 * The portal never shows it, so staff cannot read it out to themselves. It only checks what is typed.
 */
export const CODE_LENGTH = 4;

/** A fresh code that no other waiting order at the store is using. Random is injectable for tests. */
export function generateReadyCode(inUse: ReadonlySet<string>, random: () => number = Math.random): string {
  for (let i = 0; i < 50; i += 1) {
    const code = String(Math.floor(random() * 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, '0');
    if (!inUse.has(code)) return code;
  }
  throw new Error('No free ready codes left');
}

/** Digits only, so "38 17" and "3817" both work. */
export const normaliseCode = (input: string): string => input.replace(/\D/g, '');

export const isCompleteCode = (input: string): boolean => normaliseCode(input).length === CODE_LENGTH;
