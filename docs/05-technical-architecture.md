# 05 – Technical Architecture

## 1. Architecture overview

Product rules follow `docs/01-product/`. Reminder provider/scheduler/deployment and password-change session-revocation mechanics remain open; this document does not select them. Schema foundations implement account and record timezones, soft deletion, audit history, one-use auth tokens, and last-good FX-rate storage without choosing OQ-dependent behavior.

Use one Nuxt fullstack application. Nuxt renders the responsive UI and Nitro provides same-origin REST API handlers. Drizzle accesses PostgreSQL (Neon in production). There is no separate NestJS service in the MVP.

```mermaid
flowchart TD
  U[Desktop / Tablet / Phone Browser] --> N[Nuxt 4 App]
  N --> P[Nuxt Pages / Components]
  P --> F[useFetch / $fetch]
  F --> R[Nitro server/api handlers]
  R --> A[nuxt-auth-utils session check]
  A --> V[Zod validation]
  V --> S[Server services / business logic]
  S --> D[Drizzle ORM]
  D --> DB[(PostgreSQL / Neon)]
```

Nuxt automatically discovers files under `server/api` and exposes them as `/api` endpoints. The browser calls these endpoints through the same origin, so the MVP does not need a separate API host or CORS configuration.

## 2. Technology choices

| Concern | Choice | Notes |
|---|---|---|
| Fullstack framework | Nuxt 4.6+ / Vue 3 | One project for browser UI and server API |
| Language | TypeScript | Enable strictness where practical |
| Server/API | Nitro `server/api` | File-based handlers and Node server runtime |
| UI components | Nuxt UI v4 | Nuxt-native accessible components, theme tokens, dashboard layout; adoption is gated by prototype acceptance |
| Styling | Tailwind CSS v4 through Nuxt UI | CSS-first configuration via `@import "tailwindcss"` and `@import "@nuxt/ui"`; do not add a second Tailwind integration |
| Client data/state | `useFetch`, `useAsyncData`, `useState` | No Pinia by default |
| Validation | Zod | Validate input at the server boundary; share schemas where safe |
| Authentication | `nuxt-auth-utils` | Sealed cookie sessions, password hashing, `useUserSession()` |
| Database | PostgreSQL 17 (Neon in production) | Managed; Vercel has no persistent disk |
| ORM/migrations | Drizzle ORM + Drizzle Kit | SQL-like TypeScript queries and migrations |
| Postgres driver | `pg` via `drizzle-orm/node-postgres` | One TCP driver for Neon, Docker and CI; PGlite in unit tests |
| Tests | Vitest | Unit tests and server utility/API tests |

### Why these choices

- **Nuxt fullstack instead of Nuxt + NestJS:** one dev server, one package setup, same-origin cookies, no CORS, and fewer moving parts for a personal MVP. The server side still uses Node.js concepts and clear API/domain layers.
- **PostgreSQL (Neon) instead of SQLite:** the app deploys to Vercel, whose functions have no persistent disk and run as many instances. See ADR-010.
- **Drizzle instead of Prisma:** schema and queries stay close to SQL, which is useful for a learner who already has basic SQL knowledge.
- **No Pinia initially:** server state is handled by Nuxt data composables and auth state by `useUserSession()`. Add a global store only if the UI develops a real need.
- **Nuxt UI + Tailwind:** use Nuxt UI for accessible component behavior and theming, and Tailwind for responsive page composition and custom visual treatment. Avoid adding a second component framework.

## 3. Runtime and repository structure

Use a single repository and a single Nuxt application. Suggested structure (adapt to the generated Nuxt 4 conventions):

```text
my-renewals/
├── app/
│   ├── assets/
│   │   └── css/
│   ├── components/
│   │   ├── layout/
│   │   ├── dashboard/
│   │   ├── subscriptions/
│   │   ├── warranties/
│   │   └── shared/
│   ├── composables/
│   ├── layouts/
│   ├── middleware/
│   └── pages/
├── server/
│   ├── api/
│   │   ├── auth/
│   │   ├── subscriptions/
│   │   ├── warranties/
│   │   ├── dashboard/
│   │   └── upcoming/
│   ├── database/
│   │   ├── schema.ts
│   │   └── index.ts
│   ├── services/
│   └── utils/
├── shared/
│   ├── schemas/
│   └── types/
├── drizzle/              # checked-in SQL migrations
├── drizzle.config.ts
├── nuxt.config.ts
├── package.json
├── .env.example
└── docs/
```

Keep server-only imports inside `server/`. Do not import database clients, auth secrets, or server utilities into Vue components. Put only browser-safe schemas/types in `shared/`.

