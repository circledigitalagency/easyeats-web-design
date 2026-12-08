import type { ApplicationInput, ApplicationZone, Bank, Franchise, NewOwner, OwnerProfile } from '../types';
import { TERMS_VERSION } from '../types';
import { DOC_REQUIRED, hasHalalAlcoholConflict, HALAL_ALCOHOL_CONFLICT, validateCore, validateNewOwner, type Errors } from '../validate';
import type { CoreFields } from '../types';
import { blankParts, joinAddress, splitAddress, type AddressParts } from '../address';

export type Step = 1 | 2 | 3 | 4;

/** One line on the owners step: a verified profile, or a new owner being typed. */
export type OwnerRow = { kind: 'verified'; profile: OwnerProfile } | { kind: 'new'; key: string; data: NewOwner };

export interface Draft extends CoreFields {
  owners: OwnerRow[];
  alcohol: boolean;
  halal: boolean;
  manualAddress: boolean;
  street: string;
  suburb: string;
  city: string;
  province: string;
  postal: string;
  sameCompany: boolean;
  /** The company address, split the same way as the restaurant's. */
  companyParts: AddressParts;
  /** The company address is the restaurant's. It follows the restaurant if that changes. */
  companySameAddress: boolean;
  /** Typed in parts instead of the one search box, like the restaurant's. */
  companyManualAddress: boolean;
  licenceNo: string;
  documents: Record<ApplicationZone, File[]>;
  /** One ID document per new owner, by the owner's row key. */
  ownerIds: Record<string, File[]>;
  accurate: boolean;
  terms: boolean;
}

export const MAX_OWNERS = 6;

/** The public registration has nobody signed in, so no verified owner. It asks for every supporting document. The signed-in form keeps them optional. */
export const isPublic = (d: Draft) => !d.owners.some((o) => o.kind === 'verified');
export const ownerIdKey = (key: string) => `ownerId:${key}`;

export const blankOwner = (): NewOwner => ({ name: '', surname: '', email: '', phone: '' });

export function blankDraft(owners: OwnerProfile[]): Draft {
  return {
    // Nobody signed in (the public registration): start with one blank owner to fill in.
    owners: owners.length ? owners.map((profile): OwnerRow => ({ kind: 'verified', profile })) : [{ kind: 'new', key: 'n0', data: blankOwner() }],
    restaurantName: '',
    foodType: '',
    alcohol: false,
    halal: false,
    address: '',
    manualAddress: false,
    street: '',
    suburb: '',
    city: '',
    province: '',
    postal: '',
    companyName: '',
    companyAddress: '',
    sameCompany: false,
    companyParts: blankParts(),
    companySameAddress: false,
    companyManualAddress: false,
    regNo: '',
    taxNo: '',
    licenceNo: '',
    bankId: '',
    accountNo: '',
    accountType: '',
    documents: { food: [], licence: [], halal: [], tax: [], cipc: [], banking: [] },
    ownerIds: {},
    accurate: false,
    terms: false,
  };
}

/** Reapply: everything is carried over from the rejected record except documents and the two declarations (FR-601). */
export function draftFromRejected(owners: OwnerProfile[], f: Franchise): Draft {
  const d = f.details;
  return { ...blankDraft(owners), restaurantName: d.restaurantName, foodType: d.foodType, alcohol: d.alcohol, halal: d.halal, address: d.address, companyName: d.companyName, companyAddress: d.companyAddress, companyParts: splitAddress(d.companyAddress), regNo: d.regNo, taxNo: d.taxNo, licenceNo: d.licenceNo, bankId: d.bankId, accountNo: d.accountNo, accountType: d.accountType };
}

/** The address as one line: the search box, or the manual parts joined. */
export function addressText(d: Draft): string {
  return d.manualAddress ? [d.street, d.suburb, d.city, d.province, d.postal].map((s) => s.trim()).filter(Boolean).join(', ') : d.address.trim();
}

/** The company address as one line: the restaurant's when the switch is on, otherwise the parts joined. */
export const companyAddressOf = (d: Draft): string => (d.companySameAddress ? addressText(d) : d.companyManualAddress ? joinAddress(d.companyParts) : d.companyAddress.trim());

export const newOwnerErrorKey = (key: string, field: keyof NewOwner) => `owner:${key}:${field}`;

