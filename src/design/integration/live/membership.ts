import api from '../../../lib/api';
import { uploadDocuments } from './uploads';
import { FranchiseError, type ApplicationInput, type ApplicationZone } from '../../features/franchise/types';
import type { MembershipApi } from '../../features/membership/membershipApi';
import { ContactVerificationError } from '../../features/membership/types';
import { BANK_RULES, HALAL_DOCUMENT_TYPE } from '../../../components/franchise/redesign/franchiseData';

/** Their document types on the public form. The tax and company documents are named differently from the signed-in form. */
const DOC_TYPE: Record<ApplicationZone, string> = { food: 'FOOD_COMPLIANCE', licence: 'ALCOHOL_LICENSE', halal: HALAL_DOCUMENT_TYPE, tax: 'TAX', cipc: 'CIPC', banking: 'PROOF_OF_BANKING' };

const e164 = (national: string) => `+27${national.replace(/\D/g, '').replace(/^0/, '')}`;

/** What POST /api/franchises/public-register takes, from what the public form collected. */
export function toRegistration(input: ApplicationInput, branchCode: string) {
  const parts = input.addressParts;
  const owners = input.newOwners.map((o) => ({ name: o.name.trim(), surname: o.surname.trim(), email: o.email.trim(), phone_number: e164(o.phone) }));
  const first = owners[0];
  return {
    name: input.restaurantName,
    street: parts?.street ?? input.address,
    suburb: parts?.suburb ?? '',
    city: parts?.city ?? '',
    province: parts?.province ?? '',
    postal_code: parts?.postalCode ?? '',
    full_address: input.address,
    email: first?.email ?? '',
    phone_number: first?.phone_number ?? '',
    manager_name: '',
    operating_status: 'PENDING',
    latitude: null,
    longitude: null,
    food_type: input.foodType,
    food_compliance: input.halal ? 'Halal' : 'Non-Halal',
    alcohol_service: input.alcohol ? 'Alcohol' : 'Non-alcohol',
    owners,
    companyDetails: { companyName: input.companyName, companyFullAddress: input.companyAddress, businessLicense: input.regNo, taxNumber: input.taxNo, alcoholLicense: input.alcohol ? input.licenceNo : '' },
    bankDetails: { bankName: input.bankId, bankAccountNumber: input.accountNo, bankAccountType: input.accountType, bankBranchCode: branchCode },
  };
}

export const live: Partial<MembershipApi> = {
  currentTerms: () => api.get('/api/terms/current').then((r) => ({ versionNumber: String(r.data?.versionNumber ?? '') })),

  async apply(input) {
    const bank = (BANK_RULES as Record<string, { branch: string }>)[input.bankId];
    if (!bank) throw new FranchiseError('invalid', 'Choose a supported bank.');
    let franchiseId = '';
    let reference = '';
    try {
      const res = await api.post('/api/franchises/public-register', toRegistration(input, bank.branch));
      franchiseId = String(res.data?.franchise?.id ?? res.data?.franchiseId ?? '');
      reference = String(res.data?.reference ?? res.data?.franchise?.submissionReference ?? '');
    } catch (e) {
      const r = (e as { response?: { status?: number; data?: { message?: string } } }).response;
      if (r?.status === 409) throw new FranchiseError('duplicate', r.data?.message);
      if (r?.status === 400 || r?.status === 422) throw new FranchiseError('invalid', r.data?.message);
      throw new FranchiseError('failed', r?.data?.message);
    }
    if (!franchiseId) throw new FranchiseError('failed', 'Registered, but no franchise id came back.');
    await uploadDocuments(franchiseId, input, DOC_TYPE);
    return { franchiseId, reference };
  },

  // The three calls below are theirs: the same ones their registration form uses before it lets the owner carry on.
  async emailAvailable(email) {
    try {
      return (await api.post('/api/otp/check-email', { email })).data?.available !== false;
    } catch {
      // Like their form: if the check fails, do not block. The backend catches a clash on submit.
      return true;
    }
  },
  async sendEmailCode(email) {
    try {
      await api.post('/api/otp/send-email', { email });
    } catch (e) {
      throw new ContactVerificationError('email', messageOf(e, 'We could not send the email code. Please try again.'));
    }
  },
  async sendPhoneCode(phone, channel) {
    try {
      await api.post('/api/otp/send-phone', { phoneNumber: phone, method: channel });
    } catch (e) {
      throw new ContactVerificationError('phone', messageOf(e, 'We could not send the phone code. Please try again.'));
    }
  },
  async verifyContact({ email, emailCode, phone, phoneCode }) {
    const body: Record<string, string> = {};
    if (email && emailCode) Object.assign(body, { email, emailCode });
    if (phone && phoneCode) Object.assign(body, { phoneNumber: phone, phoneCode });
    try {
      const res = await api.post('/api/otp/verify', body);
      if (!res.data?.verified) throw new ContactVerificationError('general', 'Verification failed. Check your codes and try again.');
    } catch (e) {
      if (e instanceof ContactVerificationError) throw e;
      throw fieldError(messageOf(e, 'Verification failed'));
    }
  },
};

const messageOf = (e: unknown, fallback: string) => (e as { response?: { data?: { message?: string } } }).response?.data?.message ?? fallback;

/** Their messages say which code was wrong, in words. */
export function fieldError(message: string): ContactVerificationError {
  const m = message.toLowerCase();
  return new ContactVerificationError(m.includes('email') ? 'email' : m.includes('phone') ? 'phone' : 'general', message);
}
