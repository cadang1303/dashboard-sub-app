# 07 – API Contract

## 1. API overview

Product source of truth is `docs/01-product/`. The date-only, grouped-currency, authenticated-registration, and hard-delete examples below are superseded. Exact endpoint paths for new auth, restore/history, notification, and budget operations remain open where product docs do not specify them.

The API is implemented inside the Nuxt application using Nitro files under `server/api`. A file such as `server/api/subscriptions/index.get.ts` is exposed as `GET /api/subscriptions`. The browser and API share the same origin; use cookie credentials and do not configure a separate API host for the MVP.

- Base path: `/api`.
- Content type: JSON.
- Authentication: sealed HTTP-only session cookie managed by `nuxt-auth-utils`; no JWT bearer token in localStorage.
- Subscription/warranty values include datetime and record timezone override, falling back to account timezone; blank time means 00:00. Exact wire serialization remains to be finalized.
- Money amounts in request/response bodies: decimal strings; database stores integer minor units.
- Do not accept `userId` from request bodies or query parameters as an authorization source.
- All private endpoints derive user ID from the authenticated session.

## 2. Common response conventions

Successful single-record response:

```json
{
  "data": {
    "id": "uuid",
    "name": "Example"
  }
}
```

Successful paginated response:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "totalItems": 0,
    "totalPages": 0
  }
}
```

Error response:

```json
{
  "statusCode": 400,
  "code": "VALIDATION_ERROR",
  "message": "Request validation failed",
  "details": []
}
```

Use appropriate HTTP status codes: 200, 201, 204, 400, 401, 403, 404, 409, and 500. Avoid exposing stack traces or internal SQL/database details.

## 3. Authentication endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Create account and route the user to Login, not an authenticated session |
| POST | `/auth/login` | Public | Authenticate and set sealed session cookie |
| POST | `/auth/logout` | Session | Clear session cookie |
| GET | `/auth/me` | Session | Get current user |

Verification, password-reset, and change-password operations are required by product scope, but endpoint paths and token/session implementation are not defined here.

### Register request

```json
{
  "email": "person@example.com",
  "password": "a-strong-password"
}
```

Validation: valid email, normalized case-insensitively; password is at least 8 characters with uppercase, lowercase, and digit; new and already-registered emails both get `201 { data: { message } }` (no account enumeration); the owner of a taken email is notified by mail instead. Hash passwords using the auth utility before persistence. Verification/reset tokens expire after 15 minutes and may be delivered later; change password revokes every active session. New auth endpoint paths and revocation mechanics are not specified here.

### Login request

```json
{
  "email": "person@example.com",
  "password": "a-strong-password"
}
```

Return a generic invalid-credentials response on failure. On success, create the sealed session using `nuxt-auth-utils`.

### Current user response

```json
{
  "data": {
    "id": "uuid",
    "email": "person@example.com",
    "timezone": "Asia/Ho_Chi_Minh",
    "defaultCurrency": "VND"
  }
}
```

Never include `passwordHash`.

### Implemented behavior (Task 4)

**Email and password (added 2026-12-10, sent through Resend):**
- `POST /api/auth/verify-email` `{token}` → 204. `POST /api/auth/verify-email/resend` (session) → `{data:{sent}}`; `sent:false` when already verified or within the 60 s cooldown; 502 `MAIL_FAILED` if the provider fails.
- `POST /api/auth/forgot-password` `{email}` → always 202 with the same message, and the mail is sent in the background, so neither the reply nor its timing reveals whether the account exists.
- `POST /api/auth/reset-password` `{token, password}` → 204. It does not revoke other sessions (UX spec).
- `POST /api/auth/change-password` (session) `{currentPassword, newPassword}` → 204. Wrong current password → 400 `VALIDATION_ERROR` on `currentPassword`. Bumps `users.session_version`; every request checks the sealed `secure.sessionVersion`, so all sessions, the caller's included, get 401 and their cookie is cleared.
- Tokens: 32 random bytes, only the SHA-256 hash is stored in `auth_tokens`. They expire after 15 minutes, are single-use, and a new token supersedes older unused ones of the same type. Invalid, expired, used or wrong-type tokens all return 400 `TOKEN_INVALID`.
- Registration sends a verification email; a delivery failure is logged and does not fail registration. Verification does not gate access (UX still Pending). `/api/auth/me` includes `emailVerified`.

- `POST /api/auth/register` → `201 { data: { message } }` for both new and already-registered emails (no account enumeration; a taken email gets an informational "account exists" mail linking to `/forgot-password` instead; it issues no token, so pending reset links stay valid), no session; `400 VALIDATION_ERROR`. Email is stored trimmed and lowercased.
- `POST /api/auth/login` → `200 { data: PublicUser }` and replaces the sealed session; `401 INVALID_CREDENTIALS` with the same message for unknown email and wrong password. Login does not re-check the password policy.
- `POST /api/auth/logout` → `204`, clears the cookie; `401` without a session.
- `GET /api/auth/me` → `200 { data: PublicUser }`; `401` without a session or when the account no longer exists.
- Passwords are limited to 256 characters to bound hashing cost.
- Session cookie: `nuxt-auth-session`, `HttpOnly; Secure; SameSite=Lax`, sealed with `NUXT_APP_SECRET` (required in production). Logout clears the cookie only; server-side revocation of copied cookies is part of the open session-revocation decision.
- Errors use Nitro's shape: `{ statusCode, message, data: { code, details? } }`, so `code`/`details` sit under `data` rather than at the top level as in §2.

## 4. Subscription endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/subscriptions` | List subscriptions |
| POST | `/subscriptions` | Create subscription |
| GET | `/subscriptions/:id` | Get one subscription |
| PATCH | `/subscriptions/:id` | Update subscription |
| DELETE | `/subscriptions/:id` | Soft-delete subscription; restore window is 7 days |
| POST | `/subscriptions/:id/renew` | Mark as renewed |