## 4. Server-side responsibilities

- `server/api/auth`: registration, login, logout, current user. Use `nuxt-auth-utils` helpers for password hashing and sealed sessions.
- `server/api/subscriptions`: CRUD and renew endpoint.
- `server/api/warranties`: CRUD.
- `server/api/dashboard`: summary aggregation.
- `server/api/upcoming`: upcoming/overdue aggregation.
- `server/api/account`: owner-scoped timezone, default-currency, and monthly-cap settings; cap conversion behavior remains gated by OQ-02/OQ-03.
- `server/database`: Drizzle client, schema, and migration configuration.
- `server/database/schema.ts`: users/account preferences, subscriptions, warranties, audit events, hashed auth tokens, and cached FX pairs. Keep the monthly cap on `users` only after its representation is approved; do not add expense or delivery tables while their OQs remain open.
- `server/services`: reusable business logic and query orchestration.
- `server/utils`: authenticated-user helpers, date helpers, money helpers, and API error helpers.

Keep route handlers thin: parse request, validate with Zod, resolve the session user, call a service, return a safe response. Do not put all business logic directly in route files.

FX and budget (Task 7): `server/services/exchange-rates.ts` fetches server-side only, never from the browser, and stores the last good rate. `server/services/budget.ts` computes the current month's totals with exact fractions (`server/utils/money.ts`) and rounds half-up only on the values it returns.

## 5. Frontend responsibilities

- Nuxt pages map to product routes.
- Feature components render forms, cards, tables, status indicators, and dialogs.
- Use `useFetch`/`useAsyncData` for page data and `$fetch` for mutations.
- Use `useUserSession()` for the current signed-in user.
- Route middleware is for user experience only; server handlers must independently enforce authentication and record ownership.
- Subscription and warranty due/purchase/end values use `YYYY-MM-DDTHH:mm:ss` local wall-clock text without an offset plus an IANA timezone override; null timezone falls back to the account timezone. Blank input time is stored as `00:00:00`.
- Keep all user-facing text centralized or organized consistently for future localization.
- Use Nuxt UI components for controls and Tailwind CSS v4 for responsive layout. Keep app-specific compositions in feature folders.

## 6. Authentication and security

- Use `nuxt-auth-utils` for sealed cookie sessions and password hashing helpers.
- Do not implement custom JWT handling or store auth tokens in localStorage.
- Set `NUXT_APP_SECRET` in production; use a randomly generated secret of at least 32 characters. Never commit it.
- Use the module's secure HTTP-only cookie defaults and review cookie behavior behind the production reverse proxy.
- Use `requireUserSession()` (or the documented server helper) in every protected API handler.
- Store only minimal user information in the session (user ID and safe display fields); do not store password hashes or full records in the cookie.
- Validate every request at the server boundary with Zod. Frontend validation is only for immediate UX.
- Scope every private database query by both record ID and authenticated user ID. Never trust `userId` from request body or query.
- Use generic login errors and rate-limit auth routes before exposing the app publicly.
- Because UI and API are same-origin, do not add permissive CORS. Review CSRF protection if deployment later introduces cross-site requests or separate domains.

## 7. API conventions

- Base path: `/api`.
- JSON request/response bodies.
- Subscription/warranty due, purchase, and end values are datetime with a record timezone override and account-timezone fallback; blank time means 00:00. Do not use the old date-only contract.
- API accepts monetary values as decimal strings and converts them exactly to 64-bit integer minor units (Postgres `bigint`, JS `bigint` in server code). API responses convert minor units back to decimal strings. Never pass amounts through floating-point arithmetic.
- Use pagination for list endpoints and cap page size.
- Use one consistent error response shape; do not expose stack traces or SQL errors.
- Derive user ID from the sealed session.

## 8. Database and money conventions

- Use Drizzle `pg-core` schema definitions and checked-in forward SQL migrations under `drizzle/`. CI applies them (`drizzle-kit migrate`, direct URL) before deploying; keep each migration backward compatible with the running code (expand → deploy → contract).
- The app connects with `DATABASE_URL` (Neon pooled URL) through a small `pg` pool attached with `attachDatabasePool` from `@vercel/functions`.
- Instants are `timestamptz`; wall-clock fields (due dates, purchase dates) stay `text` `YYYY-MM-DDTHH:mm:ss` with a CHECK. Check-then-write flows lock the row (`SELECT … FOR UPDATE`) or use one conditional `UPDATE … RETURNING`.
- Store money as 64-bit integer minor units (`bigint`, read as JS `bigint`) plus an ISO 4217 currency code; derive allowed fraction digits from `Intl.NumberFormat` and reject input precision beyond the currency's minor-unit precision. Format through an exact decimal string.
- Convert subscription costs to account default currency using `fawazahmed0/exchange-api`; `fx_rates` stores a decimal rate string and observation time per pair. Cap conversion, yearly/FX rounding, record snapshot/live behavior, and no-cache behavior remain open.
- Production backups: Neon point-in-time restore; `pg_dump` for an extra copy (see README).

