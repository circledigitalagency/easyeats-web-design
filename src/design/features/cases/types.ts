/**
 * open: sent, waiting for someone at EasyEats to pick it up.
 * in_progress: being worked on.
 * waiting: Support asked you something and is waiting for your answer.
 * resolved: Support says it is fixed. Confirm it, or reply to reopen it.
 * closed: finished. Start a new case if you need more help.
 */
export type CaseStatus = 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed';

export const CATEGORIES = ['POS & Systems', 'Payments & Payouts', 'Orders & Menu', 'Account & Users', 'Something else'] as const;
export type Category = (typeof CATEGORIES)[number];

/** A resolved case closes by itself after this many days with no reply. */
export const AUTO_CLOSE_DAYS = 5;
export const MAX_FILES = 3;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const FILE_ACCEPT = 'image/png,image/jpeg,image/webp,application/pdf';

export interface Author {
  name: string;
  role: 'franchise' | 'support';
  /** "Franchise Owner", "Store Manager", "Support Specialist". */
  title: string;
}

export interface CaseFile {
  name: string;
  size: number;
}

/** One line in the conversation: something a person wrote, or something that happened to the case. */
export interface CaseMessage {
  id: string;
  kind: 'message' | 'event';
  author?: Author;
  text: string;
  /** ISO timestamp. */
  at: string;
  files?: CaseFile[];
}

export interface SupportCase {
  id: string;
  /** What people quote on the phone, like FC-000017. */
  ref: string;
  title: string;
  category: Category;
  storeId: string;
  status: CaseStatus;
  createdAt: string;
  updatedAt: string;
  /** When Support marked it resolved. Drives the automatic close. */
  resolvedAt: string | null;
  /** The last thing a person said, for the list. */
  preview: { by: string; text: string };
}

export interface CaseDetail extends SupportCase {
  messages: CaseMessage[];
}

export interface NewCase {
  title: string;
  category: Category;
  storeId: string;
  description: string;
  files: File[];
}

export type CasesErrorCode = 'not_found' | 'closed' | 'not_resolved';
export class CasesError extends Error {
  constructor(public code: CasesErrorCode) {
    super(code);
  }
}

export const STATUS: Record<CaseStatus, { label: string; bg: string; fg: string; bar: string; icon: string }> = {
  open: { bar: '#7C3AED', label: 'Open', bg: '#EDE9FE', fg: '#5B21B6', icon: 'M12 8a4 4 0 100 8 4 4 0 000-8z' },
  in_progress: { bar: '#3B6FE0', label: 'In progress', bg: '#DBEAFE', fg: '#1E40AF', icon: 'M5 12h14M13 6l6 6-6 6' },
  waiting: { bar: '#E8913A', label: 'Waiting for you', bg: '#FEF0D3', fg: '#7A3E06', icon: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.5V12l3 2' },
  resolved: { bar: '#1F9D55', label: 'Resolved', bg: '#DCFCE7', fg: '#166534', icon: 'M5 12.5l4.5 4.5L19 7.5' },
  closed: { bar: '#A39B90', label: 'Closed', bg: '#E7E2DA', fg: '#4B433A', icon: 'M6 6l12 12M18 6L6 18' },
};

/** Cases that need something from you before they can move on. */
export const NEEDS_YOU: CaseStatus[] = ['waiting', 'resolved'];
export const STILL_OPEN: CaseStatus[] = ['open', 'in_progress'];

const TZ = 'Africa/Johannesburg';
export const dateText = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });
export const stampText = (iso: string) => `${dateText(iso)}, ${new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ })}`;
export const fileSize = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);
