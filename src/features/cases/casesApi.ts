import type { Author, CaseDetail, NewCase, SupportCase } from './types';

/**
 * Support cases for the signed-in person. The server only returns cases for stores they may see, and files are
 * stored by the server (the portal sends them as multipart). Moving a case between states is Support's job, apart
 * from the two things the franchise can do: confirm it is resolved, or reply to reopen it.
 */
export interface CasesApi {
  list(storeId: string): Promise<SupportCase[]>;
  get(id: string): Promise<CaseDetail>;
  create(input: NewCase, author: Author): Promise<SupportCase>;
  /** Waiting becomes In progress. Resolved reopens to In progress. Refused with `closed` on a closed case. */
  reply(id: string, text: string, files: File[], author: Author): Promise<CaseDetail>;
  /** Only from Resolved, otherwise `not_resolved`. Closes the case. */
  confirmResolved(id: string, author: Author): Promise<CaseDetail>;
}
