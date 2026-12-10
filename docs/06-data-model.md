# 06 – Data Model and Database Design

## 1. Database decision

Product rules follow `docs/01-product/`. This data model's date-only, grouped-currency, and permanent-delete assumptions are superseded. The representation below implements approved storage foundations while OQ-dependent behavior remains open.

Use SQLite with Drizzle ORM and `better-sqlite3`. The MVP is a low-write personal application, so a file-based database avoids running a separate database service. Keep deployment to one Nuxt instance with a persistent disk. If the application later needs multiple concurrent writers, multiple application instances, or SaaS scale, evaluate PostgreSQL before scaling.

## 2. Entity relationship

```mermaid
erDiagram
  USER ||--o{ SUBSCRIPTION : owns
  USER ||--o{ WARRANTY : owns
  USER ||--o{ AUDIT_EVENT : owns
  USER ||--o{ AUTH_TOKEN : owns

  USER {
    text id PK
    text email UK
    text passwordHash
    text timezone
    text defaultCurrency
    integer createdAt
    integer updatedAt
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
    integer deletedAt
    integer reminderDays
    text notes
    integer createdAt
    integer updatedAt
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
    integer deletedAt
    integer purchasePriceMinor
    text currency
    text seller
    text serialNumber
    text notes
    integer createdAt
    integer updatedAt
  }
  AUDIT_EVENT {
    text id PK
    text userId FK
    text actorUserId FK
    text entityType
    text entityId
    text action
    text beforeJson
    text afterJson
    integer occurredAt
  }
  AUTH_TOKEN {
    text id PK
    text userId FK
    text type
    text tokenHash UK
    integer expiresAt
    integer consumedAt
    integer createdAt
  }
  FX_RATE {
    text id PK
    text baseCurrency
    text quoteCurrency
    text rate
    integer observedAt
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
| createdAt | INTEGER | Yes | UTC Unix epoch milliseconds; mapped to `Date` in server code |
| updatedAt | INTEGER | Yes | UTC Unix epoch milliseconds; mapped to `Date` in server code |

Account timezone and default currency are stored on `users`; there is no separate account table. The product's one monthly spending cap has no column yet because its field name, unset behavior, budget-period calculation, and conversion/rounding rules remain open under OQ-02/OQ-03.

### 3.2 Subscription

| Field | SQLite type | Required | Rules |
|---|---|---:|---|
| id | TEXT | Yes | UUID primary key |
| userId | TEXT | Yes | FK to User; indexed |
| name | TEXT | Yes | Trimmed, non-empty; exact field limits remain open (usual range 30–50 characters) |
| provider | TEXT | No | Provider/vendor name |
| category | TEXT | No | Allowed values remain open |
| amountMinor | INTEGER | Yes | Positive 64-bit integer in currency minor units; enforced by the forward migration's `> 0` check |
| currency | TEXT | Yes | Uppercase ISO 4217 code |
| billingCycle | TEXT | Yes | MONTHLY or YEARLY |
| nextBillingDate | TEXT | Yes | Due datetime; blank time defaults to 00:00 |
| startedAt | TEXT | No | Start date/datetime; cannot be in the future |
| timezone | TEXT | No | Record timezone override; otherwise use account timezone |
| status | TEXT | Yes | ACTIVE, PAUSED, CANCELLED; default ACTIVE |
| deletedAt | INTEGER | No | UTC Unix epoch milliseconds; null until soft-deleted and starts the 7-day restore window. Never hard-delete. |
| reminderDays | INTEGER | Yes | 0–90; default 7 |
| notes | TEXT | No | Optional |
| createdAt | INTEGER | Yes | UTC Unix epoch milliseconds; mapped to `Date` in server code |
| updatedAt | INTEGER | Yes | UTC Unix epoch milliseconds; mapped to `Date` in server code |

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
| deletedAt | INTEGER | No | UTC Unix epoch milliseconds; null until soft-deleted and starts the 7-day restore window. Never hard-delete. |
| purchasePriceMinor | INTEGER | No | Non-negative signed 64-bit integer in currency minor units |
| currency | TEXT | No | Uppercase ISO 4217 code; required when price exists |
| seller | TEXT | No | Store/vendor |
| serialNumber | TEXT | No | Device serial number |
| notes | TEXT | No | Optional |
| createdAt | INTEGER | Yes | UTC Unix epoch milliseconds; mapped to `Date` in server code |
| updatedAt | INTEGER | Yes | UTC Unix epoch milliseconds; mapped to `Date` in server code |

### 3.4 Audit event

`audit_events` stores the account owner (`userId`), acting user (`actorUserId`), entity type and ID, action, before/after JSON text, and UTC `occurredAt` epoch milliseconds. Entity IDs are polymorphic, so the event keeps an owner foreign key instead of an entity foreign key. The index `(userId, entityType, entityId, occurredAt)` supports owner-scoped history. Exact JSON field selection and redaction rules are service-level concerns; never include password hashes or token hashes in snapshots.

### 3.5 Authentication token

`auth_tokens` stores only a unique token hash, owner, type (`EMAIL_VERIFICATION` or `PASSWORD_RESET`), expiry, optional consumed time, and creation time. Token times use UTC Unix epoch milliseconds. Raw tokens are never stored. This table does not define session revocation behavior.

### 3.6 FX rate

`fx_rates` keeps one last-good decimal rate string and observation timestamp per base/quote currency pair. The row does not bind a rate to a record and does not choose snapshot-versus-live conversion behavior (OQ-10). No rounding is performed in storage.

### 3.5a Account security (migration 0005)

- `users.email_verified_at` (timestamp ms, nullable) and `users.session_version` (integer, default 0; incremented by change-password to revoke all sessions). Additive `ALTER TABLE ADD` only.

### 3.6 Monthly cap and one-time expense (migration 0004)

- `users.monthly_cap_minor` (INTEGER, nullable): one cap in `defaultCurrency` minor units. The API validates that it is > 0. A CHECK constraint is avoided because it would force drizzle-kit to rebuild the `users` table.
- `expenses`: `id`, `user_id` (FK, cascade), `name`, `amount_minor` (> 0), `currency`, `spent_at` (local wall-clock datetime), `timezone` (nullable override), `notes`, `deleted_at`, `created_at`, `updated_at`; index `(user_id, spent_at)`. Same soft-delete, restore and audit rules as subscriptions (OQ-01).

## 4. Enums and derived values

| Field | Allowed values |
|---|---|
| Subscription.billingCycle | `MONTHLY`, `YEARLY` |
| Subscription.status | `ACTIVE`, `PAUSED`, `CANCELLED`; `DELETED` is a separate lifecycle |
| Subscription.category, Warranty.category | Free text; do not freeze an enum from older examples. |
| Warranty state | Derived: `EXPIRED`, `EXPIRES_TODAY`, `EXPIRING_SOON`, `UNDER_WARRANTY` |

Subscription and warranty categories remain free text; no category enum or value list is stored. The schema does not set a subscription category default.

Do not persist warranty state; derive it from `warrantyEndsAt` in record timezone, falling back to account timezone. `EXPIRED` is a warranty state; both record types have `DELETED` lifecycle, 7-day restore, and indefinite record/history retention.

Accepted BR-07: subscription due states use the record-local date (falling back to the account timezone): before today is `OVERDUE`, today is `DUE_TODAY`, and a future date is `UPCOMING` only when it is within the inclusive `reminderDays` window. `reminderDays=0` includes no future date. Reminder delivery scheduling across record/account timezones remains OQ-08.

Accepted BR-08: warranty state uses the same timezone fallback. A future `warrantyEndsAt` up to and including 30 calendar days away is `EXPIRING_SOON`; farther dates are `UNDER_WARRANTY`.

## 5. Constraints and indexes

- `users.email` unique with case-insensitive comparison (`COLLATE NOCASE`) and normalized to lowercase in application code.
- `subscriptions.userId` and `warranties.userId` reference `users.id` with foreign keys.
- `audit_events.userId`, `audit_events.actorUserId`, and `auth_tokens.userId` reference `users.id`.
- Enable foreign-key enforcement in the SQLite connection.
- Index `(userId, status, nextBillingDate)` for subscriptions.
- Index `(userId, warrantyEndsAt)` for warranties.
- Index audit history by owner/entity/time; uniquely index auth token hashes and FX currency pairs.
- Every read/update/delete query for a private record must include the authenticated `userId`.
- Use database constraints for required fields and valid enum values where practical; still validate with Zod.

## 6. Date storage

Subscription and warranty business values use local wall-clock text in `YYYY-MM-DDTHH:mm:ss` format without an offset. A separate IANA timezone column applies to the value; if null, use the account timezone. Blank input time means `00:00:00`. Comparing local business dates uses that explicit timezone. Migration from the old date-only format appends `T00:00:00`, preserving the existing calendar date. `createdAt`, `updatedAt`, `deletedAt`, and audit/auth/FX times use UTC Unix epoch milliseconds; the Drizzle mapping returns `Date` values.

## 7. Money storage

Store monetary values as SQLite signed 64-bit integer minor units (`-2^63` through `2^63-1`) and an ISO currency code; map monetary integers to JavaScript `bigint` so values do not lose precision. This is SQLite's storage range, not a product amount cap; OQ-06 remains open for any smaller business maximum. API amounts are decimal strings. `server/utils/money.ts` derives fraction digits from `Intl.NumberFormat`, rejects input beyond currency precision or SQLite's integer range, and formats existing minor-unit amounts without converting through a floating-point number. Yearly monthly equivalents remain exact numerator/denominator values (yearly minor units over 12); OQ-04 still governs any display rounding. Convert subscription costs to the account default currency via `fawazahmed0/exchange-api`; `fx_rates` stores the last-good rate text and observation time. Rate snapshot/live behavior, cap representation, and no-cache behavior remain open.

## 8. Migration and seed strategy

- Define tables in TypeScript using Drizzle SQLite schema helpers and keep SQL migrations under `drizzle/`.
- Apply schema changes with forward migrations that copy old rows; never reset or push destructively.
- The forward migration rebuild preserves existing IDs and values, adds nullable lifecycle/timezone fields and approved defaults, and converts legacy date-only values to local midnight text.
- Migration `0001` preflights case-insensitive email duplicates before touching persistent schema or data; resolve duplicate accounts manually before retrying.
- Migration `0001` also preflights legacy billing-cycle/status values outside the approved enums; review and explicitly resolve those records before retrying.
- Migration `0002` enforces subscription amounts greater than zero. It fails before persistent changes if legacy zero-amount rows exist; review those rows manually and retry without automatic edits or deletion.
- Migration `0003` adds the warranty purchase-price/currency constraint and fails before persistent changes if legacy rows contain a price without a currency.
- Do not use destructive schema push/reset commands against user data.
- Provide a development seed script with clearly fake services and assets.
- Store the database file outside version control at `.data/myrenewals.db` by default, or use `DATABASE_PATH` to select a persistent runtime path.
- Document backup and restore; test restore before a production release.

## 9. Required data concepts with unresolved schema details

The approved behavior requires history for named changes, in-app notifications plus email/push delivery, a last-good FX rate and timestamp, one monthly cap, and one-time expenses. Audit, auth-token, and FX storage foundations are represented above. One-time expenses are defined in section 3.6 (OQ-01 closed 2026-12-10). In-app reminders are computed when read and have no delivery table; email/push delivery tables stay deferred until a provider/scheduler is approved. Attachments remain out of scope.

Renewals are recorded as audit events; the product does not require a separate renewal-transaction history. The audit payload's exact field selection/redaction, account-cap field representation, FX snapshot/live behavior, and session-revocation strategy remain open and must not be inferred from this conceptual model.
