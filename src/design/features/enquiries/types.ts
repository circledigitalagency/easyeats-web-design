export type EnquiryStatus = 'NEW' | 'OPEN' | 'IN_PROGRESS' | 'WAITING_ON_REQUESTER' | 'RESOLVED' | 'CLOSED' | 'JIRA_RECONCILE';

export const STATUS_LABEL: Record<EnquiryStatus, string> = {
  NEW: 'Open',
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  WAITING_ON_REQUESTER: 'Waiting on requester',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  JIRA_RECONCILE: 'Syncing with Jira',
};

/** Where an enquiry can go from each status. The backend enforces the same table. */
export const NEXT_STATUS: Record<EnquiryStatus, EnquiryStatus[]> = {
  NEW: ['IN_PROGRESS'],
  OPEN: ['IN_PROGRESS'],
  IN_PROGRESS: ['WAITING_ON_REQUESTER', 'RESOLVED'],
  WAITING_ON_REQUESTER: ['IN_PROGRESS', 'RESOLVED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: ['IN_PROGRESS'],
  JIRA_RECONCILE: [],
};

/** A support request from the public site that was accepted and saved, whether or not Jira has it yet. */
export interface Enquiry {
  id: string;
  /** What the requester was told, for example EE-ENQ-2026-0042. */
  trackingId: string;
  subject: string;
  status: EnquiryStatus;
  /** The EasyEats person looking after it. */
  owner: string;
  ageSeconds: number;
  jiraSynced: boolean;
  jiraIssueKey: string;
  hasAttachment: boolean;
}

export type EnquiryErrorCode = 'invalid' | 'failed';
export class EnquiryError extends Error {
  constructor(
    public code: EnquiryErrorCode,
    message?: string,
  ) {
    super(message ?? code);
  }
}
