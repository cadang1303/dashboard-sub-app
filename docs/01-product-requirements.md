# 01 – Product Requirements (PRD)

## 1. Product overview

MyRenewals is a personal responsive web app that centralizes recurring subscriptions and warranties. The interface must work in desktop and phone browsers using the same account and data.

## 2. User types

### Registered user

A registered user can manage only their own subscriptions and warranties. The MVP has no admin role and no shared workspace.

### Visitor

A visitor can access public login and registration pages only. Protected pages and APIs require authentication.

## 3. Functional requirements

Priority definitions: **P0** = core MVP; **P1** = approved MVP capability that may be sequenced later. Product scope and implementation priority are separate; use the product brief and open-questions document as canonical sources.

### 3.1 Authentication

| ID | Requirement | Priority |
|---|---|---|
| AUTH-01 | User can register with a valid email and password | P0 |
| AUTH-02 | Email must be unique, case-insensitively | P0 |
| AUTH-03 | User can log in and log out | P0 |
| AUTH-04 | User can retrieve current account information | P0 |
| AUTH-05 | Password is securely hashed; hash is never returned | P0 |
| AUTH-06 | Protected API routes reject unauthenticated requests | P0 |

Additional approved account requirements (UXR-AUTH): after registration, route to Login; email verification and password reset may be delayed and their tokens expire after 15 minutes; passwords require at least 8 characters including uppercase, lowercase, and a digit; changing a password revokes all active sessions. The account also has a timezone and default currency.

### 3.2 Subscription management

| ID | Requirement | Priority |
|---|---|---|
| SUB-01 | User can create a subscription | P0 |
| SUB-02 | User can list and view their subscriptions | P0 |
| SUB-03 | User can update a subscription | P0 |
| SUB-04 | User can delete a subscription after confirmation | P0 |
| SUB-05 | Subscription stores amount, currency, billing cycle, next billing datetime, status, and optional start date/timezone override | P0 |
| SUB-06 | Supported cycles are MONTHLY and YEARLY | P0 |
| SUB-07 | Supported statuses are ACTIVE, PAUSED, and CANCELLED | P0 |
| SUB-08 | User can mark an active subscription as renewed | P0 |
| SUB-09 | User can search by name and filter by name, price range, due-date range, and start-date range | P1 (MVP scope; may be sequenced later) |
| SUB-10 | User can select reminder lead time for each subscription | P0 |

### 3.3 Warranty management

| ID | Requirement | Priority |
|---|---|---|
| WAR-01 | User can create an asset warranty record | P0 |
| WAR-02 | User can list and view their warranties | P0 |
| WAR-03 | User can update a warranty record | P0 |
| WAR-04 | User can delete a warranty after confirmation | P0 |
| WAR-05 | Warranty stores asset name, purchase datetime, warranty end datetime, and optional timezone override | P0 |
| WAR-06 | Optional asset details include brand, model, seller, serial number, price, and notes | P0 |
| WAR-07 | User can search by name and filter by name, price range, warranty-end range, and purchase-date range | P1 (MVP scope; may be sequenced later) |

### 3.4 Dashboard

| ID | Requirement | Priority |
|---|---|---|
| DASH-01 | Show count of active subscriptions | P0 |
| DASH-02 | Show estimated monthly cost in the account's default currency, with original amount/rate/update time when converted | P0 |
| DASH-03 | Show count of warranties expiring soon | P0 |
| DASH-04 | Show a concise list of upcoming renewals and warranty expirations | P0 |
| DASH-05 | Provide links to the corresponding detail/list pages | P0 |

### 3.5 Upcoming

| ID | Requirement | Priority |
|---|---|---|
| UPC-01 | Show subscription renewals due soon | P0 |
| UPC-02 | Show overdue active subscriptions separately | P0 |
| UPC-03 | Show warranty expirations within the next 30 days | P0 |
| UPC-04 | Show already-expired warranties in a separate state or filter | P0 |
| UPC-05 | Show date, record name, type, and relevant amount/status | P0 |

### 3.6 Responsive experience

| ID | Requirement | Priority |
|---|---|---|
| RES-01 | All core pages support desktop and mobile phone browsers | P0 |
| RES-02 | Navigation adapts to available screen width | P0 |
| RES-03 | Data tables transform to readable cards or compact lists on narrow screens | P0 |
| RES-04 | Forms use a single-column layout on phones | P0 |
| RES-05 | Primary controls have comfortable touch targets | P0 |
| RES-06 | No core flow requires horizontal page scrolling on a phone | P0 |
| RES-07 | Tablet layouts are supported between phone and desktop breakpoints; tablet may follow desktop and phone | P1 |

## 4. Business rules

### 4.1 Subscription status and totals

