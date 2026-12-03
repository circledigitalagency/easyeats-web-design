// PROPERTY-BASED tests for the "menu-catalog-view-unreachable-url" bugfix — frontend axis (task 4.2).
// Spec: .kiro/specs/menu-catalog-view-unreachable-url. design.md Testing Strategy > Property-Based Tests:
//
//   1. Generate { environment, fileUrlForm } and assert the FIXED getCatalogUrl NEVER targets a
//      non-proxied /uploads/** path for relative inputs (it targets /api/franchises/{id}/...file
//      via getBaseURL()), while absolute http(s) inputs pass through unchanged.
//   2. Generate many non-bug inputs and assert viewCatalog_original(X) === viewCatalog_fixed(X) for
//      the preservation-relevant cases the frontend can express — absolute-URL inputs and empty
//      inputs produce identical output between the ORIGINAL behavior (prepend-origin-for-relative,
//      passthrough-for-absolute, "#"-for-empty) and the FIXED behavior.
//
// window.location / getBaseURL() is mocked per environment exactly as the existing catalogUrl unit
// and bug-condition/preservation property tests do (force VITE_API_BASE_URL unset, then stub
// window.location).
//
// Validates: Requirements 2.1, 2.2, 2.3, 3.1, 3.5

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fc from "fast-check";

import { getCatalogUrl } from "../../lib/catalogUrl";
import { getBaseURL } from "../../lib/api";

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

// A fast-check arbitrary for a relative /uploads/franchise-catalogs/** basename, constrained to the
// catalog filename charset the backend produces (safeFileName). Always a simple relative path.
const relativeCatalogFileUrl = () =>
  fc
    .string({ minLength: 1, maxLength: 48 })
    .map((s) => s.replace(/[^a-zA-Z0-9._-]/g, "") || "catalog")
    .map((name) => `/uploads/franchise-catalogs/${name}`);