export function validateStep(step: Step, d: Draft, banks: Bank[]): Errors {
  const e: Errors = {};
  if (step === 1) {
    for (const o of d.owners) {
      if (o.kind !== 'new') continue;
      const oe = validateNewOwner(o.data);
      for (const [f, m] of Object.entries(oe)) e[newOwnerErrorKey(o.key, f as keyof NewOwner)] = m;
    }
  }
  if (step === 2) {
    const core = { ...d, address: addressText(d), companyAddress: companyAddressOf(d) };
    Object.assign(e, validateCore(d.companySameAddress || d.companyManualAddress ? ['restaurantName', 'foodType', 'companyName'] : ['restaurantName', 'foodType', 'companyName', 'companyAddress'], core, banks));
    if (!d.companySameAddress && d.companyManualAddress) {
      const c = d.companyParts;
      if (!c.street.trim()) e.coStreet = 'Street is required';
      if (!c.suburb.trim()) e.coSuburb = 'Suburb is required';
      if (!c.city.trim()) e.coCity = 'City is required';
      if (!c.province) e.coProvince = 'Province is required';
      if (!c.postal.trim()) e.coPostal = 'Postal code is required';
    }
    if (d.manualAddress) {
      if (!d.street.trim()) e.street = 'Street is required';
      if (!d.suburb.trim()) e.suburb = 'Suburb is required';
      if (!d.city.trim()) e.city = 'City is required';
      if (!d.province) e.province = 'Province is required';
      if (!d.postal.trim()) e.postal = 'Postal code is required';
    } else if (!d.address.trim()) e.address = 'Street address is required';
    if (hasHalalAlcoholConflict(d.alcohol, d.halal)) e.conflict = HALAL_ALCOHOL_CONFLICT;
  }
  if (step === 3) {
    Object.assign(e, validateCore(['regNo', 'taxNo', 'bankId', 'accountNo', 'accountType'], d, banks));
    if (d.alcohol) {
      if (!d.licenceNo.trim()) e.licenceNo = 'Alcohol licence number is required';
      if (!d.documents.licence.length) e.licenceDoc = DOC_REQUIRED.licence;
    }
    if (d.halal && !d.documents.halal.length) e.halalDoc = DOC_REQUIRED.halal;
    if (!d.documents.food.length) e.foodDoc = DOC_REQUIRED.food;
    if (isPublic(d)) {
      for (const o of d.owners) if (o.kind === 'new' && !(d.ownerIds[o.key]?.length)) e[ownerIdKey(o.key)] = DOC_REQUIRED.id;
      if (!d.documents.tax.length) e.taxDoc = DOC_REQUIRED.tax;
      if (!d.documents.cipc.length) e.cipcDoc = DOC_REQUIRED.cipc;
      if (!d.documents.banking.length) e.bankingDoc = DOC_REQUIRED.banking;
    }
  }
  return e;
}

/** First step with a problem, so Submit can send the owner back to it. */
export function firstBadStep(d: Draft, banks: Bank[]): Step | null {
  for (const s of [1, 2, 3] as Step[]) if (Object.keys(validateStep(s, d, banks)).length) return s;
  return null;
}

export function toInput(d: Draft, idempotencyKey: string, supersedes?: string): ApplicationInput {
  return {
    restaurantName: d.restaurantName.trim(),
    foodType: d.foodType,
    address: addressText(d),
    companyName: d.companyName.trim(),
    companyAddress: companyAddressOf(d),
    regNo: d.regNo.trim(),
    taxNo: d.taxNo.trim(),
    bankId: d.bankId,
    accountNo: d.accountNo.trim(),
    accountType: d.accountType,
    alcohol: d.alcohol,
    halal: d.halal,
    licenceNo: d.alcohol ? d.licenceNo.trim() : '',
    keepOwnerIds: d.owners.flatMap((o) => (o.kind === 'verified' ? [o.profile.id] : [])),
    newOwners: d.owners.flatMap((o) => (o.kind === 'new' ? [o.data] : [])),
    // Proof for an option that is switched off is not sent.
    documents: { food: d.documents.food, licence: d.alcohol ? d.documents.licence : [], halal: d.halal ? d.documents.halal : [], tax: d.documents.tax, cipc: d.documents.cipc, banking: d.documents.banking },
    ownerIds: d.owners.flatMap((o) => (o.kind === 'new' ? [d.ownerIds[o.key] ?? []] : [])),
    addressParts: d.manualAddress ? { street: d.street.trim(), suburb: d.suburb.trim(), city: d.city.trim(), province: d.province, postalCode: d.postal.trim() } : undefined,
    acceptance: { accurate: true, terms: true, termsVersion: TERMS_VERSION },
    supersedes,
    idempotencyKey,
  };
}
