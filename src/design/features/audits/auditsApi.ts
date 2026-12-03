import type { AuditEntry } from './types';

/** The system audit trail. Administrators only, and the server checks that too. Rejects with AuditError. */
export interface AuditsApi {
  /** Newest first. */
  list(): Promise<AuditEntry[]>;
  /** Removes every entry. There is no undo. */
  clear(): Promise<void>;
}
