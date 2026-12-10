# 06 – Data Model and Database Design

## 1. Database decision

Product rules follow `docs/01-product/`. This data model's date-only, grouped-currency, and permanent-delete assumptions are superseded; unresolved entity fields and storage details remain open.

Use SQLite with Drizzle ORM and `better-sqlite3`. The MVP is a low-write personal application, so a file-based database avoids running a separate database service. Keep deployment to one Nuxt instance with a persistent disk. If the application later needs multiple concurrent writers, multiple application instances, or SaaS scale, evaluate PostgreSQL before scaling.

## 2. Entity relationship

```mermaid
erDiagram
  USER ||--o{ SUBSCRIPTION : owns
  USER ||--o{ WARRANTY : owns

  USER {
    text id PK
    text email UK
    text passwordHash
    text timezone
    text defaultCurrency
    text createdAt
    text updatedAt
  }
  SUBSCRIPTION {
    text id PK
    text userId FK
    text name
    text provider
    text category
    integer amountMinor
    text currency
    text billingCycle
    text nextBillingDate
    text startedAt
    text timezone
    text status
    text deletedAt
    integer reminderDays
    text notes
    text createdAt
    text updatedAt
  }
  WARRANTY {
    text id PK
    text userId FK
    text name
    text brand
    text model
    text category
    text purchaseDate
    text warrantyEndsAt
    text timezone
    text deletedAt
    integer purchasePriceMinor
    text currency
    text seller
    text serialNumber
    text notes
    text createdAt
    text updatedAt
  }
```

## 3. Entities

### 3.1 User

| Field | SQLite type | Required | Rules |
|---|---|---:|---|
| id | TEXT | Yes | UUID primary key |
| email | TEXT | Yes | Trimmed, lowercased, case-insensitive unique |
| passwordHash | TEXT | Yes | Produced by auth utility; never returned |
| timezone | TEXT | Yes | Account timezone fallback; initially `Asia/Ho_Chi_Minh`; valid IANA timezone |
| defaultCurrency | TEXT | Yes | Account's default ISO 4217 currency; the monthly cap uses this currency |
| createdAt | TEXT | Yes | ISO timestamp |
| updatedAt | TEXT | Yes | ISO timestamp |

The account has one monthly spending cap in `defaultCurrency`. Its exact field name, unset behavior, budget-period calculation, and conversion/rounding rules remain open; do not freeze those schema details before OQ-02/OQ-03 are resolved.

### 3.2 Subscription

| Field | SQLite type | Required | Rules |
|---|---|---:|---|
| id | TEXT | Yes | UUID primary key |
| userId | TEXT | Yes | FK to User; indexed |
| name | TEXT | Yes | Trimmed, non-empty; exact field limits remain open (usual range 30–50 characters) |
| provider | TEXT | No | Provider/vendor name |
| category | TEXT | No | Allowed values remain open |
| amountMinor | INTEGER | Yes | Positive integer in currency minor units |
| currency | TEXT | Yes | Uppercase ISO 4217 code |
| billingCycle | TEXT | Yes | MONTHLY or YEARLY |
| nextBillingDate | TEXT | Yes | Due datetime; blank time defaults to 00:00 |
| startedAt | TEXT | No | Start date/datetime; cannot be in the future |
| timezone | TEXT | No | Record timezone override; otherwise use account timezone |
| status | TEXT | Yes | ACTIVE, PAUSED, CANCELLED; default ACTIVE |
| deletedAt | TEXT | No | Null until soft-deleted; starts the 7-day restore window. Never hard-delete. |
| reminderDays | INTEGER | Yes | 0–90; default 7 |
| notes | TEXT | No | Optional |
| createdAt | TEXT | Yes | ISO timestamp |
| updatedAt | TEXT | Yes | ISO timestamp |

### 3.3 Warranty

