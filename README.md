# EasyEats Vendor Portal

React 18 + TypeScript + Vite + Tailwind + React Router. This drop adds the skeleton: **auth, users and roles, and the role-aware side menu**. Dashboard and Orders are the earlier starter; other pages are "Coming soon" placeholders.

```
npm install
npm run dev      # http://localhost:5173
npm test         # vitest: password policy, permissions, mock auth rules
npm run build
```

## Mock data, API-ready
Every feature talks to an interface, never to mock data directly:

| Feature | Interface | Mock | Chosen in |
|---|---|---|---|
| Auth | `features/auth/authApi.ts` | `mockAuthApi.ts` | `features/auth/api.ts` |
| Menu badges | `features/navigation/navApi.ts` | same file | same file |

To go live: write an HTTP implementation of the interface, export it from `api.ts`, set `VITE_USE_MOCKS=false`. Pages do not change. The HTTP `authApi` is not written yet (it throws if mocks are off).

## Demo sign-ins (password `Password123!`)
| Email | What it shows |
|---|---|
| kagiso@pizzapalace.co.za | Franchise Owner, 3 stores, full menu |
| thabo@pizzapalace.co.za | Store Manager, 1 store, no Reports/Franchise |
| locked@example.com / suspended@example.com | Locked and inactive messages |
| expired@example.com | Password expired |
| nophone@example.com | Recovery "no verified phone" (cellphone not on file) |

Recovery by SMS: use phone `071 555 0192` (Thabo) or `082 555 0147` (Kagiso); the code is `123456`. `082 111 0001` simulates the SMS provider being down. Reset-password links are printed to the browser console (`/reset-password/demo-u1`).

## Roles and permissions
`features/auth/permissions.ts` is the single source. The side menu (`navigation/navConfig.ts`), route guards (`RequirePermission` in `App.tsx`) and inline `<Can>` all read from it. Hiding a link is not security; the real API must enforce the same rules.

- **Franchise Owner**: everything, all owned stores.
- **Store Manager**: only their store (FR-117). **The manager permission set is an assumption** (dashboard, orders, menu, view promotions, reviews, settings). It needs Product Owner confirmation.
- Support Agent lives in the Admin portal, not here.

## Auth rules implemented (mock side)
5 failed logins lock the account; "Remember me" 30 days, otherwise 30 min idle (kept alive while Orders is open, FR-137); generic responses on forgot-password and unknown phones; reset token 60 min, single use; password policy 12+ chars with upper, lower, digit, special; SMS code 6 digits, 5 min expiry, 60 s resend cooldown, 3 resends, 5 attempts then a 15 min lock; recovery session 15 min idle / 30 max.

## Known gaps
- Idle timeout is enforced in the browser only; the API must enforce it too.
- Support email/phone in `messages.ts` are placeholders.
- Session token is stored in web storage in the mock; a real API should use an HttpOnly cookie.
- Bundle is one 675 kB chunk; split routes with `React.lazy` later.
