import type { Enquiry, EnquiryStatus } from './types';

/** The support queue EasyEats staff work from. Administrators only, and the server checks that too. Rejects with EnquiryError. */
export interface EnquiriesApi {
  list(): Promise<Enquiry[]>;
  assignOwner(id: string, owner: string): Promise<void>;
  addNote(id: string, note: string): Promise<void>;
  /** Sends it to Jira again. Returns what changed. */
  replayJira(id: string): Promise<Pick<Enquiry, 'status' | 'jiraSynced' | 'jiraIssueKey'>>;
  transition(id: string, to: EnquiryStatus, reason?: string, owner?: string): Promise<void>;
}
