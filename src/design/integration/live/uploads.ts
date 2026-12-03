import api from '../../../lib/api';
import type { ApplicationInput, ApplicationZone } from '../../features/franchise/types';

/**
 * Sends an application's documents to a franchise that was just saved. Like their forms, a file that fails does not undo the
 * application: it is logged and the rest carry on, and the person can add it again later.
 * `types` maps our kinds of document to their document types, which differ a little between the signed-in and public forms.
 */
export async function uploadDocuments(franchiseId: string, input: ApplicationInput, types: Record<ApplicationZone, string>): Promise<void> {
  const send = async (file: File, documentType: string, extra: Record<string, string> = {}) => {
    const body = new FormData();
    body.append('file', file);
    body.append('documentType', documentType);
    for (const [k, v] of Object.entries(extra)) if (v) body.append(k, v);
    try {
      await api.post(`/api/franchises/${franchiseId}/documents`, body, { headers: { 'Content-Type': 'multipart/form-data' } });
    } catch (e) {
      console.error(`Document upload failed (${documentType}). The application is saved.`, e);
    }
  };
  for (const zone of Object.keys(types) as ApplicationZone[]) {
    // Their upload keeps extra fields next to the file. The halal certifier and expiry have no field of their own on the application.
    const extra: Record<string, string> = zone === 'halal' ? { certifier: input.certifier, expiryDate: input.halalExpiry } : {};
    for (const file of input.documents[zone]) await send(file, types[zone], extra);
  }
  const ids = input.ownerIds ?? [];
  for (let i = 0; i < ids.length; i++) for (const file of ids[i] ?? []) await send(file, 'ID_DOCUMENT', { ownerIndex: String(i) });
}
