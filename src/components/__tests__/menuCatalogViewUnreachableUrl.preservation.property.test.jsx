// PRESERVATION property tests for the "menu-catalog-view-unreachable-url" bugfix — frontend axis.
// Spec: .kiro/specs/menu-catalog-view-unreachable-url (task 2). design.md Property 2.
//
// Property 2 (Preservation): For every input where isBugCondition(X) is FALSE, the fixed code
// must behave IDENTICALLY to the original. This file captures the BASELINE behavior of the two
// frontend-observable non-bug axes, observed on the UNFIXED code so the same assertions re-run
// after the fix prove no regression:
//
//   (3.1) Absolute-URL passthrough + empty -> "#"  : getCatalogUrl(fileUrl) for absolute http(s)
//         URLs returns the URL unchanged; an empty/falsey fileUrl returns "#". This is the branch
//         of getCatalogUrl that is NOT a bug condition (fileUrlForm = ABSOLUTE_URL), so it must be
//         preserved untouched by the fix.
//   (3.5) /api/** origin resolution               : getBaseURL() resolves the SAME backend origin
//         per environment — VITE_API_BASE_URL override wins; HTTPS -> https://{host} (no port);
//         HTTP -> http://{host}:8080 — across LOCAL_HTTP, IP_HTTP, HTTPS_PROXY.
//
// EXPECTED OUTCOME ON UNFIXED CODE: these tests PASS (they lock in the baseline to preserve).
//
// Validates: Requirements 3.1, 3.5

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

const mockLocation = (protocol, hostname) => {
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: { ...originalLocation, protocol, hostname, href: `${protocol}//${hostname}/` },
  });
};

beforeEach(() => {
  originalLocation = window.location;
});

afterEach(() => {
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: originalLocation,
  });
  vi.unstubAllEnvs();
});

// ---------------------------------------------------------------------------
// (3.1) Absolute-URL passthrough + empty -> "#"  (NOT a bug condition)
// ---------------------------------------------------------------------------
describe("Preservation (frontend) — 3.1 absolute-URL passthrough + empty", () => {
  // Validates: Requirements 3.1
  it("returns an absolute http:// / https:// fileUrl unchanged (example)", () => {
    expect(getCatalogUrl("https://cdn.example.com/catalogs/menu.pdf")).toBe(
      "https://cdn.example.com/catalogs/menu.pdf"
    );
    expect(getCatalogUrl("http://files.example.com/x/y.png")).toBe(
      "http://files.example.com/x/y.png"
    );
  });

  // Validates: Requirements 3.1
  it("returns '#' for empty / falsey fileUrl (example)", () => {
    expect(getCatalogUrl("")).toBe("#");
    expect(getCatalogUrl(undefined)).toBe("#");
    expect(getCatalogUrl(null)).toBe("#");
  });

  // Validates: Requirements 3.1
  it("PBT: any absolute http(s) URL passes through unchanged, in every environment", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("LOCAL_HTTP", "IP_HTTP", "HTTPS_PROXY"),
        fc.constantFrom("http://", "https://"),
        fc.webUrl().map((u) => u.replace(/^https?:\/\//, "")),
        (env, scheme, rest) => {
          const { protocol, hostname } = ENVIRONMENTS[env];
          mockLocation(protocol, hostname);

          const absolute = `${scheme}${rest}`;
          // Absolute URLs are NOT a bug condition; the origin must never be prepended.
          expect(getCatalogUrl(absolute, { franchiseId: 120, catalogId: 7 })).toBe(absolute);
        }
      ),
      { numRuns: 80 }
    );
  });

  // Validates: Requirements 3.1
  it("PBT: empty / whitespace-only falsey fileUrl always yields '#'", () => {
    fc.assert(
      fc.property(fc.constantFrom("", undefined, null, 0, false, NaN), (falsey) => {
        expect(getCatalogUrl(falsey)).toBe("#");
      }),
      { numRuns: 20 }
    );
  });
});

// ---------------------------------------------------------------------------
// (3.5) /api/** origin resolution — getBaseURL() per environment
// ---------------------------------------------------------------------------
describe("Preservation (frontend) — 3.5 getBaseURL() origin resolution", () => {
  // Validates: Requirements 3.5
  it("LOCAL_HTTP: resolves http://{host}:8080 (example)", () => {
    mockLocation("http:", "192.168.10.44");
    vi.stubEnv("VITE_API_BASE_URL", "");
    expect(getBaseURL()).toBe("https://m-dev-1-galactic.easyfindtech.co.za:8080");
  });

  // Validates: Requirements 3.5
  it("IP_HTTP: resolves http://{ip}:8080 (example)", () => {
    mockLocation("http:", "10.0.0.42");
    vi.stubEnv("VITE_API_BASE_URL", "");
    expect(getBaseURL()).toBe("http://10.0.0.42:8080");
  });

  // Validates: Requirements 3.5
  it("HTTPS_PROXY: resolves https://{host} with no port (example)", () => {
    mockLocation("https:", "m-dev-1-galactic.easyfindtech.co.za");
    vi.stubEnv("VITE_API_BASE_URL", "");
    expect(getBaseURL()).toBe("https://m-dev-1-galactic.easyfindtech.co.za");
  });

  // Validates: Requirements 3.5
  it("VITE_API_BASE_URL override wins over window.location detection (example)", () => {
    mockLocation("https:", "m-dev-1-galactic.easyfindtech.co.za");
    vi.stubEnv("VITE_API_BASE_URL", "http://127.0.0.1:9999");
    expect(getBaseURL()).toBe("http://127.0.0.1:9999");
  });

  // Validates: Requirements 3.5
  it("PBT: without override, origin is https://{host} for HTTPS and http://{host}:8080 for HTTP", () => {
    fc.assert(
      fc.property(fc.constantFrom("LOCAL_HTTP", "IP_HTTP", "HTTPS_PROXY"), (env) => {
        const { protocol, hostname, expectedOrigin } = ENVIRONMENTS[env];
        mockLocation(protocol, hostname);
        vi.stubEnv("VITE_API_BASE_URL", "");

        expect(getBaseURL()).toBe(expectedOrigin);
      }),
      { numRuns: 60 }
    );
  });

  // Validates: Requirements 3.5
  it("PBT: a configured VITE_API_BASE_URL override is returned verbatim in every environment", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("LOCAL_HTTP", "IP_HTTP", "HTTPS_PROXY"),
        fc.webUrl(),
        (env, override) => {
          const { protocol, hostname } = ENVIRONMENTS[env];
          mockLocation(protocol, hostname);
          vi.stubEnv("VITE_API_BASE_URL", override);

          expect(getBaseURL()).toBe(override);
        }
      ),
      { numRuns: 60 }
    );
  });
});
