// INTEGRATION tests for the "menu-catalog-view-unreachable-url" bugfix — frontend axis (task 4.3).
// Spec: .kiro/specs/menu-catalog-view-unreachable-url. design.md Testing Strategy > Integration Tests:
//
//   - Full flow per environment (LOCAL_HTTP, IP_HTTP, HTTPS_PROXY): "View current catalog" produces
//     a link whose href targets the catalog file via /api/** (not the home page, not an error).
//   - Per-catalog "View" link loads the correct catalog via the id-scoped endpoint.
//
// HARNESS CHOICE (why a focused harness, not the full <MenuPage />):
//   The real MenuPage is a ~1800-line component that only renders the catalog "View" links deep
//   inside a flow that requires selecting a franchise, loading catalogs over the network, and
//   navigating the Menu Catalogue tab — none of which is drivable deterministically in jsdom, and
//   a real new-tab navigation cannot be driven at all. The design explicitly permits "a focused
//   integration harness that composes the real getCatalogUrl resolver with the real anchor markup".
//
//   This harness does exactly that: it renders, via @testing-library/react, the SAME anchor markup
//   MenuPage uses for both links (the active "View current catalog" anchor — MenuPage.jsx ~L1703 —
//   and the per-catalog "View" anchor — ~L1770), wired to the REAL getCatalogUrl resolver imported
//   from production. No part of getCatalogUrl or the link-building is stubbed, so the rendered
//   href is the real integration of resolver + anchor rendering. We then assert the rendered
//   anchor's href is the reachable /api/** catalog-file URL in every environment (never a raw
//   /uploads/** target that would render the SPA home page or an "Unable to connect" page).
//
// window.location / getBaseURL() is mocked per environment exactly as the existing catalogUrl unit
// and property tests do (force VITE_API_BASE_URL unset, then stub window.location).
//
// Validates: Requirements 2.1, 2.2, 2.3

import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, within, cleanup } from "@testing-library/react";

// The REAL production resolver — not stubbed. This is the unit under integration.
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
  cleanup();
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: originalLocation,
  });
  vi.unstubAllEnvs();
});

/* --------------------------------------------------------------------------
 * Focused integration harness: the REAL catalog "View" anchors from MenuPage.
 *
 * These two components reproduce, verbatim in structure and props, the two
 * `<a target="_blank">` links MenuPage renders, each calling the real
 * getCatalogUrl. The only thing supplied by the test is the data the component
 * would otherwise get from its loaded state (selected franchise id + catalog).
 * ------------------------------------------------------------------------ */

// Mirrors MenuPage.jsx ~L1703: the active "View current catalog" link. In MenuPage this passes
// BOTH franchiseId and the active catalog's id, so it resolves to the id-scoped file endpoint.
function ActiveCatalogViewLink({ selectedFranchiseId, activeCatalog }) {
  if (!activeCatalog?.fileUrl) return null;
  return (
    <a
      href={getCatalogUrl(activeCatalog.fileUrl, {
        franchiseId: selectedFranchiseId,
        catalogId: activeCatalog.id,
      })}
      target="_blank"
      rel="noreferrer"
      data-testid="active-catalog-link"
    >
      View current catalog
    </a>
  );
}

// Mirrors MenuPage.jsx ~L1770: the per-catalog "View" link in the catalogs list.
function CatalogListViewLink({ selectedFranchiseId, catalog }) {
  if (!catalog?.fileUrl) return null;
  return (
    <a
      href={getCatalogUrl(catalog.fileUrl, {
        franchiseId: selectedFranchiseId,
        catalogId: catalog.id,
      })}
      target="_blank"
      rel="noreferrer"
      data-testid={`catalog-view-${catalog.id}`}
    >
      View
    </a>
  );
}

const FRANCHISE_ID = 120;
// A mocked api would return an active catalog with a RELATIVE /uploads/franchise-catalogs/... fileUrl
// (the stored form MenuService produces). This is the bug-condition input.
const ACTIVE_CATALOG = {
  id: 7,
  fileUrl: "/uploads/franchise-catalogs/1c7199cd-3bd6-4c0b-b16c-9c4065e2ffa0.pdf",
};

const EACH_ENV = ["LOCAL_HTTP", "IP_HTTP", "HTTPS_PROXY"];

/* ======================================================================== */
/* Full flow: "View current catalog" href targets the catalog file via /api/** */
/* ======================================================================== */

