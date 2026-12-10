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

Validation: valid email, normalized case-insensitively; password is at least 8 characters with uppercase, lowercase, and digit; duplicate email returns 409. Hash passwords using the auth utility before persistence. Verification/reset tokens expire after 15 minutes and may be delivered later; change password revokes every active session. New auth endpoint paths and revocation mechanics are not specified here.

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

## 6. Dashboard and Upcoming

| Method | Path | Description |
|---|---|---|
| GET | `/dashboard/summary` | Summary counts, monthly equivalent in account default currency with conversion provenance, upcoming preview |
| GET | `/upcoming` | Upcoming/overdue subscription and warranty items |

Dashboard response must use account default currency and disclose original amount, rate, and rate time for converted values; use the last good saved rate when the provider is unavailable. Exact response fields remain to align with shared frontend types.

Both record types use `DELETED`, may be restored for 7 days, and retain history indefinitely. History includes before/after values, actor, timestamp, status changes, renewal, delete, and restore. Exact restore/history endpoint paths remain open. Renewal is an audit event, not a separate renewal-transaction record.

Account settings must support reading and updating the owner's timezone, default currency, and monthly cap. This document does not freeze the endpoint path or settings DTO. The cap uses the default currency; its period and conversion/rounding rules remain open under OQ-02/OQ-03.

Reminder behavior uses `reminderDays` and in-app/email/push at 00:00 account timezone; `reminderDays=0` must precede the due datetime (for due time 00:00, send the previous local day). Provider/scheduler, retry/deduplication, deployment design, and the account-versus-record timezone interaction under OQ-08 remain open. One monthly cap in account currency includes ACTIVE subscriptions and one-time expenses; warn before save but allow it, then show overage. Expense fields/lifecycle and cap/FX rounding remain open.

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
