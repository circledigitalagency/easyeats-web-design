/**
 * Pure Terms & Conditions helpers.
 *
 * Feature: terms-and-conditions-page
 *
 * These are side-effect-free functions used by the Terms & Conditions page and
 * the Review step so that display, print, PDF export, submit-gating and
 * version-change detection all read from a single, testable source of truth.
 */

/**
 * Build the single export model used by the displayed page, the printable
 * region, and the PDF export. Display, print, and PDF must all derive from this
 * one object so their content and metadata are identical (Req 3.2, 3.3, 3.4).
 *
 * @param {object|null|undefined} version - the fetched current-version model
 * @returns {{
 *   title: string,
 *   legalEntity: string,
 *   versionNumber: string,
 *   effectiveDate: string,
 *   lastUpdatedDate: string,
 *   documentIdentifier: string,
 *   contentHash: string,
 *   content: string
 * }}
 */
export function buildTermsExportModel(version) {
  const v = version ?? {};
  return {
    title: v.title ?? "",
    legalEntity: v.legalEntity ?? "",
    versionNumber: v.versionNumber ?? "",
    effectiveDate: v.effectiveDate ?? "",
    lastUpdatedDate: v.lastUpdatedDate ?? "",
    documentIdentifier: v.documentIdentifier ?? "",
    contentHash: v.contentHash ?? "",
    content: v.content ?? "",
  };
}

/**
 * Determine whether the T&C version changed mid-flow (Req 9.1, 9.2, Property 14).
 * Reports a change iff the loaded version number differs from the current one.
 *
 * @param {string|null|undefined} loadedVersionNumber
 * @param {string|null|undefined} currentVersionNumber
 * @returns {boolean} true iff the versions differ
 */
export function hasVersionChanged(loadedVersionNumber, currentVersionNumber) {
  return loadedVersionNumber !== currentVersionNumber;
}

/**
 * Decide whether Submit should be enabled (Req 5.2, 9.4, 9.5, Property 5).
 * Submit is enabled iff both declarations are checked AND the current version
 * is available (loaded). While the version is unavailable, Submit stays blocked
 * (Req 4.6).
 *
 * @param {boolean} confirmAccurate - the Accuracy_Declaration checkbox
 * @param {boolean} acceptTerms - the TC_Acceptance_Checkbox
 * @param {boolean} versionAvailable - whether the current version has loaded
 * @returns {boolean}
 */
export function canSubmit(confirmAccurate, acceptTerms, versionAvailable = true) {
  return Boolean(confirmAccurate) && Boolean(acceptTerms) && Boolean(versionAvailable);
}

/** Exact mid-flow version-change message (MSG-FRN-012). */
export const MSG_FRN_012 =
  "The Terms and Conditions have been updated. Please review and accept the current version before submitting.";

/** Exact load-failure message (MSG-FRN-011). */
export const MSG_FRN_011 =
  "We couldn't load the Terms and Conditions. Please try again. If the problem continues, contact EasyEats Support.";

export default {
  buildTermsExportModel,
  hasVersionChanged,
  canSubmit,
  MSG_FRN_012,
  MSG_FRN_011,
};
