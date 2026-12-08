import { newAccountDemo } from '../../lib/newAccount';
import { delay } from '../../lib/delay';
import type { CasesApi } from './casesApi';
import { AUTO_CLOSE_DAYS, CasesError, type Author, type CaseDetail, type CaseMessage, type SupportCase } from './types';

const SUPPORT = (name: string): Author => ({ name, role: 'support', title: 'Support Specialist' });
const nomsa = SUPPORT('Nomsa Dlamini');
const ryan = SUPPORT('Ryan Pillay');
const kagiso: Author = { name: 'Kagiso Mokoena', role: 'franchise', title: 'Franchise Owner' };
const thabo: Author = { name: 'Thabo Nkosi', role: 'franchise', title: 'Store Manager' };

let seq = 0;
const m = (author: Author | undefined, text: string, at: string, files?: CaseMessage['files']): CaseMessage => ({ id: `s${++seq}`, kind: author ? 'message' : 'event', author, text, at, files });

const seed = (): CaseDetail[] => {
  const mk = (id: number, o: Omit<CaseDetail, 'id' | 'ref' | 'preview' | 'updatedAt' | 'createdAt'> & { createdAt: string }): CaseDetail => {
    const msgs = o.messages;
    const last = [...msgs].reverse().find((x) => x.kind === 'message')!;
    return { ...o, id: `c${id}`, ref: `FC-${String(id).padStart(6, '0')}`, updatedAt: msgs[msgs.length - 1].at, preview: { by: last.author!.name, text: last.text } };
  };
  return [
    mk(22, {
      title: 'Add a second tablet for the kitchen', category: 'POS & Systems', storeId: 'sandton', status: 'open', resolvedAt: null, createdAt: '2026-11-21T07:40:00Z',
      messages: [m(kagiso, 'We want a second tablet at the pass so orders show in two places. Is that possible on our plan?', '2026-11-21T07:40:00Z')],
    }),
    mk(21, {
      title: 'Receipt printer not connecting', category: 'POS & Systems', storeId: 'midrand', status: 'in_progress', resolvedAt: null, createdAt: '2026-11-18T08:10:00Z',
      messages: [
        m(thabo, 'The kitchen printer stopped printing tickets this morning. The tablet says it is connected.', '2026-11-18T08:10:00Z'),
        m(undefined, 'Support started working on this', '2026-11-18T08:32:00Z'),
        m(nomsa, 'Thanks Thabo. Please switch the printer off, wait ten seconds and switch it on again. Does the light turn solid green?', '2026-11-18T08:41:00Z'),
        m(thabo, 'Light is blinking green, not solid.', '2026-11-18T09:05:00Z', [{ name: 'printer-light.jpg', size: 412_000 }]),
        m(nomsa, 'That means it lost the network. I am sending you a reset guide now and will check on it again this afternoon.', '2026-11-20T09:14:00Z'),
      ],
    }),
    mk(20, {
      title: 'October payout looks short', category: 'Payments & Payouts', storeId: 'midrand', status: 'waiting', resolvedAt: null, createdAt: '2026-11-16T10:00:00Z',
      messages: [
        m(kagiso, 'The October payout is about R1,200 lower than I expected from the Reports page.', '2026-11-16T10:00:00Z'),
        m(undefined, 'Support started working on this', '2026-11-16T10:20:00Z'),
        m(ryan, 'I can see the payout on our side. Could you send the bank statement line for the deposit so I can match the date and amount?', '2026-11-19T14:02:00Z'),
        m(undefined, 'Support is waiting for your reply', '2026-11-19T14:02:00Z'),
      ],
    }),
    mk(19, {
      title: 'Menu item shows sold out but is not', category: 'Orders & Menu', storeId: 'midrand', status: 'resolved', resolvedAt: '2026-11-18T12:00:00Z', createdAt: '2026-11-15T16:30:00Z',
      messages: [
        m(thabo, 'The Margherita still shows as sold out on WhatsApp, but I switched it back on in the menu.', '2026-11-15T16:30:00Z'),
        m(undefined, 'Support started working on this', '2026-11-16T07:55:00Z'),
        m(ryan, 'Found it. The change did not reach WhatsApp because of a sync delay. I have pushed it through, it should be live now.', '2026-11-18T11:58:00Z'),
        m(undefined, 'Marked as resolved by Support', '2026-11-18T12:00:00Z'),
      ],
    }),
    mk(17, {
      title: 'Forgot password', category: 'Account & Users', storeId: 'midrand', status: 'closed', resolvedAt: '2026-08-03T09:10:00Z', createdAt: '2026-08-03T08:58:00Z',
      messages: [
        m(thabo, 'I cannot remember my password and the SMS code is not arriving.', '2026-08-03T08:58:00Z'),
        m(nomsa, 'I have checked your number and re-sent the code. Try again and let me know.', '2026-08-03T09:02:00Z'),
        m(undefined, 'Marked as resolved by Support', '2026-08-03T09:10:00Z'),
        m(undefined, 'You confirmed this is resolved', '2026-08-03T09:30:00Z'),
      ],
    }),
    mk(11, {
      title: 'Analytics not displaying', category: 'POS & Systems', storeId: 'midrand', status: 'closed', resolvedAt: '2026-07-23T11:00:00Z', createdAt: '2026-07-22T15:04:00Z',
      messages: [
        m(kagiso, 'The retention chart is empty on the Reports page.', '2026-07-22T15:04:00Z'),
        m(ryan, 'Fixed on our side, please refresh and check.', '2026-07-23T10:55:00Z'),
        m(undefined, 'Marked as resolved by Support', '2026-07-23T11:00:00Z'),
        m(undefined, `Closed automatically after ${AUTO_CLOSE_DAYS} days with no reply`, '2026-07-28T11:00:00Z'),
      ],
    }),
  ];
};