List requests support pagination, name search, filters for name/price/due-date/start-date ranges, and safe sorting. Exact filter parameter names remain an implementation detail. Example legacy query:

```text
?page=1&limit=20&search=music&status=ACTIVE&sortBy=nextBillingDate&sortOrder=asc
```

Only support documented sort fields; validate and cap page size (for example, maximum 100).

### Create/update body

```json
{
  "name": "Music Service",
  "provider": "Example Provider",
  "category": "Entertainment",
  "amount": "59000",
  "currency": "VND",
  "billingCycle": "MONTHLY",
  "nextBillingDate": "<due datetime>",
  "startedAt": "<optional start date/datetime>",
  "timezone": "<optional IANA timezone override>",
  "status": "ACTIVE",
  "reminderDays": 7,
  "notes": "Family plan"
}
```

For PATCH, all fields are optional, but supplied fields must be validated. Never allow the client to set `id`, `userId`, `createdAt`, `updatedAt`, or `amountMinor`.

### Renew request

```json
{
  "renewedAt": "2026-12-08"
}
```

`renewedAt` is optional; default to the user's local current date. Only ACTIVE subscriptions can be renewed. Response returns the updated subscription and its new `nextBillingDate`.

### Implemented behavior (Task 5)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/subscriptions` | Owner-scoped, paginated `{ data, meta }`. Excludes soft-deleted rows unless `deleted=true`. |
| POST | `/api/subscriptions` | `201 { data }`. Defaults: `status=ACTIVE`, `reminderDays=7`. |
| GET | `/api/subscriptions/:id` | Includes soft-deleted rows (read-only after the restore window). |
| PATCH | `/api/subscriptions/:id` | Only supplied fields change. `409 RECORD_DELETED` for a deleted row. |
| DELETE | `/api/subscriptions/:id` | Soft delete: sets `deletedAt`. Rows are never hard-deleted. |
| POST | `/api/subscriptions/:id/renew` | Optional `{ renewedAt: "YYYY-MM-DDTHH:mm:ss" }`, defaults to now in the record timezone. `409 NOT_ACTIVE` unless ACTIVE. |
| POST | `/api/subscriptions/:id/restore` | Within 7 days of `deletedAt`. Otherwise `409 RESTORE_WINDOW_EXPIRED`; `409 NOT_DELETED` if not deleted. |
| GET | `/api/subscriptions/:id/history` | Audit events, newest first: `CREATE`, `UPDATE`, `RENEW`, `DELETE`, `RESTORE`, each with before/after snapshots. |

