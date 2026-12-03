import api from '../../../lib/api';
import type { SupportApi } from '../../features/support/supportApi';
import { SupportError, type SupportReceipt } from '../../features/support/types';

/** Public support form to their enquiries endpoint (the same call their Get support form makes). resolve() is not connected. */
export const live: Partial<SupportApi> = {
  async submit(input, key) {
    const f = new FormData();
    f.append('name', input.fullName);
    f.append('fullName', input.fullName);
    f.append('email', input.email);
    f.append('businessName', input.business ?? '');
    f.append('topic', input.topic);
    f.append('subject', input.subject);
    f.append('message', input.message);
    if (input.existingRef) f.append('existingTrackingId', input.existingRef);
    f.append('consent', 'true');
    f.append('consentWordingVersion', input.consentVersion);
    f.append('idempotencyKey', key);
    if (input.file) f.append('file', input.file);
    try {
      const r = await api.post('/api/v1/enquiries', f, { headers: { 'Content-Type': 'multipart/form-data', 'X-Intake-Session': key } });
      const receipt: SupportReceipt = {
        trackingId: r.data?.trackingId || r.data?.enquiryReference || '',
        email: input.email.trim(),
        acceptedAt: Date.now(),
      };
      return receipt;
    } catch (e) {
      const status = (e as { response?: { status?: number } }).response?.status;
      if (!status) throw new SupportError('uncertain'); // no answer: it may have gone through
      if (status >= 500) throw new SupportError('unavailable');
      throw new SupportError('rejected');
    }
  },
};
