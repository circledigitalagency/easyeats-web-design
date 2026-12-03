import { getBaseURL } from "./api";

// Resolve the browser-navigable URL for a franchise catalog file.
//
// The "View current catalog" / per-catalog "View" links are plain top-level
// browser navigations (`<a target="_blank">`), so they cannot carry the portal's
// Authorization header. Earlier this prepended the backend origin to the stored
// relative `/uploads/franchise-catalogs/**` path — but `/uploads/**` is not
// reachable from the portal origin in the HTTPS-proxy (returns the SPA home page)
// or local-HTTP (connection refused) environments, which is the bug.
//
// The fix routes catalog viewing through the ALREADY-PROXIED `/api/**` path,
// which the shared client (`getBaseURL()`) resolves correctly in every
// environment (local HTTP, IP-based HTTP, HTTPS reverse proxy). The backend
// serves these files publicly under:
//   GET /api/franchises/{franchiseId}/catalog/active/file   (active catalog)
//   GET /api/franchises/{franchiseId}/catalogs/{catalogId}/file  (specific catalog)
//
// Absolute `http(s)://` fileUrls are passed through unchanged (preservation
// clause 3.1), and an empty/falsey fileUrl still yields "#".
export const getCatalogUrl = (fileUrl, options = {}) => {
  if (!fileUrl) return "#";

  // Absolute URLs are served from their own origin — never rewritten (3.1).
  if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
    return fileUrl;
  }

  const { franchiseId, catalogId } = options;

  // Relative `/uploads/franchise-catalogs/**` paths are not reachable from the
  // portal origin; target the proxied `/api/**` catalog-file endpoint instead.
  if (franchiseId != null && catalogId != null) {
    return `${getBaseURL()}/api/franchises/${franchiseId}/catalogs/${catalogId}/file`;
  }

  if (franchiseId != null) {
    return `${getBaseURL()}/api/franchises/${franchiseId}/catalog/active/file`;
  }

  // Defensive fallback: without an id we cannot build the proxied path. Return
  // "#" rather than a known-unreachable `/uploads/**` URL.
  return "#";
};