- Another owner's id returns `404 NOT_FOUND`, the same as a missing id. Unknown body keys such as `userId` are ignored.
- List query: `page`, `limit` (max 100, default 20), `search` (name contains), `status`, `deleted`, `currency` + `amountMin`/`amountMax` (a price range needs `currency` and compares within that currency only), `dueFrom`/`dueTo` (on `nextBillingDate`), `startFrom`/`startTo` (on `startedAt`), `sortBy` = `nextBillingDate` | `name` | `createdAt`, `sortOrder`. Date ranges compare stored wall-clock text.
- Each response item adds `deletedAt`, `restorableUntil` (null when not restorable) and ISO `createdAt`/`updatedAt`. `amount` is a decimal string.
- Validation: amount precision must fit the currency, including when only `currency` changes. `startedAt` cannot be later than now in the record timezone. `timezone` must be an IANA id (empty means use the account timezone).
- Length limits (name/provider/category 100, notes 1000) are technical bounds until OQ-06 closes.

## 5. Warranty endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/warranties` | List warranties |
| POST | `/warranties` | Create warranty |
| GET | `/warranties/:id` | Get one warranty |
| PATCH | `/warranties/:id` | Update warranty |
| DELETE | `/warranties/:id` | Soft-delete warranty; restore window is 7 days |

Query parameters may include:

```text
?page=1&limit=20&search=laptop&state=EXPIRING_SOON&sortBy=warrantyEndsAt&sortOrder=asc
```

### Create/update body

```json
{
  "name": "Laptop",
  "brand": "Example Brand",
  "model": "Model X",
  "category": "<approved category>",
  "purchaseDate": "<purchase datetime>",
  "warrantyEndsAt": "<warranty-end datetime>",
  "timezone": "<optional IANA timezone override>",
  "purchasePrice": "25000000",
  "currency": "VND",
  "seller": "Example Store",
  "serialNumber": "DEV-SERIAL-001",
  "notes": "Development sample"
}
```

### Implemented behavior (Task 6)

- `GET/POST /api/warranties`, `GET/PATCH/DELETE /api/warranties/:id`, `POST /api/warranties/:id/restore` and `GET /api/warranties/:id/history` behave like their subscription counterparts: owner-scoped with 404 for another owner, soft delete, 7-day restore, read-only after the window, and audit history. There is no renew.
- Response items include a derived `state` (`UNDER_WARRANTY` | `EXPIRING_SOON` | `EXPIRES_TODAY` | `EXPIRED`) computed from the end date in the record timezone, falling back to the account timezone. `deletedAt` is independent, so a deleted warranty keeps its state.
- Validation on the merged record (create and PATCH): `purchaseDate` not later than now in the record timezone; `warrantyEndsAt ≥ purchaseDate`; `purchasePrice` (non-negative decimal, or `""`/`null` to clear) requires `currency` and must fit its precision. `name` and `category` are required (category is free text).
- List query: `page`, `limit`, `search`, `deleted`, `currency` + `priceMin`/`priceMax`, `endFrom`/`endTo`, `purchaseFrom`/`purchaseTo`, `sortBy` = `warrantyEndsAt` | `name` | `createdAt`, `sortOrder`. The `state` filter in the example above is not implemented, because the page spec does not list it and state depends on each record's timezone. Upcoming lists expiring and expired warranties.

## 5a. Account, FX and budget (Task 7)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/account` | `{ id, email, timezone, defaultCurrency, monthlyCap }`; `monthlyCap` is a decimal string in `defaultCurrency`, or null. |
| PATCH | `/api/account` | Optional `timezone` (IANA), `defaultCurrency`, `monthlyCap` (positive decimal, or `""`/null to remove). Changing the currency without `monthlyCap` converts the cap with the latest stored rate, rounded half-up (OQ-03). With no rate stored → `409 NO_RATE`. |
| GET | `/api/budget` | Current calendar month in the account timezone. Returns `recurringTotal` (ACTIVE subscriptions, yearly ÷ 12, no proration), `expenseTotal` (expenses whose `spentAt` falls in the month), `total`, `cap`, `remaining`, `overage`, `status` (`NO_CAP` / `UNDER` / `AT` / `OVER`), `missingRates` (currencies left out because no rate was ever stored) and `rates` (`from`, `to`, rate, `observedAt`). |
| POST | `/api/budget/preview` | `{ kind, id?, amount, currency, billingCycle?, status?, spentAt? }` → `{ before, after, reachesCap }`. When editing, the record's current contribution is replaced rather than added again. The warning is advisory; saving is never blocked. |

FX: rates come from fawazahmed0/exchange-api (primary jsDelivr host, then the fallback host) with the account currency as base, and are stored in `fx_rates`. They refresh when a needed rate is missing or older than 12 h; after a failure there are no retries for 10 min. If the provider fails, the last stored rate is used (OQ-06). There are no per-record snapshots (OQ-10). Values stay exact and are rounded half-up once per displayed value (OQ-04).

