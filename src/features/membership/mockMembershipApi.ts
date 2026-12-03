import { delay } from "../../lib/delay";
import { BANKS } from "../franchise/mockFranchiseApi";
import {
	FranchiseError,
	TERMS_VERSION,
	type SubmitReceipt,
} from "../franchise/types";
import { hasHalalAlcoholConflict } from "../franchise/validate";
import type { MembershipApi } from "./membershipApi";
import { MembershipError } from "./types";

interface Application {
	reference: string;
	contactEmail: string;
	restaurantName: string;
	submittedAt: string;
}

let applications: Application[] = [];
const receipts = new Map<string, SubmitReceipt>();
let counter = 200;
let terms = TERMS_VERSION;

/** Test helpers. */
export const mockMemberApplications = () => applications.slice();
export const setMockTermsVersion = (v: string) => (terms = v);
export function resetMockMembership() {
	applications = [];
	receipts.clear();
	counter = 200;
	terms = TERMS_VERSION;
}

export const mockMembershipApi: MembershipApi = {
	async currentTerms() {
		await delay(150);
		return { versionNumber: terms };
	},

	async apply(input) {
		await delay(900);
		const again = receipts.get(input.idempotencyKey);
		if (again) return again;

		// Demo trigger so the failure path can be seen: put "demo-fail" in the restaurant name.
		if (input.restaurantName.toLowerCase().includes("demo-fail"))
			throw new MembershipError("failed");
		if (input.acceptance.termsVersion !== terms)
			throw new FranchiseError("terms_changed");

		if (!input.newOwners.length)
			throw new MembershipError("invalid", "At least one owner is needed");
		if (!BANKS.some((b) => b.id === input.bankId))
			throw new MembershipError("invalid", "Unknown bank");
		if (hasHalalAlcoholConflict(input.alcohol, input.halal))
			throw new MembershipError("invalid", "VAL-FRN-020");
		if (!input.documents.food.length)
			throw new MembershipError(
				"invalid",
				"Missing food compliance certificate",
			);

		const reference = `EE-FRN-${new Date().getFullYear()}-${String(++counter).padStart(4, "0")}`;
		applications.push({
			reference,
			contactEmail: input.newOwners[0].email.trim(),
			restaurantName: input.restaurantName.trim(),
			submittedAt: new Date().toISOString(),
		});
		const receipt = { franchiseId: `m${counter}`, reference };
		receipts.set(input.idempotencyKey, receipt);
		return receipt;
	},
};
