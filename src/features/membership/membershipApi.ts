import type { ApplicationInput, SubmitReceipt } from "../franchise/types";

/**
 * Contract for the public restaurant registration, opened from "List your restaurant" and "Get listed".
 * Nobody is signed in: the owners are typed into the form, and EasyEats creates their accounts once the application is approved.
 * The mock implementation lives in mockMembershipApi.ts. To go live, write an HTTP version of this interface and
 * change the export in ./api.ts. Nothing else needs to change.
 *
 * The server owns: the reference number, the Jira ticket and the emails.
 */
export interface MembershipApi {
	/** Version of the Terms and Conditions that is published right now. */
	currentTerms(): Promise<{ versionNumber: string }>;
	/**
	 * Safe to retry with the same idempotencyKey. Rejects with FranchiseError('terms_changed') when
	 * `acceptance.termsVersion` is no longer current, and with MembershipError for the rest.
	 */
	apply(input: ApplicationInput): Promise<SubmitReceipt>;
}