## 6. Dashboard and Upcoming

| Method | Path | Description |
|---|---|---|
| GET | `/dashboard/summary` | Summary counts, monthly equivalent in account default currency with conversion provenance, upcoming preview |
| GET | `/upcoming` | Upcoming/overdue subscription and warranty items |

Dashboard response must use account default currency and disclose original amount, rate, and rate time for converted values; use the last good saved rate when the provider is unavailable. Exact response fields remain to align with shared frontend types.

### Implemented behavior (Task 8)

- Both endpoints require a session and only read the caller's non-deleted records. DTOs: `DashboardSummaryDto` and `UpcomingDto` in `shared/types/domain.ts`.
- `GET /api/dashboard/summary` returns `budget` (the same shape as `GET /api/budget`), `activeSubscriptions`, `warrantiesExpiringSoon`, `dueToday`, `preview` (at most 3 items, no expired warranties), `previewTotal` (the client shows "Xem tất cả" when it is > 3), `categories` (the monthly cost converted to the account currency for each category; an empty category is labelled "Chưa phân nhóm"; with a percentage) and `activity` (the latest 6 audit events).
- `GET /api/upcoming` returns the sections `overdue`, `dueToday`, `upcoming`, `warrantiesExpiring` and `warrantiesExpired`. Only ACTIVE subscriptions are included. Items sort by instant ascending, then price descending; expired warranties sort newest first. Each item carries `converted {amount, currency, rate, observedAt}`, or `null` when no saved rate exists.

Both record types use `DELETED`, may be restored for 7 days, and retain history indefinitely. History includes before/after values, actor, timestamp, status changes, renewal, delete, and restore. Exact restore/history endpoint paths remain open. Renewal is an audit event, not a separate renewal-transaction record.

Account settings must support reading and updating the owner's timezone, default currency, and monthly cap. This document does not freeze the endpoint path or settings DTO. The cap uses the default currency; its period and conversion/rounding rules remain open under OQ-02/OQ-03.

Reminder behavior uses `reminderDays` and in-app/email/push at 00:00 account timezone; `reminderDays=0` must precede the due datetime (for due time 00:00, send the previous local day). Provider/scheduler, retry/deduplication, deployment design, and the account-versus-record timezone interaction under OQ-08 remain open. One monthly cap in account currency includes ACTIVE subscriptions and one-time expenses; warn before save but allow it, then show overage. Expense fields/lifecycle and cap/FX rounding remain open.

### Implemented behavior (Task 9)

- `GET /api/notifications` returns `{ data: ReminderDto[] }`, a list of in-app reminders computed when read. It includes the caller's ACTIVE, non-deleted subscriptions whose reminder time (OQ-08) has passed, until they are renewed. Items are sorted by due instant and carry `remindAt`, `dueAt` and `overdue`. There is no read/dismiss state and no email or push; the dashboard shows the list as an alert.
- Expenses (OQ-01): `GET/POST /api/expenses` (query `page`, `limit`, `search`, `deleted`, `month=YYYY-MM`; sorted newest `spentAt` first), `GET/PATCH/DELETE /api/expenses/:id`, `POST /api/expenses/:id/restore` and `GET /api/expenses/:id/history`. Body: `name`, `amount` (> 0), `currency`, `spentAt` (not in the future), `timezone?` and `notes?`. They follow the same owner-scoped 404, 409 `RECORD_DELETED` / `NOT_DELETED` / `RESTORE_WINDOW_EXPIRED` and audit rules as warranties. The UI calls `POST /api/budget/preview` with `kind: 'expense'` before saving.

## 7. Authorization requirements

- All subscription and warranty endpoints require an authenticated session.
- Query by both record ID and authenticated user ID, or fetch and explicitly verify ownership before mutation.
- Return 404 for a record outside the user's scope to avoid confirming that another user's record exists.
- Never trust a user ID supplied by the browser.

## 8. API implementation checklist

- Use `defineEventHandler` for Nitro handlers.
- Validate body, query, and route parameters with Zod.
- Use `requireUserSession` or the approved session helper on protected endpoints.
- Normalize email and currency.
- Validate date format and logical date ordering.
- Validate enum values and money precision by currency.
- Implement pagination and safe sorting.
- Standardize errors and map known database conflicts to safe HTTP responses.
- Add tests for unauthenticated access and cross-account access.