- Only ACTIVE subscriptions contribute to the monthly equivalent total.
- PAUSED and CANCELLED subscriptions are excluded from recurring cost and upcoming renewal lists.
- Monthly equivalent = monthly amount for MONTHLY; yearly amount divided by 12 for YEARLY.
- Convert subscription costs to the account's default currency using `fawazahmed0/exchange-api`; retain the last good rate and timestamp as fallback and show the original amount, rate, and time. Do not silently combine unlabeled currencies.
- Amount must be greater than zero; amount input is converted to integer minor units before database storage; derive the currency fraction digits using `Intl.NumberFormat` and validate the input precision.
- Reminder lead time uses `reminderDays`, default 7 and inclusive range 0–90. Send in-app, email, and push at 00:00 in the account timezone; `reminderDays=0` must still arrive before the due datetime (for a default 00:00 due time, send at 00:00 the previous local day).

### 4.2 Renewal date calculation

The renewal action accepts an optional `renewedAt` date; if omitted, use the user's local current date.

- If the existing `nextBillingDate` is on or after `renewedAt`, use the existing due date as the recurrence base. This preserves the planned schedule when a user renews early.
- If the existing due date is before `renewedAt`, use `renewedAt` as the base. This avoids leaving a newly renewed subscription immediately overdue.
- Add one calendar month or one calendar year according to `billingCycle`.
- If the target month does not contain the original day (for example, January 31 plus one month), clamp to the last day of the target month.
- Use calendar arithmetic, not fixed 30-day/365-day durations.
- The MVP stores the next date only and does not keep a renewal transaction history.
- Subscription status changes are user-maintained labels; record the actor, old/new value, and timestamp. A `CANCELLED` label does not cancel the provider service.
- A subscription's `reminderDays` and channels use the approved account-local schedule; provider, scheduler, retry, and deduplication design remain open.

### 4.3 Upcoming and warranty status

- Evaluate subscription and warranty due states from their datetimes in the record timezone, falling back to the account timezone.
- An active subscription is overdue when its due datetime is before the current local date; due today when it falls on that date; upcoming when after today and within `reminderDays` (inclusive; 0 means due date only).
- A warranty is expired when its end datetime is before the current local date; expires today when it falls on that date; expiring soon when after today and within the next 30 calendar days.
- A warranty beyond 30 days is **under warranty**.
- These statuses are derived from dates and are not stored as mutable database status fields.

### 4.4 Date and timezone handling

- Subscription and warranty due/purchase/end values include a time and timezone; a blank time means 00:00. Each record may override the account timezone; otherwise use the account timezone, initially `Asia/Ho_Chi_Minh`.
- Past dates are allowed. Only purchase dates and subscription start dates are forbidden in the future; due and warranty-end datetimes may be future values.
- Exact API serialization and database representation are architectural details to finalize without changing these product rules.

### 4.5 Currency, cap, lifecycle, and history

- Use one monthly cap stored in the account's default currency; when the default currency changes, convert the saved cap. Cap conversion rate policy and rounding remain open.
- The cap includes ACTIVE subscriptions and one-time expenses. Warn before saving a new expense that reaches/exceeds the cap, still allow save, and show the overage after save. Expense fields and lifecycle remain open.
- Warranty state includes `EXPIRED`. Both record types use a separate `DELETED` lifecycle, restore is available only for 7 days, and records/history are retained indefinitely.
- Record history includes before/after values, actor, timestamp, status changes, renewal, deletion, and restore. Subscription and warranty detail pages are in scope.
- Dashboard has a separate due-today section and previews at most 3 items in datetime ascending, then price descending order.

## 5. Non-functional requirements

| Area | Requirement |
|---|---|
| Security | Enforce ownership in server queries; hash passwords; protect secrets; validate input |
| Privacy | No user can read, edit, or delete another user's records |
| Usability | Clear labels, validation feedback, loading, empty, success, and error states |
| Accessibility | Semantic forms, visible focus, sufficient contrast, keyboard operation, touch-friendly controls |
| Performance | Paginate list endpoints; avoid loading every record for large lists |
| Maintainability | Feature-based frontend and modular Nuxt/Nitro server; shared conventions and types where practical |
| Reliability | Test date arithmetic, FX provenance/fallback, ownership, lifecycle/history, cap behavior, and CRUD flows |
| Responsive | Phone bottom navigation and core phone/desktop flows; tablet may follow later |

## 6. MVP exclusions

No SMS or unapproved notification channels, file uploads, billing integrations, recurring payment execution, AI features, or native mobile application. Approved reminders and FX are in scope; notification provider/scheduler/deployment design remains open.

## 7. Open questions

Follow `docs/01-product/open-questions.md`: expense fields/lifecycle; budget month boundary/proration; cap FX/rounding; yearly/FX minor-unit rounding; exact field lengths, maximum amounts, and categories; notification retry/dedup and record-vs-account timezone; no-cache FX behavior and snapshot-vs-live rates. Provider/scheduler and session-revocation design remain open where source docs do not decide them.
