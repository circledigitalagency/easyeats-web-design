import type { ApplicationInput, SubmitReceipt } from "../franchise/types";
import type { CodeChannel } from "./types";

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

	/** Before the owner details are accepted. False when an account already uses this email. */
	emailAvailable(email: string): Promise<boolean>;
	/** Sends a 6-digit code to the email address. Rejects with ContactVerificationError. */
	sendEmailCode(email: string): Promise<void>;
	/** Sends a 6-digit code to the phone, by WhatsApp or SMS. Rejects with ContactVerificationError. */
	sendPhoneCode(phone: string, channel: CodeChannel): Promise<void>;
	/**
	 * Checks the codes. Either the email code, with the phone code as well when one was asked for, or the phone code on
	 * its own when it came by SMS. Rejects with ContactVerificationError, whose `field` says which code was wrong.
	 */
	verifyContact(input: { email?: string; emailCode?: string; phone?: string; phoneCode?: string }): Promise<void>;
}
