import { delay } from '../../lib/delay';
import type { SupportApi } from './supportApi';
import { SupportError, type SupportReceipt } from './types';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L
const newTrackingId = () => 'EZ-' + Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');

const accepted = new Map<string, SupportReceipt>();
let timeoutPending = new Set<string>();

/**
 * Demo triggers, put in the subject: `demo-timeout` = the answer is lost but the request WAS accepted
 * (then "Resolve submission" finds it); `demo-down` = the service is unavailable.
 */
export const mockSupportApi: SupportApi = {
  async submit(input, key) {
    await delay(900);
    const replay = accepted.get(key);
    if (replay) return replay; // exact replay returns the original receipt (FR-690)
    if (input.subject.includes('demo-down')) throw new SupportError('unavailable');
    const receipt: SupportReceipt = { trackingId: newTrackingId(), email: input.email.trim(), acceptedAt: Date.now() };
    accepted.set(key, receipt);
    if (input.subject.includes('demo-timeout') && !timeoutPending.has(key)) {
      timeoutPending = new Set(timeoutPending).add(key);
      throw new SupportError('uncertain');
    }
    return receipt;
  },
  async resolve(key) {
    await delay(500);
    return accepted.get(key) ?? null;
  },
};
