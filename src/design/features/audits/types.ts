/** One line of the system audit trail. */
export interface AuditEntry {
  id: string;
  /** What happened, for example PASSWORD_CHANGED. */
  eventType: string;
  eventCategory: string;
  message: string;
  /** Who did it. Empty when the system did. */
  actor: string;
  actorType: string;
  /** ISO. */
  at: string;
}

export type AuditErrorCode = 'forbidden' | 'failed';
export class AuditError extends Error {
  constructor(public code: AuditErrorCode) {
    super(code);
  }
}
