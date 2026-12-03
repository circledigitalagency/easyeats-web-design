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
