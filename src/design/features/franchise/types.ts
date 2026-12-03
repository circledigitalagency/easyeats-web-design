export type FranchiseStatus = 'active' | 'pending' | 'rejected';

export const FOOD_TYPES = ['African', 'Fast Food', 'Seafood', 'Shisanyama', 'Chinese', 'Italian', 'Other'] as const;
export const ACCOUNT_TYPES = ['Business Current / Cheque', 'Business Savings', 'Business Transmission'] as const;
/** Initial accepted bodies (BR-P-153). The real list is admin-managed, so this should come from the server later. */
export const CERTIFIERS = ['SANHA', 'MJC Halaal Trust'] as const;
export const PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape'] as const;

/** Version of the terms the owner accepts at submission (FR-596). */
export const TERMS_VERSION = '2026.1';

export interface Bank {
  id: string;
  name: string;
  /** Verified universal branch code. Exactly six digits, leading zeros kept (FR-567). */
  branchCode: string;
}

/** The fields an owner can correct on an Active franchise (FR-598), and capture in the wizard. */
export interface CoreFields {
  restaurantName: string;
  foodType: string;
  address: string;
  companyName: string;
  companyAddress: string;
  regNo: string;
  taxNo: string;
  bankId: string;
  accountNo: string;
  accountType: string;
}

export interface FranchiseDetails extends CoreFields {
  alcohol: boolean;
  halal: boolean;
  licenceNo: string;
  certifier: string;
  halalExpiry: string;
}

export interface TimeSlot {
  from: string; // "HH:MM"
  to: string;
}
export interface DayHours {
  open: boolean;
  /** One window, or two for a split shift (FR-578). */
  slots: TimeSlot[];
}
/** Monday first, seven entries. */
export type WeeklyHours = DayHours[];

export interface SpecialDay {
  id: string;
  date: string; // "YYYY-MM-DD"
  closed: boolean;
  from: string;
  to: string;
}

export interface Franchise {
  id: string;
  name: string;
  address: string;
  status: FranchiseStatus;
  /** Null until the franchise is Active and hours are explicitly set (FR-554, FR-603). */
  hours: WeeklyHours | null;
  specials: SpecialDay[];
  /** EE-FRN-YYYY-NNNN, from submission. */
  reference: string;
  submittedAt: string; // ISO
  updatedAt: string; // ISO
  /** Reference of the application that replaced this rejected one (FR-602). */
  supersededBy?: string;
  /** Reference of the rejected application this one replaced. */
  supersedes?: string;
  details: FranchiseDetails;
  /** Picture URL, added after approval. Absent means the shared placeholder is shown. Shown square. */
  image?: string;
}

export interface OwnerProfile {
  id: string;
  name: string;
  surname: string;
  email: string;
  /** National number without the +27, for example "82 555 0147". */
  phone: string;
  primary: boolean;
}

export interface NewOwner {
  name: string;
  surname: string;
  email: string;
  phone: string;
}

export interface WizardContext {
  owners: OwnerProfile[];
  company: { name: string; address: string };
}

/** The kinds of document an application or a franchise can hold. */
export type DocZone = 'food' | 'licence' | 'halal' | 'tax' | 'cipc' | 'banking' | 'id';
/** What the application form uploads itself. ID documents go per owner, in `ownerIds`. */
export type ApplicationZone = Exclude<DocZone, 'id'>;

export const DOC_LABEL: Record<DocZone, string> = {
  food: 'Food compliance certificate',
  licence: 'Liquor licence',
  halal: 'Halal certificate',
  tax: 'Tax certificate',
  cipc: 'Company registration (CIPC) certificate',
  banking: 'Proof of banking',
  id: 'ID document',
};

/** A document uploaded with an application. Read-only: to change one, the application is replaced (reapply). */
export interface FranchiseDocument {
  id: string;
  zone: DocZone;
  name: string;
  /** Bytes. */
  size: number;
  uploadedAt: string; // ISO
  /** Where to open the PDF. Short-lived signed link from the server. Absent when the file is no longer available. */
  url?: string;
}

export interface ApplicationInput extends FranchiseDetails {
  /** Verified owners that stay linked. Removed ones are simply left out (FR-594). */
  keepOwnerIds: string[];
  newOwners: NewOwner[];
  documents: Record<ApplicationZone, File[]>;
  /** One ID document per new owner, in the same order as `newOwners`. Asked for in the public registration. */
  ownerIds?: File[][];
  /** The address broken into parts, when it was typed in by hand. Their backend keeps the parts as well as the full address. */
  addressParts?: { street: string; suburb: string; city: string; province: string; postalCode: string };
  acceptance: { accurate: true; terms: true; termsVersion: string };
  /** The rejected application this one replaces, when reapplying (FR-602). */
  supersedes?: string;
  /** Makes a retry safe: the same key never creates two applications. */
  idempotencyKey: string;
}

export interface SubmitReceipt {
  franchiseId: string;
  reference: string;
}

export type FranchiseErrorCode =
  | 'duplicate' // FR-573
  | 'invalid' // 422: unknown bank, tampered bank/code, halal + alcohol (FR-567, VAL-FRN-020)
  | 'unavailable' // 503: bank mapping not available (FR-567)
  | 'terms_changed' // the published terms changed while the application was open
  | 'failed';

export class FranchiseError extends Error {
  constructor(
    public code: FranchiseErrorCode,
    message?: string,
  ) {
    super(message ?? code);
  }
}
