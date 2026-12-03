// South African bank account validation.
//
// Single source of truth for validating SA bank details (bank name, account
// number, branch code). Consolidates the previously-duplicated BANK_RULES that
// lived in HomePage.jsx, FranchisePage.jsx and FranchiseWizard.jsx.
//
// What SA bank validation realistically covers:
//   - Account number: digits only, length within the bank's accepted range.
//     Lengths differ per bank (most are 9-11 digits; Capitec is a fixed 10).
//   - Branch code: 6-digit numeric. Each major SA bank publishes a "universal"
//     branch code that routes to any of its branches; EFT/payout flows accept
//     it, so we validate against that per-bank code.
//
// NOTE on CDV: every SA bank defines its own proprietary Check Digit
// Verification (CDV) for account numbers. Those algorithms are not public, so
// this module validates structure (format, length, branch code) rather than
// claiming a bank-specific CDV it cannot actually perform. The API is designed
// so a real CDV can be slotted in later per bank if one becomes available.

// Universal branch codes + account-number length ranges per bank.
// `branch: ""` (e.g. "Other") means "any valid 6-digit branch code".
export const SA_BANK_RULES = {
  ABSA: { branch: "632005", min: 9, max: 11 },
  "African Bank": { branch: "430000", min: 10, max: 13 },
  "Bidvest Bank": { branch: "462005", min: 9, max: 12 },
  Capitec: { branch: "470010", min: 10, max: 10 },
  "Capitec Business": { branch: "450105", min: 9, max: 10 },
  "Discovery Bank": { branch: "679000", min: 10, max: 11 },
  FNB: { branch: "250655", min: 9, max: 11 },
  Investec: { branch: "580105", min: 10, max: 11 },
  Nedbank: { branch: "198765", min: 9, max: 11 },
  "Standard Bank": { branch: "051001", min: 9, max: 11 },
  TymeBank: { branch: "678910", min: 10, max: 12 },
  "Sasfin Bank": { branch: "683000", min: 9, max: 12 },
  "Grindrod Bank": { branch: "584000", min: 9, max: 12 },
  Other: { branch: "", min: 6, max: 20 },
};

export const SA_ACCOUNT_TYPES = ["Cheque", "Savings", "Transmission"];

// Error codes let callers decide how to present messages (alert, inline, i18n).
export const BankValidationError = {
  BANK_REQUIRED: "BANK_REQUIRED",
  UNKNOWN_BANK: "UNKNOWN_BANK",
  ACCOUNT_REQUIRED: "ACCOUNT_REQUIRED",
  ACCOUNT_NON_NUMERIC: "ACCOUNT_NON_NUMERIC",
  ACCOUNT_LENGTH: "ACCOUNT_LENGTH",
  BRANCH_REQUIRED: "BRANCH_REQUIRED",
  BRANCH_FORMAT: "BRANCH_FORMAT",
  BRANCH_MISMATCH: "BRANCH_MISMATCH",
  ACCOUNT_TYPE_REQUIRED: "ACCOUNT_TYPE_REQUIRED",
  ACCOUNT_TYPE_INVALID: "ACCOUNT_TYPE_INVALID",
};

/** List of supported bank names (handy for building dropdowns). */
export const getSupportedBanks = () => Object.keys(SA_BANK_RULES);

/** Look up the rule for a bank name (returns null if unknown). */
export const getBankRule = (bankName) => SA_BANK_RULES[bankName] || null;

/** The universal branch code for a bank, or "" if not applicable. */
export const getUniversalBranchCode = (bankName) =>
  getBankRule(bankName)?.branch ?? "";

const digitsOnly = (value) => String(value ?? "").replace(/\D/g, "");

/**
 * Validate a South African bank account.
 *
 * @param {Object} input
 * @param {string} input.bankName       e.g. "Capitec"
 * @param {string} input.accountNumber  digits (spaces/dashes are stripped)
 * @param {string} [input.branchCode]   6-digit branch code
 * @param {string} [input.accountType]  one of SA_ACCOUNT_TYPES
 * @param {Object} [options]
 * @param {boolean} [options.requireBranchCode=true]
 * @param {boolean} [options.requireAccountType=false]
 * @returns {{ valid: boolean, errors: Array<{code: string, message: string}>,
 *            normalized: { bankName, accountNumber, branchCode, accountType } }}
 */
export function validateSABankAccount(input = {}, options = {}) {
  const { requireBranchCode = true, requireAccountType = false } = options;

  const bankName = (input.bankName ?? "").trim();
  const rawAccountNumber = String(input.accountNumber ?? "").trim();
  const accountNumber = digitsOnly(input.accountNumber);
  const branchCode = digitsOnly(input.branchCode);
  const accountType = (input.accountType ?? "").trim();

  // An account number may be entered with spaces or dashes as separators, but
  // any other character (letters, symbols) is a hard format error. Detect this
  // on the raw value before digits are stripped, otherwise "12AB56789" would be
  // silently reduced to "1256789" and misreported as a length problem.
  const hasNonDigitChars = /[^\d\s-]/.test(rawAccountNumber);

  const errors = [];
  const add = (code, message) => errors.push({ code, message });

  // --- Bank ---
  const rule = SA_BANK_RULES[bankName];
  if (!bankName) {
    add(BankValidationError.BANK_REQUIRED, "Bank is required.");
  } else if (!rule) {
    add(
      BankValidationError.UNKNOWN_BANK,
      `"${bankName}" is not a supported bank.`
    );
  }

  // --- Account number ---
  if (hasNonDigitChars) {
    add(
      BankValidationError.ACCOUNT_NON_NUMERIC,
      "Account number must contain only digits."
    );
  } else if (!accountNumber) {
    add(BankValidationError.ACCOUNT_REQUIRED, "Account number is required.");
  } else if (rule) {
    if (accountNumber.length < rule.min || accountNumber.length > rule.max) {
      const range =
        rule.min === rule.max
          ? `${rule.min} digits`
          : `${rule.min}-${rule.max} digits`;
      add(
        BankValidationError.ACCOUNT_LENGTH,
        `${bankName} account number must be ${range}.`
      );
    }
  }

  // --- Branch code ---
  if (!branchCode) {
    if (requireBranchCode) {
      add(BankValidationError.BRANCH_REQUIRED, "Branch code is required.");
    }
  } else if (!/^\d{6}$/.test(branchCode)) {
    add(
      BankValidationError.BRANCH_FORMAT,
      "Branch code must be exactly 6 digits."
    );
  } else if (rule && rule.branch && branchCode !== rule.branch) {
    add(
      BankValidationError.BRANCH_MISMATCH,
      `Branch code for ${bankName} must be ${rule.branch}.`
    );
  }

  // --- Account type (optional) ---
  if (requireAccountType && !accountType) {
    add(
      BankValidationError.ACCOUNT_TYPE_REQUIRED,
      "Account type is required."
    );
  } else if (
    accountType &&
    !SA_ACCOUNT_TYPES.some(
      (t) => t.toLowerCase() === accountType.toLowerCase()
    )
  ) {
    add(
      BankValidationError.ACCOUNT_TYPE_INVALID,
      `Account type must be one of: ${SA_ACCOUNT_TYPES.join(", ")}.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: { bankName, accountNumber, branchCode, accountType },
  };
}

export default validateSABankAccount;
