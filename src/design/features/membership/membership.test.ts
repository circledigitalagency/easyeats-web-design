import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../lib/delay", () => ({ delay: () => Promise.resolve() }));

import {
	blankDraft,
	firstBadStep,
	toInput,
	validateStep,
} from "../franchise/wizard/draft";
import { BANKS } from "../franchise/mockFranchiseApi";
import {
	FranchiseError,
	TERMS_VERSION,
	type ApplicationInput,
} from "../franchise/types";
import {
	mockMemberApplications,
	mockMembershipApi as api,
	resetMockMembership,
	setMockTermsVersion,
} from "./mockMembershipApi";
import { MembershipError } from "./types";

const pdf = () => new File(["x"], "coa.pdf", { type: "application/pdf" });

/** What a visitor with nobody signed in fills in: one new owner, no registered company. */
function filled() {
	const d = blankDraft([]);
	const owner = d.owners[0];
	if (owner.kind !== "new") throw new Error("expected a blank new owner");
	owner.data = {
		name: "Naledi",
		surname: "Khumalo",
		email: "naledi@grillhouse.co.za",
		phone: "82 555 0199",
	};
	return {
		...d,
		restaurantName: "Grill House",
		foodType: "Shisanyama",
		address: "5 Vilakazi St, Soweto",
		companyName: "Grill House (Pty) Ltd",
		companyAddress: "5 Vilakazi St, Soweto",
		regNo: "2021/654321/07",
		bankId: BANKS[4].id,
		accountNo: "62012345678",
		accountType: "Business Current / Cheque",
		documents: { food: [pdf()], licence: [], halal: [], tax: [pdf()], cipc: [pdf()], banking: [pdf()] },
		ownerIds: { [owner.key]: [pdf()] },
		accurate: true,
		terms: true,
	};
}
const application = (
	over: Partial<ApplicationInput> = {},
): ApplicationInput => ({ ...toInput(filled(), crypto.randomUUID()), ...over });

beforeEach(() => resetMockMembership());

describe("the public registration form", () => {
	it("starts with one blank owner to fill in", () => {
		const d = blankDraft([]);
		expect(d.owners).toHaveLength(1);
		expect(d.owners[0].kind).toBe("new");
	});
	it("asks for the owner details first", () => {
		const e = validateStep(1, blankDraft([]), BANKS);
		expect(Object.keys(e)).toHaveLength(4); // the four details; the ID document is asked for in step 3
		expect(firstBadStep(blankDraft([]), BANKS)).toBe(1);
	});
	it("is ready to submit once everything is filled in", () =>
		expect(firstBadStep(filled(), BANKS)).toBeNull());
	it("asks for every supporting document, and an ID for each owner", () => {
		const d = { ...filled(), documents: { food: [pdf()], licence: [], halal: [], tax: [], cipc: [], banking: [] }, ownerIds: {} };
		expect(Object.keys(validateStep(1, d, BANKS))).toEqual([]);
		expect(Object.keys(validateStep(3, d, BANKS)).sort()).toEqual(["bankingDoc", "cipcDoc", "ownerId:" + (d.owners[0] as { key: string }).key, "taxDoc"].sort());
	});
	it("sends the owner as a new owner, with the current terms version", () => {
		const input = toInput(filled(), "k");
		expect(input.keepOwnerIds).toEqual([]);
		expect(input.newOwners).toHaveLength(1);
		expect(input.acceptance.termsVersion).toBe(TERMS_VERSION);
	});
});

describe("applying", () => {
	it("records the application and answers with a reference", async () => {
		const r = await api.apply(application());
		expect(r.reference).toMatch(/^EE-FRN-\d{4}-\d{4}$/);
		expect(mockMemberApplications()).toMatchObject([
			{
				contactEmail: "naledi@grillhouse.co.za",
				restaurantName: "Grill House",
			},
		]);
	});

	it("is safe to retry with the same key", async () => {
		const input = application();
		const a = await api.apply(input);
		const b = await api.apply(input);
		expect(b.reference).toBe(a.reference);
		expect(mockMemberApplications()).toHaveLength(1);
	});

	it("refuses an application made against terms that have since changed", async () => {
		setMockTermsVersion("2026.2");
		await expect(api.apply(application())).rejects.toMatchObject({
			code: "terms_changed",
		} satisfies Partial<FranchiseError>);
		expect((await api.currentTerms()).versionNumber).toBe("2026.2");
		const ok = await api.apply(
			application({
				acceptance: { accurate: true, terms: true, termsVersion: "2026.2" },
			}),
		);
		expect(ok.reference).toBeTruthy();
	});

	it("rejects an unknown bank, a missing certificate and no owners", async () => {
		await expect(
			api.apply(application({ bankId: "made-up" })),
		).rejects.toBeInstanceOf(MembershipError);
		await expect(
			api.apply(
				application({ documents: { food: [], licence: [], halal: [], tax: [], cipc: [], banking: [] } }),
			),
		).rejects.toBeInstanceOf(MembershipError);
		await expect(
			api.apply(application({ newOwners: [] })),
		).rejects.toBeInstanceOf(MembershipError);
	});
});

describe("verifying the owner's email and phone", () => {
	it("says when an email already has an account", async () => {
		expect(await api.emailAvailable("taken@example.com")).toBe(false);
		expect(await api.emailAvailable("new@example.com")).toBe(true);
	});
	it("accepts the right codes and says which one was wrong", async () => {
		await expect(api.verifyContact({ email: "a@b.co", emailCode: "123456" })).resolves.toBeUndefined();
		await expect(api.verifyContact({ email: "a@b.co", emailCode: "000000" })).rejects.toMatchObject({ field: "email" });
		await expect(api.verifyContact({ email: "a@b.co", emailCode: "123456", phone: "+27825550147", phoneCode: "111111" })).rejects.toMatchObject({ field: "phone" });
		// SMS on its own is enough.
		await expect(api.verifyContact({ phone: "+27825550147", phoneCode: "123456" })).resolves.toBeUndefined();
	});
});