| Field | SQLite type | Required | Rules |
|---|---|---:|---|
| id | TEXT | Yes | UUID primary key |
| userId | TEXT | Yes | FK to User; indexed |
| name | TEXT | Yes | Asset display name |
| brand | TEXT | No | Brand |
| model | TEXT | No | Model |
| category | TEXT | Yes | Allowed values remain open |
| purchaseDate | TEXT | Yes | Purchase datetime; not in the future; blank time defaults to 00:00 |
| warrantyEndsAt | TEXT | Yes | Warranty-end datetime; not before purchase datetime |
| timezone | TEXT | No | Record timezone override; otherwise use account timezone |
| deletedAt | TEXT | No | Null until soft-deleted; starts the 7-day restore window. Never hard-delete. |
| purchasePriceMinor | INTEGER | No | Non-negative integer in currency minor units |
| currency | TEXT | No | Uppercase ISO 4217 code; required when price exists |
| seller | TEXT | No | Store/vendor |
| serialNumber | TEXT | No | Device serial number |
| notes | TEXT | No | Optional |
| createdAt | TEXT | Yes | ISO timestamp |
| updatedAt | TEXT | Yes | ISO timestamp |

## 4. Enums and derived values

| Field | Allowed values |
|---|---|
| Subscription.billingCycle | `MONTHLY`, `YEARLY` |
| Subscription.status | `ACTIVE`, `PAUSED`, `CANCELLED`; `DELETED` is a separate lifecycle |
| Warranty.category | Allowed values are not approved; do not freeze an enum from older examples. |
| Warranty state | Derived: `EXPIRED`, `EXPIRES_TODAY`, `EXPIRING_SOON`, `UNDER_WARRANTY` |

Do not persist warranty state; derive it from `warrantyEndsAt` in record timezone, falling back to account timezone. `EXPIRED` is a warranty state; both record types have `DELETED` lifecycle, 7-day restore, and indefinite record/history retention.

## 5. Constraints and indexes

- `users.email` unique with case-insensitive comparison (`COLLATE NOCASE`) and normalized to lowercase in application code.
- `subscriptions.userId` and `warranties.userId` reference `users.id` with foreign keys.
- Enable foreign-key enforcement in the SQLite connection.
- Index `(userId, status, nextBillingDate)` for subscriptions.
- Index `(userId, warrantyEndsAt)` for warranties.
- Every read/update/delete query for a private record must include the authenticated `userId`.
- Use database constraints for required fields and valid enum values where practical; still validate with Zod.

## 6. Date storage

Subscription and warranty business values include time and an applicable timezone; blank time means 00:00. Each record may override the account timezone. Exact database representation is not specified by the product decision. `createdAt` and `updatedAt` can be ISO timestamp strings.

## 7. Money storage

Store monetary values as integer minor units and an ISO currency code. Convert subscription costs to the account default currency via `fawazahmed0/exchange-api`; retain the last good rate and timestamp and disclose original amount, rate, and time. One monthly cap is stored in account currency and auto-converts when it changes. Rounding and no-cache behavior remain open.

## 8. Migration and seed strategy

- Define tables in TypeScript using Drizzle SQLite schema helpers.
- Generate and commit SQL migrations with Drizzle Kit.
- Do not use destructive schema push/reset commands against user data.
- Provide a development seed script with clearly fake services and assets.
- Store the database file outside version control (for example, `data/myrenewals.db`).
- Document backup and restore; test restore before a production release.

## 9. Required data concepts with unresolved schema details

The approved behavior requires history for all named changes, in-app notifications plus email/push delivery, a last-good FX rate and timestamp, one monthly cap, and one-time expenses. Their table/field shapes, expense lifecycle, and notification delivery mechanics remain open. Attachments remain out of scope.

Renewals are recorded as audit events; the product does not require a separate renewal-transaction history. The history schema/payload, FX schema, account-cap field representation, and auth-token/session-revocation details remain implementation decisions and must not be inferred from this conceptual model.