// A fast-check arbitrary for an absolute http(s) URL (NOT a bug condition — passthrough branch).
const absoluteUrl = () =>
  fc
    .tuple(fc.constantFrom("http://", "https://"), fc.webUrl().map((u) => u.replace(/^https?:\/\//, "")))
    .map(([scheme, rest]) => `${scheme}${rest}`);

// ---------------------------------------------------------------------------
// Property-Based Test 1: fixed getCatalogUrl never targets a non-proxied /uploads/** path for
// relative inputs, while absolute inputs pass through unchanged.
// ---------------------------------------------------------------------------
describe("getCatalogUrl PBT — relative inputs resolve to /api/** (never /uploads/**); absolute pass through", () => {
  // Validates: Requirements 2.1, 2.2, 2.3
  it("active variant: every relative catalog fileUrl resolves to the proxied /api/** path, never /uploads/**", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("LOCAL_HTTP", "IP_HTTP", "HTTPS_PROXY"),
        relativeCatalogFileUrl(),
        fc.integer({ min: 1, max: 1_000_000 }),
        (env, fileUrl, franchiseId) => {
          mockLocation(env);

          const target = getCatalogUrl(fileUrl, { franchiseId });
          const expected = `${ENVIRONMENTS[env].expectedOrigin}/api/franchises/${franchiseId}/catalog/active/file`;

          expect(target).toBe(expected);
          // The core bug invariant: the fixed resolver must NEVER produce a /uploads/** target.
          expect(target.includes("/uploads/")).toBe(false);
          // And it must ride on the already-proxied /api/** path.
          expect(target.includes("/api/franchises/")).toBe(true);
        }
      ),
      { numRuns: 80 }
    );
  });

  // Validates: Requirements 2.1, 2.2, 2.3
  it("id-scoped variant: every relative catalog fileUrl resolves to /api/**/catalogs/{id}/file, never /uploads/**", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("LOCAL_HTTP", "IP_HTTP", "HTTPS_PROXY"),
        relativeCatalogFileUrl(),
        fc.integer({ min: 1, max: 1_000_000 }),
        fc.integer({ min: 1, max: 1_000_000 }),
        (env, fileUrl, franchiseId, catalogId) => {
          mockLocation(env);

          const target = getCatalogUrl(fileUrl, { franchiseId, catalogId });
          const expected = `${ENVIRONMENTS[env].expectedOrigin}/api/franchises/${franchiseId}/catalogs/${catalogId}/file`;

          expect(target).toBe(expected);
          expect(target.includes("/uploads/")).toBe(false);
          expect(target.includes("/api/franchises/")).toBe(true);
        }
      ),
      { numRuns: 80 }
    );
  });

  // Validates: Requirements 3.1
  it("absolute http(s) inputs pass through unchanged in every environment (never rewritten to /api/** or /uploads/**)", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("LOCAL_HTTP", "IP_HTTP", "HTTPS_PROXY"),
        absoluteUrl(),
        fc.option(fc.integer({ min: 1, max: 1_000_000 }), { nil: undefined }),
        fc.option(fc.integer({ min: 1, max: 1_000_000 }), { nil: undefined }),
        (env, absolute, franchiseId, catalogId) => {
          mockLocation(env);

          // Supplying ids must NOT cause an absolute URL to be rewritten (3.1 passthrough).
          expect(getCatalogUrl(absolute, { franchiseId, catalogId })).toBe(absolute);
        }
      ),
      { numRuns: 80 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property-Based Test 2: preservation — viewCatalog_original(X) === viewCatalog_fixed(X) for the
// preservation-relevant cases the frontend can express (absolute inputs + empty inputs).
//
// We model the ORIGINAL resolver inline for the comparison. The ORIGINAL getCatalogUrl was:
//   - empty/falsey  -> "#"
//   - absolute      -> fileUrl unchanged
//   - relative      -> `${BACKEND_ORIGIN}${fileUrl}`  (the buggy prepend-origin branch)
// The absolute and empty branches are UNCHANGED by the fix, so for those inputs the original and
// fixed resolvers must agree. (The relative branch is intentionally changed by the fix — that is
// the bug condition — so it is excluded from this preservation comparison.)
// ---------------------------------------------------------------------------
const viewCatalog_original = (fileUrl) => {
  if (!fileUrl) return "#";
  if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
    return fileUrl;
  }
  // Original (buggy) relative branch — not exercised here; the preservation comparison only covers
  // the branches the fix leaves untouched.
  return `${getBaseURL()}${fileUrl}`;
};

describe("getCatalogUrl PBT — preservation: original === fixed for absolute + empty inputs", () => {
  // Validates: Requirements 3.1
  it("absolute http(s) inputs: original and fixed produce identical output across environments", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("LOCAL_HTTP", "IP_HTTP", "HTTPS_PROXY"),
        absoluteUrl(),
        fc.option(fc.integer({ min: 1, max: 1_000_000 }), { nil: undefined }),
        fc.option(fc.integer({ min: 1, max: 1_000_000 }), { nil: undefined }),
        (env, absolute, franchiseId, catalogId) => {
          mockLocation(env);

          const original = viewCatalog_original(absolute);
          const fixed = getCatalogUrl(absolute, { franchiseId, catalogId });

          expect(fixed).toBe(original);
          expect(fixed).toBe(absolute);
        }
      ),
      { numRuns: 80 }
    );
  });

  // Validates: Requirements 3.1
  it("empty / falsey inputs: original and fixed both yield '#' across environments", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("LOCAL_HTTP", "IP_HTTP", "HTTPS_PROXY"),
        fc.constantFrom("", undefined, null, 0, false, NaN),
        (env, falsey) => {
          mockLocation(env);

          const original = viewCatalog_original(falsey);
          const fixed = getCatalogUrl(falsey);

          expect(fixed).toBe(original);
          expect(fixed).toBe("#");
        }
      ),
      { numRuns: 60 }
    );
  });
});
