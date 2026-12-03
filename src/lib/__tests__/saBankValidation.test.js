// Unit tests for the South African bank account validator.
import { describe, it, expect } from "vitest";
import {
  validateSABankAccount,
  getUniversalBranchCode,
  getSupportedBanks,
  BankValidationError,
  SA_BANK_RULES,
} from "../saBankValidation";

const codesOf = (result) => result.errors.map((e) => e.code);

describe("validateSABankAccount", () => {
  it("accepts a valid Capitec account (fixed 10 digits + universal branch)", () => {
    const result = validateSABankAccount({
      bankName: "Capitec",
      accountNumber: "1234567890",
      branchCode: "470010",
    });
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("accepts a valid FNB account within the 9-11 digit range", () => {
    const result = validateSABankAccount({
      bankName: "FNB",
      accountNumber: "62012345678",
      branchCode: "250655",
    });
    expect(result.valid).toBe(true);
  });

  it("strips spaces and dashes from the account and branch before validating", () => {
    const result = validateSABankAccount({
      bankName: "ABSA",
      accountNumber: "123 456 789",
      branchCode: "632-005",
    });
    expect(result.valid).toBe(true);
    expect(result.normalized.accountNumber).toBe("123456789");
    expect(result.normalized.branchCode).toBe("632005");
  });

  it("flags a missing bank", () => {
    const result = validateSABankAccount({
      bankName: "",
      accountNumber: "1234567890",
      branchCode: "470010",
    });
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(BankValidationError.BANK_REQUIRED);
  });

  it("flags an unknown bank", () => {
    const result = validateSABankAccount({
      bankName: "Imaginary Bank",
      accountNumber: "1234567890",
      branchCode: "123456",
    });
    expect(codesOf(result)).toContain(BankValidationError.UNKNOWN_BANK);
  });

  it("rejects a non-numeric account number", () => {
    const result = validateSABankAccount({
      bankName: "FNB",
      accountNumber: "12AB56789",
      branchCode: "250655",
    });
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(BankValidationError.ACCOUNT_NON_NUMERIC);
  });

  it("rejects a Capitec account that is not exactly 10 digits", () => {
    const tooShort = validateSABankAccount({
      bankName: "Capitec",
      accountNumber: "123456789",
      branchCode: "470010",
    });
    expect(tooShort.valid).toBe(false);
    expect(codesOf(tooShort)).toContain(BankValidationError.ACCOUNT_LENGTH);
  });

  it("rejects an account shorter/longer than the bank's range", () => {
    const result = validateSABankAccount({
      bankName: "FNB",
      accountNumber: "12345678", // 8 digits, below min 9
      branchCode: "250655",
    });
    expect(codesOf(result)).toContain(BankValidationError.ACCOUNT_LENGTH);
  });

  it("rejects a branch code that is not 6 digits", () => {
    const result = validateSABankAccount({
      bankName: "FNB",
      accountNumber: "62012345678",
      branchCode: "2506",
    });
    expect(codesOf(result)).toContain(BankValidationError.BRANCH_FORMAT);
  });

  it("rejects a branch code that does not match the bank's universal code", () => {
    const result = validateSABankAccount({
      bankName: "FNB",
      accountNumber: "62012345678",
      branchCode: "632005", // ABSA's code, not FNB's
    });
    expect(codesOf(result)).toContain(BankValidationError.BRANCH_MISMATCH);
  });

  it("requires a branch code by default but allows opting out", () => {
    const required = validateSABankAccount({
      bankName: "Capitec",
      accountNumber: "1234567890",
    });
    expect(codesOf(required)).toContain(BankValidationError.BRANCH_REQUIRED);

    const optional = validateSABankAccount(
      { bankName: "Capitec", accountNumber: "1234567890" },
      { requireBranchCode: false }
    );
    expect(optional.valid).toBe(true);
  });

  it('allows any valid 6-digit branch for "Other"', () => {
    const result = validateSABankAccount({
      bankName: "Other",
      accountNumber: "123456",
      branchCode: "123456",
    });
    expect(result.valid).toBe(true);
  });

  it("validates account type when required", () => {
    const missing = validateSABankAccount(
      { bankName: "Capitec", accountNumber: "1234567890", branchCode: "470010" },
      { requireAccountType: true }
    );
    expect(codesOf(missing)).toContain(
      BankValidationError.ACCOUNT_TYPE_REQUIRED
    );

    const invalid = validateSABankAccount(
      {
        bankName: "Capitec",
        accountNumber: "1234567890",
        branchCode: "470010",
        accountType: "Crypto",
      },
      { requireAccountType: true }
    );
    expect(codesOf(invalid)).toContain(BankValidationError.ACCOUNT_TYPE_INVALID);

    const ok = validateSABankAccount(
      {
        bankName: "Capitec",
        accountNumber: "1234567890",
        branchCode: "470010",
        accountType: "savings", // case-insensitive
      },
      { requireAccountType: true }
    );
    expect(ok.valid).toBe(true);
  });

  it("accumulates multiple independent errors", () => {
    const result = validateSABankAccount({
      bankName: "",
      accountNumber: "abc",
      branchCode: "99",
    });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });
});

describe("helpers", () => {
  it("returns the universal branch code for a known bank", () => {
    expect(getUniversalBranchCode("Capitec")).toBe("470010");
    expect(getUniversalBranchCode("Unknown")).toBe("");
  });

  it("lists all supported banks", () => {
    expect(getSupportedBanks()).toEqual(Object.keys(SA_BANK_RULES));
  });
});
