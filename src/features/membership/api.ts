import { USE_MOCKS } from "../../lib/config";
import type { MembershipApi } from "./membershipApi";
import { mockMembershipApi } from "./mockMembershipApi";

const notYet = () => {
	throw new Error("HTTP membershipApi not implemented yet");
};

export const membershipApi: MembershipApi = USE_MOCKS
	? mockMembershipApi
	: { currentTerms: notYet, apply: notYet };