let cases = seed();
let counter = 22;
/** Tests call this to start from the same cases every time. */
export const resetMockCases = () => {
  seq = 0;
  cases = seed();
  counter = 22;
};

const summary = ({ messages: _m, ...c }: CaseDetail): SupportCase => c;
const find = (id: string) => {
  const c = cases.find((x) => x.id === id);
  if (!c) throw new CasesError('not_found');
  return c;
};
const touch = (c: CaseDetail, msg: CaseMessage) => {
  c.messages.push(msg);
  c.updatedAt = msg.at;
  if (msg.kind === 'message') c.preview = { by: msg.author!.name, text: msg.text };
};
const clone = (c: CaseDetail): CaseDetail => ({ ...c, messages: c.messages.map((x) => ({ ...x })) });
const files = (fs: File[]) => fs.map((f) => ({ name: f.name, size: f.size }));
const now = () => new Date().toISOString();

export const mockCasesApi: CasesApi = {
  async list(storeId) {
    await delay();
    return (newAccountDemo() ? [] : cases)
      .filter((c) => c.storeId === storeId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(summary);
  },

  async get(id) {
    await delay();
    return clone(find(id));
  },

  async create(input, author) {
    await delay(600);
    const at = now();
    const id = ++counter;
    const c: CaseDetail = {
      id: `c${id}`,
      ref: `FC-${String(id).padStart(6, '0')}`,
      title: input.title.trim(),
      category: input.category,
      storeId: input.storeId,
      status: 'open',
      createdAt: at,
      updatedAt: at,
      resolvedAt: null,
      preview: { by: author.name, text: input.description.trim() },
      messages: [m(author, input.description.trim(), at, files(input.files))],
    };
    cases.push(c);
    console.info(`[demo] Case ${c.ref} created and sent to the support queue`);
    return summary(c);
  },

  async reply(id, text, fs, author) {
    await delay();
    const c = find(id);
    if (c.status === 'closed') throw new CasesError('closed');
    const at = now();
    touch(c, m(author, text.trim(), at, files(fs)));
    // Waiting or Resolved: your reply puts it back in Support's hands.
    if (c.status === 'resolved') {
      c.status = 'in_progress';
      c.resolvedAt = null;
      touch(c, m(undefined, 'Reopened because you replied', at));
    } else if (c.status === 'waiting') {
      c.status = 'in_progress';
    }
    return clone(c);
  },

  async confirmResolved(id, author) {
    await delay();
    const c = find(id);
    if (c.status !== 'resolved') throw new CasesError('not_resolved');
    c.status = 'closed';
    touch(c, m(undefined, `${author.name} confirmed this is resolved`, now()));
    return clone(c);
  },
};
