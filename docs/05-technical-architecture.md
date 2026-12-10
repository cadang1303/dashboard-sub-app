# 05 – Technical Architecture

## 1. Architecture overview

Product rules follow `docs/01-product/`. Reminder provider/scheduler/deployment and password-change session-revocation mechanics remain open; this document does not select them.

Use one Nuxt fullstack application. Nuxt renders the responsive UI and Nitro provides same-origin REST API handlers. Drizzle accesses a local SQLite database. There is no separate NestJS service in the MVP.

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
  D --> DB[(SQLite file)]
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
| Database | SQLite | File-based, no database server to manage |
| ORM/migrations | Drizzle ORM + Drizzle Kit | SQL-like TypeScript queries and migrations |
| SQLite driver | `better-sqlite3` | Supported by Drizzle; avoid relying on Node's still-RC `node:sqlite` API |
| Tests | Vitest | Unit tests and server utility/API tests |

### Why these choices

- **Nuxt fullstack instead of Nuxt + NestJS:** one dev server, one package setup, same-origin cookies, no CORS, and fewer moving parts for a personal MVP. The server side still uses Node.js concepts and clear API/domain layers.
- **SQLite instead of PostgreSQL:** no database daemon or Docker container is required. It fits a low-write personal app deployed as one server instance.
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
│   │   ├── schema/
│   │   ├── migrations/
│   │   └── index.ts
│   ├── services/
│   └── utils/
├── shared/
│   ├── schemas/
│   └── types/
├── data/                 # local SQLite file; gitignored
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
- `server/services`: reusable business logic and query orchestration.
- `server/utils`: authenticated-user helpers, date helpers, money helpers, and API error helpers.

Keep route handlers thin: parse request, validate with Zod, resolve the session user, call a service, return a safe response. Do not put all business logic directly in route files.

## 5. Frontend responsibilities

- Nuxt pages map to product routes.
- Feature components render forms, cards, tables, status indicators, and dialogs.
- Use `useFetch`/`useAsyncData` for page data and `$fetch` for mutations.
- Use `useUserSession()` for the current signed-in user.
- Route middleware is for user experience only; server handlers must independently enforce authentication and record ownership.
- Subscription and warranty due/purchase/end values include time and a timezone override, falling back to account timezone; blank time means 00:00. Exact serialization/storage format remains an implementation detail.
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
- API accepts monetary values as decimal strings and converts them to integer minor units before storing. API responses convert minor units back to decimal strings.
- Use pagination for list endpoints and cap page size.
- Use one consistent error response shape; do not expose stack traces or SQL errors.
- Derive user ID from the sealed session.

## 8. Database and money conventions

- Use Drizzle SQLite schema definitions and checked-in SQL migrations.
- Enable and verify SQLite foreign-key enforcement.
- Keep the database file in a persistent writable directory configured through environment/runtime config; do not write it into a disposable build directory.
- Use `better-sqlite3` with the Drizzle SQLite dialect. Do not use experimental `node:sqlite` for the MVP.
- Store money as integer minor units plus an ISO 4217 currency code. Determine allowed fraction digits from `Intl.NumberFormat`; validate input precision before conversion.
- Convert subscription costs to account default currency using `fawazahmed0/exchange-api`; retain the last good rate/time and show original amount, rate, and time. Cap conversion, yearly/FX rounding, and no-cache behavior remain open.
- Enable a suitable SQLite journal mode only after testing it on the target filesystem. Back up the database regularly and test restore.

## 9. Date utilities

Create dedicated tested helpers for:

- `addBillingInterval(date, cycle)`
- `calculateRenewalDate(currentDueDate, renewedAt, cycle)`
- `calculateMonthlyEquivalent(amountMinor, cycle, currency)`
- `getSubscriptionDueState(date, reminderDays, today)`
- `getWarrantyState(warrantyEndsAt, today)`

Use calendar-aware arithmetic for the approved datetime/timezone rules; blank time means 00:00. Do not assume the old date-only contract.

## 10. Data flow

Example: creating a subscription.

1. User submits a form in Nuxt.
2. Frontend performs immediate UX validation.
3. `$fetch` sends `POST /api/subscriptions` to the same origin with the session cookie automatically attached by the browser.
4. Nitro handler resolves the current user session.
5. Zod validates the request body.
6. Server service applies business rules and sets `userId` from the session.
7. Drizzle writes to SQLite.
8. API returns the created record without private fields.
9. Frontend refreshes list/dashboard data.

## 11. Deployment boundary

The app requires a running Nuxt Node server because authentication and server API routes are used. Do not deploy as a static `nuxt generate` site. Production must provide a persistent disk path for the SQLite database and `NUXT_APP_SECRET`. Keep deployment/CI work outside the initial feature milestones unless explicitly approved.

SQLite MVP deployment must remain a single application instance using one persistent database file. Before running multiple app instances, evaluate PostgreSQL or another server database.

## 12. Architecture decisions

| ID | Decision | Status |
|---|---|---|
| ADR-001 | Build responsive web, not separate native apps | Accepted for MVP |
| ADR-002 | Use one Nuxt fullstack app with Nitro API routes; no separate NestJS service in MVP | Accepted for MVP |
| ADR-003 | Use SQLite + Drizzle + better-sqlite3 | Accepted for MVP |
| ADR-004 | Use nuxt-auth-utils sealed cookie sessions; no custom JWT implementation | Accepted for MVP |
| ADR-005 | In-app/email/push reminders at account-local 00:00 using `reminderDays`; provider/scheduler/retry design unresolved | Product behavior accepted; implementation open |
| ADR-006 | Default-currency conversion via `fawazahmed0/exchange-api`, last-good-rate fallback, visible provenance | Product behavior accepted; rounding/no-cache detail open |
| ADR-007 | Use Nuxt data composables; no Pinia unless needed | Accepted for MVP |
| ADR-008 | Extract to NestJS/PostgreSQL only as a later learning/scaling exercise | Deferred |
| ADR-009 | Nuxt UI v4 is prototype-approved only; production use requires scorecard and human approval | Prototype approved; production decision open |
