/**
 * Draft autosave utility — EES-614 (FR-PST-007, FR-PST-008, FR-PST-009)
 *
 * Saves and restores unsaved form data to localStorage on session timeout.
 * Key pattern: draft:{userId}:{formId}
 * Excludes sensitive fields (passwords, OTPs, tokens) per POPIA/TR-PST-10.
 */
import { SESSION_CONFIG } from "./sessionConfig";

const SENSITIVE_FIELDS = [
  "password",
  "confirmPassword",
  "newPassword",
  "currentPassword",
  "otp",
  "otpCode",
  "token",
  "apiToken",
  "secret",
  "cardNumber",
  "cvv",
  "bankAccount",
];

/**
 * Strips sensitive fields from form data before storing.
 */
function sanitize(data) {
  if (!data || typeof data !== "object") return data;
  const cleaned = { ...data };
  for (const key of SENSITIVE_FIELDS) {
    if (key in cleaned) {
      delete cleaned[key];
    }
  }
  return cleaned;
}

/**
 * Save a form draft to localStorage.
 * @param {string} userId
 * @param {string} formId - Unique identifier for the form (e.g. "menu-edit", "franchise-register")
 * @param {object} data - Form field values
 */
export function saveDraft(userId, formId, data) {
  if (!userId || !formId || !data) return;
  const key = `draft:${userId}:${formId}`;
  const entry = {
    data: sanitize(data),
    savedAt: Date.now(),
  };
  try {
    localStorage.setItem(key, JSON.stringify(entry));
  } catch (e) {
    console.warn("[DraftStorage] Failed to save draft:", e.message);
  }
}

/**
 * Retrieve a stored draft if it exists and hasn't expired.
 * @param {string} userId
 * @param {string} formId
 * @returns {object|null} The saved form data, or null if none/expired.
 */
export function getDraft(userId, formId) {
  if (!userId || !formId) return null;
  const key = `draft:${userId}:${formId}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    // Check retention period
    if (Date.now() - entry.savedAt > SESSION_CONFIG.DRAFT_RETENTION_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

/**
 * Discard a stored draft.
 */
export function discardDraft(userId, formId) {
  if (!userId || !formId) return;
  localStorage.removeItem(`draft:${userId}:${formId}`);
}

/**
 * Check if any draft exists for this user (for post-login prompt).
 * @param {string} userId
 * @returns {Array<{formId: string, savedAt: number}>}
 */
export function listDrafts(userId) {
  if (!userId) return [];
  const prefix = `draft:${userId}:`;
  const drafts = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(prefix)) {
      try {
        const entry = JSON.parse(localStorage.getItem(key));
        if (Date.now() - entry.savedAt <= SESSION_CONFIG.DRAFT_RETENTION_MS) {
          drafts.push({ formId: key.replace(prefix, ""), savedAt: entry.savedAt });
        } else {
          localStorage.removeItem(key);
        }
      } catch {
        // corrupt entry, remove it
        localStorage.removeItem(key);
      }
    }
  }
  return drafts;
}

/**
 * Purge all expired drafts for any user (called periodically or on app load).
 */
export function purgeExpiredDrafts() {
  const keysToRemove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith("draft:")) {
      try {
        const entry = JSON.parse(localStorage.getItem(key));
        if (Date.now() - entry.savedAt > SESSION_CONFIG.DRAFT_RETENTION_MS) {
          keysToRemove.push(key);
        }
      } catch {
        keysToRemove.push(key);
      }
    }
  }
  keysToRemove.forEach((k) => localStorage.removeItem(k));
}
