# src/design — the redesigned portal screens

Everything for the new design lives in this folder. The rest of `src/` is the existing portal and keeps its structure.

## Where things are
- `components/`, `features/`, `lib/`, `styles/` — the new screens (TypeScript). Styles are scoped to `.ee-design`, so the old pages are not affected.
- `integration/` — the only code that knows about the portal: sign-in bridge (`DesignProviders`), shell + sidebar (`DesignShell`), route elements (`DesignPages`), URL mapping (`routes.ts`).
- `integration/live/<feature>.ts` — real API calls for each feature. Empty stubs are ready to fill in.
- `integration/needs.ts` — every endpoint the design needs, with what the backend already has.

## What is connected to their backend
Dashboard (5 calls), Transactions, Users, Reviews, Support cases, nav counts, Promotions (list, create, edit, deactivate, menu categories),
Franchise (list, details, edit, hours, documents, apply or reapply, banks), Menu (load, save/delete item, availability, add category, catalog upload and delete, CSV import), Settings (name, email, cellphone, password, check password, store phone shown read only), Payments (payouts, invoices, banking, change cycle),
Sign-in, forgot/reset password, SMS account recovery (with the new email confirmed), invite activation (staff and owners) and the first-login password change, the public restaurant registration (owner email and phone codes, every supporting document), support form, terms version. Each lives in `integration/live/<feature>.ts`.
Needs checking against the real backend: the sales role name (`STORESALES`), and the field names in `live/*.ts` were taken from their pages, not from live responses.
Still with the overlay because their backend has no call: promotion images, per-promotion analytics and codes, option-group edits, item images, franchise picture, store language, pending email and cancel, security dates, device sessions, the four reports, support lookup by key.
Their old versions of reset password, activation and change password stay at `/legacy/...` for reference.

## The "API needed" overlay
Screens that still have calls the backend does not have get a dashed amber outline and an "API needed · N" tag. Click it to see `METHOD path — purpose`. Calls their backend already has but the code does not call yet are not counted there: they sit in a folded note, and a screen with only those shows a grey "Sample data" tag.
To connect a feature: export the method from `integration/live/<feature>.ts` (`export const live: Partial<XApi> = { list, ... }`).
The method stops being mocked and leaves the overlay list. When all methods of a feature are live, the overlay disappears by itself.
`VITE_HIDE_API_NEEDED=true` hides every overlay (demos). `orders` list/accept/decline/ready/complete are already live.

## Roles
STOREOWNER→owner, STOREMANAGER→manager, STORESALES→sales (name assumed, confirm with backend), ADMINISTRATOR→admin.

## Old screens
Still reachable at `/dashboard/legacy/<page>` until the new ones are connected.

## Public site and sign-in
`/`, `/login`, `/forgot-password`, `/recover`, `/about`, `/privacy`, `/become-a-member` and `/support` are our pages (`integration/DesignPublic.tsx`).
Our sign-in form calls their `login()`, so their AuthContext still signs people in. Connected: sign-in, forgot/reset password, support form (`/api/v1/enquiries`), terms version.
Still on samples (overlay): phone recovery, reset-link check, support resolve, and the registration submit (`/api/franchises/public-register` needs the payload mapped).
Account emails land on our pages: `/reset-password`, `/activate`, `/manager/activate`, `/owners/activate`, `/change-password`. Their old pages: `/legacy/home|about|membership|support|activate|reset-password|change-password`. Also kept: `/terms-and-conditions`, `/popia`.

## Demo build (Netlify preview, no backend)
`VITE_DEMO=true` answers API calls with sample data. Any password works; an email containing `sales`, `manager` or `admin` picks that role.
`?demo=sales` on any URL starts signed in. Never set it on a real environment.

## Checks
`npm run typecheck:design`, `npx vitest run`.
