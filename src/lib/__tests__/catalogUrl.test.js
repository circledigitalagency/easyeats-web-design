// UNIT tests for getCatalogUrl — "menu-catalog-view-unreachable-url" bugfix (task 4.1).
// Spec: .kiro/specs/menu-catalog-view-unreachable-url. design.md Testing Strategy > Unit Tests:
//   - relative  -> the proxied /api/** catalog-file URL
//   - absolute  -> unchanged
//   - empty     -> "#"
//
// These are example-based unit tests that complement the property-based bug-condition and
// preservation suites. window.location / getBaseURL() is mocked exactly as the existing
// catalogUrl property tests do (force VITE_API_BASE_URL unset, then stub window.location).
//
// Validates: Requirements 2.1, 2.2, 2.3, 3.1

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

import { getCatalogUrl } from "../catalogUrl";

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

describe("getCatalogUrl — relative paths resolve to the proxied /api/** catalog-file URL", () => {
  const FRANCHISE_ID = 120;
  const CATALOG_ID = 7;
  const RELATIVE_FILE_URL = "/uploads/franchise-catalogs/1c7199cd-3bd6-4c0b-b16c-9c4065e2ffa0.pdf";

  // Validates: Requirements 2.1, 2.2, 2.3
  it("active variant (only franchiseId given) -> /api/franchises/{id}/catalog/active/file", () => {
    mockLocation("HTTPS_PROXY");

    expect(getCatalogUrl(RELATIVE_FILE_URL, { franchiseId: FRANCHISE_ID })).toBe(
      `${ENVIRONMENTS.HTTPS_PROXY.expectedOrigin}/api/franchises/${FRANCHISE_ID}/catalog/active/file`
    );
  });

  // Validates: Requirements 2.1, 2.2, 2.3
  it("active variant resolves the correct origin in LOCAL_HTTP", () => {
    mockLocation("LOCAL_HTTP");

    expect(getCatalogUrl(RELATIVE_FILE_URL, { franchiseId: FRANCHISE_ID })).toBe(
      `${ENVIRONMENTS.LOCAL_HTTP.expectedOrigin}/api/franchises/${FRANCHISE_ID}/catalog/active/file`
    );
  });

  // Validates: Requirements 2.1, 2.2, 2.3
  it("active variant resolves the correct origin in IP_HTTP", () => {
    mockLocation("IP_HTTP");

    expect(getCatalogUrl(RELATIVE_FILE_URL, { franchiseId: FRANCHISE_ID })).toBe(
      `${ENVIRONMENTS.IP_HTTP.expectedOrigin}/api/franchises/${FRANCHISE_ID}/catalog/active/file`
    );
  });

  // Validates: Requirements 2.3
  it("id-scoped variant (franchiseId + catalogId given) -> /api/franchises/{id}/catalogs/{catalogId}/file", () => {
    mockLocation("HTTPS_PROXY");

    expect(
      getCatalogUrl(RELATIVE_FILE_URL, { franchiseId: FRANCHISE_ID, catalogId: CATALOG_ID })
    ).toBe(
      `${ENVIRONMENTS.HTTPS_PROXY.expectedOrigin}/api/franchises/${FRANCHISE_ID}/catalogs/${CATALOG_ID}/file`
    );
  });

  // Validates: Requirements 2.1, 2.2, 2.3
  it("relative paths never target a raw /uploads/** URL", () => {
    mockLocation("HTTPS_PROXY");

    const active = getCatalogUrl(RELATIVE_FILE_URL, { franchiseId: FRANCHISE_ID });
    const scoped = getCatalogUrl(RELATIVE_FILE_URL, {
      franchiseId: FRANCHISE_ID,
      catalogId: CATALOG_ID,
    });

    expect(active).not.toContain("/uploads/");
    expect(scoped).not.toContain("/uploads/");
  });
});

describe("getCatalogUrl — absolute http(s) URLs pass through unchanged (3.1)", () => {
  // Validates: Requirements 3.1
  it("returns an https:// URL unchanged", () => {
    mockLocation("HTTPS_PROXY");
    expect(getCatalogUrl("https://cdn.example.com/catalogs/menu.pdf")).toBe(
      "https://cdn.example.com/catalogs/menu.pdf"
    );
  });

  // Validates: Requirements 3.1
  it("returns an http:// URL unchanged", () => {
    mockLocation("LOCAL_HTTP");
    expect(getCatalogUrl("http://files.example.com/x/y.png")).toBe(
      "http://files.example.com/x/y.png"
    );
  });

  // Validates: Requirements 3.1
  it("does not rewrite an absolute URL even when ids are supplied", () => {
    mockLocation("HTTPS_PROXY");
    expect(
      getCatalogUrl("https://cdn.example.com/menu.pdf", { franchiseId: 120, catalogId: 7 })
    ).toBe("https://cdn.example.com/menu.pdf");
  });
});

describe("getCatalogUrl — empty / falsey fileUrl returns '#'", () => {
  // Validates: Requirements 3.1
  it("returns '#' for empty string, undefined and null", () => {
    expect(getCatalogUrl("")).toBe("#");
    expect(getCatalogUrl(undefined)).toBe("#");
    expect(getCatalogUrl(null)).toBe("#");
  });
});
