import api from '../../../lib/api';
import { FranchiseError, type ApplicationInput, type DocZone } from '../../features/franchise/types';
import type { MembershipApi } from '../../features/membership/membershipApi';
import { BANK_RULES, HALAL_DOCUMENT_TYPE } from '../../../components/franchise/redesign/franchiseData';

/** Their document types for the three kinds of proof the public form asks for. */
const DOC_TYPE: Record<DocZone, string> = { food: 'FOOD_COMPLIANCE', licence: 'ALCOHOL_LICENSE', halal: HALAL_DOCUMENT_TYPE };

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
    // The application is saved at this point. Like their form, a failed upload does not undo it.
    for (const zone of Object.keys(DOC_TYPE) as DocZone[]) {
      for (const file of input.documents[zone]) {
        const body = new FormData();
        body.append('file', file);
        body.append('documentType', DOC_TYPE[zone]);
        try {
          await api.post(`/api/franchises/${franchiseId}/documents`, body, { headers: { 'Content-Type': 'multipart/form-data' } });
        } catch {
          /* documents can be added again later */
        }
      }
    }
    return { franchiseId, reference };
  },
};
