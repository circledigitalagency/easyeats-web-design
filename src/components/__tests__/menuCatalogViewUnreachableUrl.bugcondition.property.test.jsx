// EXPLORATORY BUG-CONDITION tests for the "menu-catalog-view-unreachable-url" defect — frontend axis.
// Spec: .kiro/specs/menu-catalog-view-unreachable-url (task 1)
// bugfix.md clauses 1.1 / 1.2 / 1.3 → 2.1 / 2.2 / 2.3; design.md Property 1.
//
// Bug condition (isBugCondition): catalogExists = true AND fileUrlForm = RELATIVE_UPLOADS AND
// uploadsRoutedToBackend = false. These tests scope the property to that condition and encode the
// EXPECTED post-fix behavior from Property 1: for a relative `/uploads/franchise-catalogs/**`
// fileUrl, getCatalogUrl(fileUrl, { franchiseId }) must resolve to the ALREADY-PROXIED
// `/api/franchises/{id}/catalog/active/file` path (reached via getBaseURL()), NOT a raw
// `${BACKEND_ORIGIN}/uploads/...` target — in every environment shape (LOCAL_HTTP, IP_HTTP,
// HTTPS_PROXY).
//
// EXPECTED OUTCOME ON UNFIXED CODE: these tests FAIL. The current getCatalogUrl returns
// `${getBaseURL()}${fileUrl}` for relative inputs (i.e. `${origin}/uploads/franchise-catalogs/...`)
// and ignores the franchiseId. That raw /uploads target is the unreachable URL that renders the
// SPA home page (HTTPS proxy) or an "Unable to connect" page (local HTTP). The failures are the
// expected, correct outcome — they prove the bug exists and that the fault is origin/path routing,
// not auth. DO NOT fix the code or the tests here.
//
// Validates: Requirements 1.1, 1.2, 1.3, 2.1, 2.2, 2.3

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fc from "fast-check";

// Import the extracted pure resolver. It currently mirrors the component's buggy logic.
import { getCatalogUrl } from "../../lib/catalogUrl";

// The three environment shapes getBaseURL() resolves (design.md Glossary):
//   LOCAL_HTTP  -> https://m-dev-1-galactic.easyfindtech.co.za:8080
//   IP_HTTP     -> http://{ip}:8080
//   HTTPS_PROXY -> https://{host}   (no port; reverse proxy)
const ENVIRONMENTS = {
  LOCAL_HTTP: { protocol: "http:", hostname: "192.168.10.44", expectedOrigin: "https://m-dev-1-galactic.easyfindtech.co.za:8080" },
  IP_HTTP: { protocol: "http:", hostname: "10.0.0.42", expectedOrigin: "http://10.0.0.42:8080" },
  HTTPS_PROXY: {
    protocol: "https:",
    hostname: "m-dev-1-galactic.easyfindtech.co.za",
    expectedOrigin: "https://m-dev-1-galactic.easyfindtech.co.za",
  },
};

// getBaseURL() short-circuits on VITE_API_BASE_URL; ensure it is unset so window.location drives
// environment detection, then mock window.location per environment.
let originalLocation;

const mockLocation = (env) => {
  const { protocol, hostname } = ENVIRONMENTS[env];
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: { ...originalLocation, protocol, hostname, href: `${protocol}//${hostname}/` },
  });
};

beforeEach(() => {
  originalLocation = window.location;
  // Force auto-detection from window.location (not the .env override).
  vi.stubEnv("VITE_API_BASE_URL", "");
});

afterEach(() => {
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: originalLocation,
  });
  vi.unstubAllEnvs();
});

describe("Menu catalog view bug condition (frontend) — Property 1", () => {
  const FRANCHISE_ID = 120;
  const RELATIVE_FILE_URL = "/uploads/franchise-catalogs/1c7199cd-3bd6-4c0b-b16c-9c4065e2ffa0.pdf";

  // --- Representative example per environment (the design's concrete counterexamples) ----------

  // Validates: Requirements 1.1, 2.1
  it("HTTPS_PROXY: relative catalog fileUrl must resolve to the proxied /api/** path (not /uploads/**)", () => {
    mockLocation("HTTPS_PROXY");

    const target = getCatalogUrl(RELATIVE_FILE_URL, { franchiseId: FRANCHISE_ID });

    const expected = `${ENVIRONMENTS.HTTPS_PROXY.expectedOrigin}/api/franchises/${FRANCHISE_ID}/catalog/active/file`;
    // UNFIXED: returns `${origin}/uploads/franchise-catalogs/...` which renders the SPA home page -> FAIL.
    expect(target).toBe(expected);
    expect(target).not.toContain("/uploads/");
  });

  // Validates: Requirements 1.2, 2.2
  it("LOCAL_HTTP: relative catalog fileUrl must resolve to the proxied /api/** path (not /uploads/**)", () => {
    mockLocation("LOCAL_HTTP");

    const target = getCatalogUrl(RELATIVE_FILE_URL, { franchiseId: FRANCHISE_ID });

    const expected = `${ENVIRONMENTS.LOCAL_HTTP.expectedOrigin}/api/franchises/${FRANCHISE_ID}/catalog/active/file`;
    // UNFIXED: returns `https://m-dev-1-galactic.easyfindtech.co.za:8080/uploads/...` -> "Unable to connect" -> FAIL.
    expect(target).toBe(expected);
    expect(target).not.toContain("/uploads/");
  });

  // Validates: Requirements 1.3, 2.3
  it("IP_HTTP: relative catalog fileUrl must resolve to the proxied /api/** path (not /uploads/**)", () => {
    mockLocation("IP_HTTP");

    const target = getCatalogUrl(RELATIVE_FILE_URL, { franchiseId: FRANCHISE_ID });

    const expected = `${ENVIRONMENTS.IP_HTTP.expectedOrigin}/api/franchises/${FRANCHISE_ID}/catalog/active/file`;
    expect(target).toBe(expected);
    expect(target).not.toContain("/uploads/");
  });

  // --- Scoped PBT: { environment, fileUrlForm = RELATIVE_UPLOADS } ------------------------------

  // For ALL relative /uploads/franchise-catalogs/** fileUrls, in EVERY environment, the resolved
  // target must be the already-proxied /api/** catalog-file path — never a raw /uploads/** URL.
  // Validates: Requirements 1.1, 1.2, 1.3, 2.1, 2.2, 2.3
  it("scoped PBT: every relative catalog fileUrl resolves to /api/** in all environments (never /uploads/**)", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("LOCAL_HTTP", "IP_HTTP", "HTTPS_PROXY"),
        // Random catalog basenames under the stored relative prefix.
        fc
          .string({ minLength: 1, maxLength: 40 })
          .map((s) => s.replace(/[^a-zA-Z0-9._-]/g, "") || "catalog")
          .map((name) => `/uploads/franchise-catalogs/${name}`),
        fc.integer({ min: 1, max: 100000 }),
        (env, fileUrl, franchiseId) => {
          mockLocation(env);

          const target = getCatalogUrl(fileUrl, { franchiseId });
          const expected = `${ENVIRONMENTS[env].expectedOrigin}/api/franchises/${franchiseId}/catalog/active/file`;

          // Expected post-fix behavior: proxied /api/** target, never the unreachable /uploads path.
          expect(target).toBe(expected);
          expect(target.includes("/uploads/")).toBe(false);
        }
      ),
      { numRuns: 60 }
    );
  });
});