## 9. Date utilities

Create domain helpers in `server/utils/` for:

- `addBillingInterval(localDateTime, cycle)` with month-end clamping.
- `calculateRenewalDate(currentDueDate, renewedAt, cycle)` using local wall-clock values in the same record timezone.
- `calculateMonthlyEquivalent(amountMinor, cycle, currency)` returning an exact numerator/denominator; yearly values are divided by 12 without choosing OQ-04 rounding/display policy.
- `getSubscriptionDueState(dueAt, reminderDays, now, timeZone)` implements accepted BR-07 using local calendar dates: overdue before today, due today on today, upcoming after today through the inclusive `reminderDays` boundary, and `null` outside those states. With `reminderDays=0`, only overdue and due-today states are returned.
- `getWarrantyState(warrantyEndsAt, now, timeZone)` implements accepted BR-08 using local calendar dates and the inclusive 30-day expiring-soon window.
- `isRestoreEligible(deletedAt, now)` with the approved seven-day boundary.
- `parseDecimalToMinorUnits` and `formatCurrencyMinor` without float conversion.

Use local calendar arithmetic for business datetimes and IANA timezone conversion for date-based states. Lifecycle, audit, auth-token, and FX observation times are `timestamptz` instants. Do not assume the old date-only contract.
These local state helpers use the record timezone, falling back to the account timezone at the call site. They do not schedule reminder delivery. In-app reminders (`server/services/reminders.ts`) are computed when read under OQ-08: due date in the record timezone minus `reminderDays`, at 00:00 in the account timezone, stepped back one day at a time until it is before the due instant. There is no scheduler and no stored delivery state, so nothing is reported as sent and nothing is sent twice.

## 10. Data flow

Example: creating a subscription.

1. User submits a form in Nuxt.
2. Frontend performs immediate UX validation.
3. `$fetch` sends `POST /api/subscriptions` to the same origin with the session cookie automatically attached by the browser.
4. Nitro handler resolves the current user session.
5. Zod validates the request body.
6. Server service applies business rules and sets `userId` from the session.
7. Drizzle writes to PostgreSQL.
8. API returns the created record without private fields.
9. Frontend refreshes list/dashboard data.

## 11. Deployment boundary

The app requires a running Nuxt Node server because authentication and server API routes are used. Do not deploy as a static `nuxt generate` site. Production runs on Vercel (Nitro `vercel` preset) with Neon PostgreSQL, and needs `DATABASE_URL` and `NUXT_APP_SECRET`. GitHub Actions run checks, migrate, and deploy; each pull request gets its own Neon branch and preview (README, Deployment). Background email uses `event.waitUntil`, wired to Vercel's `waitUntil` by `server/plugins/vercel-wait-until.ts`.

## 12. Architecture decisions

| ID | Decision | Status |
|---|---|---|
| ADR-001 | Build responsive web, not separate native apps | Accepted for MVP |
| ADR-002 | Use one Nuxt fullstack app with Nitro API routes; no separate NestJS service in MVP | Accepted for MVP |
| ADR-003 | Use SQLite + Drizzle + better-sqlite3 | Superseded by ADR-010 |
| ADR-004 | Use nuxt-auth-utils sealed cookie sessions; no custom JWT implementation | Accepted for MVP |
| ADR-005 | In-app/email/push reminders at account-local 00:00 using `reminderDays`; provider/scheduler/retry design unresolved | In-app implemented (computed on read); email/push provider/scheduler deferred |
| ADR-006 | Default-currency conversion via `fawazahmed0/exchange-api`, last-good-rate fallback, visible provenance | Product behavior accepted; rounding/no-cache detail open |
| ADR-007 | Use Nuxt data composables; no Pinia unless needed | Accepted for MVP |
| ADR-008 | Extract to NestJS only as a later learning/scaling exercise | Deferred |
| ADR-009 | Nuxt UI v4 is prototype-approved only; production use requires scorecard and human approval | Prototype approved; production decision open |
| ADR-010 | PostgreSQL only (Neon on Vercel, Docker locally, PGlite in tests) with `pg` + Drizzle; GitHub Actions migrates and deploys | Accepted |
