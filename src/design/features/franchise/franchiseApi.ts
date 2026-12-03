import type { ApplicationInput, Bank, CoreFields, Franchise, FranchiseDetails, FranchiseDocument, SpecialDay, SubmitReceipt, WeeklyHours, WizardContext } from './types';

/**
 * The server owns: reference numbers, duplicate checks, bank-code derivation, the Jira ticket, emails and the
 * audit trail (FR-575, FR-592). The portal only sends what the owner typed.
 * Errors are thrown as FranchiseError.
 */
export interface FranchiseApi {
  list(): Promise<Franchise[]>;
  /** Centrally maintained list of supported banks with verified branch codes. 503 -> FranchiseError('unavailable'). */
  listBanks(): Promise<Bank[]>;
  /** Verified owner profiles and the registered company, to pre-fill the wizard (FR-562, FR-593). */
  loadWizardContext(): Promise<WizardContext>;
  submit(input: ApplicationInput): Promise<SubmitReceipt>;
  /** The full details of one franchise, for the edit form. The list only carries the summary. */
  details(id: string): Promise<FranchiseDetails>;
  /** Active franchises only. Scoped to this franchise (FR-600). */
  updateDetails(id: string, patch: CoreFields): Promise<Franchise>;
  /** Active franchises only. Takes effect immediately (FR-583). */
  /** Active franchises only. A file sets the picture, null goes back to the placeholder. */
  setImage(id: string, file: File | null): Promise<Franchise>;
  /** Documents uploaded with the application, any status. `url` should be a short-lived signed link (FR-568). */
  listDocuments(id: string): Promise<FranchiseDocument[]>;
  saveHours(id: string, hours: WeeklyHours, specials: SpecialDay[]): Promise<Franchise>;
}
