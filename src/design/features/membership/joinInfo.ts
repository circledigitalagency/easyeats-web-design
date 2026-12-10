import { type DocZone } from "../franchise/types";
import { MAX_OWNERS } from "../franchise/wizard/draft";

export const STEPS: [string, string][] = [
	[
		"Owner details",
		`Tell us about the restaurant owners. You can add up to ${MAX_OWNERS}, each with their name, email and phone number.`,
	],
	[
		"Restaurant details",
		"Your restaurant name, address, type of food, and whether you serve alcohol or are halal certified.",
	],
	[
		"Company and banking details",
		"Your company registration details and the bank account we pay your orders into.",
	],
	[
		"Supporting documents",
		"Upload the documents we need to verify your business. Some only appear when they apply to your restaurant.",
	],
];

export const DOCS: [DocZone, string | null][] = [
	["food", null],
	["licence", "Only needed if you serve alcohol."],
	["halal", "Only needed if your restaurant is halal certified."],
	["tax", null],
	["cipc", null],
	["banking", "A bank letter or a recent statement."],
	["id", "One for each owner."],
];
