# src/design — the redesigned portal screens

Everything for the new design lives in this folder. The rest of `src/` is the existing portal and keeps its structure.

## Where things are
- `components/`, `features/`, `lib/`, `styles/` — the new screens (TypeScript). Styles are scoped to `.ee-design`, so the old pages are not affected.
- `integration/` — the only code that knows about the portal: sign-in bridge (`DesignProviders`), shell + sidebar (`DesignShell`), route elements (`DesignPages`), URL mapping (`routes.ts`).
- `integration/live/<feature>.ts` — real API calls for each feature. Empty stubs are ready to fill in.
- `integration/needs.ts` — every endpoint the design needs, with what the backend already has.

## The "API needed" overlay
Screens still on sample data get a dashed amber outline and an "API needed · N" tag. Click it to see `METHOD path — purpose`.
To connect a feature: export the method from `integration/live/<feature>.ts` (`export const live: Partial<XApi> = { list, ... }`).
The method stops being mocked and leaves the overlay list. When all methods of a feature are live, the overlay disappears by itself.
`VITE_HIDE_API_NEEDED=true` hides every overlay (demos). `orders` list/accept/decline/ready/complete are already live.

## Roles
STOREOWNER→owner, STOREMANAGER→manager, STORESALES→sales (name assumed, confirm with backend), ADMINISTRATOR→admin.

## Old screens
Still reachable at `/dashboard/legacy/<page>` until the new ones are connected.

## Not routed yet
Login, public website, become-a-member and our support pages are copied here but the portal's own are still used.

## Checks
`npm run typecheck:design`, `npx vitest run`.
