export type MembershipErrorCode = "invalid" | "failed";

export class MembershipError extends Error {
	constructor(
		public code: MembershipErrorCode,
		message?: string,
	) {
		super(message ?? code);
		this.name = "MembershipError";
	}
}

/** Where a one-time code for the phone goes. */
export type CodeChannel = "whatsapp" | "sms";

/** A code was refused, or one could not be sent. `field` says which box to show the message under. */
export class ContactVerificationError extends Error {
	constructor(
		public field: "email" | "phone" | "general",
		message: string,
	) {
		super(message);
		this.name = "ContactVerificationError";
	}
}