describe("Integration: 'View current catalog' link targets the catalog file via /api/** (not home page, not error)", () => {
  it.each(EACH_ENV)(
    "[%s] renders an anchor whose href is the reachable /api/** catalog-file URL",
    (env) => {
      mockLocation(env);
      const origin = ENVIRONMENTS[env].expectedOrigin;

      render(
        <ActiveCatalogViewLink selectedFranchiseId={FRANCHISE_ID} activeCatalog={ACTIVE_CATALOG} />
      );

      const link = screen.getByTestId("active-catalog-link");
      const href = link.getAttribute("href");

      // MenuPage passes both franchiseId and the active catalog id, so the active link resolves to
      // the id-scoped catalog-file endpoint. Either way, it rides the already-proxied /api/** path.
      expect(href).toBe(
        `${origin}/api/franchises/${FRANCHISE_ID}/catalogs/${ACTIVE_CATALOG.id}/file`
      );
      // The core fix invariant: never the unreachable /uploads/** target (SPA home page / "Unable
      // to connect"), and never the SPA origin root (home page).
      expect(href).not.toContain("/uploads/");
      expect(href).toContain("/api/franchises/");
      expect(href).not.toBe(`${origin}/`);
      // Still opens in a new tab, as the production markup intends.
      expect(link.getAttribute("target")).toBe("_blank");
    }
  );

  // The design's Fix-Checking pseudocode asserts the ACTIVE resolver (franchiseId only, no
  // catalogId) targets `${origin}/api/franchises/{id}/catalog/active/file`. Exercise that exact
  // shape through the real resolver + anchor so the active-endpoint contract is covered too.
  it.each(EACH_ENV)(
    "[%s] active-only resolver (no catalogId) targets /api/franchises/{id}/catalog/active/file",
    (env) => {
      mockLocation(env);
      const origin = ENVIRONMENTS[env].expectedOrigin;

      // Active-only variant of the same anchor markup (franchiseId only).
      render(
        <a
          href={getCatalogUrl(ACTIVE_CATALOG.fileUrl, { franchiseId: FRANCHISE_ID })}
          target="_blank"
          rel="noreferrer"
          data-testid="active-only-link"
        >
          View current catalog
        </a>
      );

      const href = screen.getByTestId("active-only-link").getAttribute("href");
      expect(href).toBe(`${origin}/api/franchises/${FRANCHISE_ID}/catalog/active/file`);
      expect(href).not.toContain("/uploads/");
    }
  );
});

/* ======================================================================== */
/* Per-catalog "View" link loads the correct catalog via the id-scoped endpoint */
/* ======================================================================== */

describe("Integration: per-catalog 'View' link targets the id-scoped /api/** catalog-file endpoint", () => {
  const CATALOGS = [
    { id: 7, fileUrl: "/uploads/franchise-catalogs/1c7199cd-3bd6-4c0b-b16c-9c4065e2ffa0.pdf" },
    { id: 42, fileUrl: "/uploads/franchise-catalogs/81ea0ed8-abed-47b0-b3e7-ccd8c70dc601.pdf" },
    { id: 99, fileUrl: "/uploads/franchise-catalogs/902ae47a-2126-41d3-9e65-24f33590df26.pdf" },
  ];

  it.each(EACH_ENV)(
    "[%s] each list 'View' anchor href = ${origin}/api/franchises/{id}/catalogs/{catalogId}/file",
    (env) => {
      mockLocation(env);
      const origin = ENVIRONMENTS[env].expectedOrigin;

      render(
        <ul data-testid="catalog-list">
          {CATALOGS.map((catalog) => (
            <li key={catalog.id}>
              <CatalogListViewLink selectedFranchiseId={FRANCHISE_ID} catalog={catalog} />
            </li>
          ))}
        </ul>
      );

      const list = screen.getByTestId("catalog-list");
      for (const catalog of CATALOGS) {
        const link = within(list).getByTestId(`catalog-view-${catalog.id}`);
        const href = link.getAttribute("href");

        expect(href).toBe(
          `${origin}/api/franchises/${FRANCHISE_ID}/catalogs/${catalog.id}/file`
        );
        // The id-scoped path carries the SPECIFIC catalog id — each link loads its own catalog.
        expect(href).toContain(`/catalogs/${catalog.id}/file`);
        expect(href).not.toContain("/uploads/");
        expect(link.getAttribute("target")).toBe("_blank");
      }
    }
  );
});
