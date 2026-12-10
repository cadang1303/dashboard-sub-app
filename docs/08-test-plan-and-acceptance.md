# 08 – Test Plan and Acceptance Criteria

## 1. Test strategy

Use current product decisions in `docs/01-product/` as acceptance authority. Details marked open there must not become fixed assertions.

Use Vitest for unit tests and API/server utility tests. Keep the test setup consistent with Nuxt's current test tooling; do not add overlapping test frameworks.

Follow active workspace instructions when adding test files. If those instructions prohibit unit-test files, do not create them; leave the affected automated acceptance checks pending and report the coverage gap rather than claiming they pass.

Test at three levels:

1. **Unit tests:** Pure business logic, especially recurrence dates, money conversions, currency grouping, and derived warranty status.
2. **Server/API tests:** Authentication helpers, Zod validation, CRUD, ownership, dashboard, and upcoming handlers using an isolated test database.
3. **UI and responsive checks:** Main user journeys in desktop, tablet, and phone browser viewports. Browser automation can be added later if manual checks are not sufficient.

## 2. Critical unit test cases

### Subscription renewal dates

- Monthly due date in the future, renewed early: preserve the original due-date schedule and advance one calendar month.
- Monthly due date overdue: use `renewedAt` as the base and advance one calendar month.
- Monthly date at end of month: clamp to the last day of the target month.
- Yearly renewal across a leap-year boundary: produce a valid target date.
- `renewedAt` omitted: use user's local date supplied by the application clock abstraction.
- Paused or cancelled subscription: reject renewal action.

### Money calculations

- Parse valid decimal input into integer minor units for VND, USD, and other supported currencies.
- Reject decimal precision beyond the currency's allowed fraction digits.
- Reject negative, zero (where disallowed), malformed, or excessive amounts.
- Monthly amount remains unchanged.
- Yearly amount is divided by 12 with documented rounding.
- Converted costs use account default currency and disclose original amount, last-good rate, and timestamp; do not assert unresolved rounding or no-cache policy.
- The monthly cap includes ACTIVE subscriptions and one-time expenses; warn before save, allow save, and show overage after success.
- Convert stored minor units back to the correct decimal string for API output.

### Warranty state

- Expiration date before today => EXPIRED.
- Expiration date today => EXPIRES_TODAY.
- Expiration date within 30 days => EXPIRING_SOON.
- Expiration date more than 30 days away => UNDER_WARRANTY.
- Date boundaries behave correctly in the user's timezone.
- Record timezone overrides account timezone; blank time means 00:00; purchase/start dates cannot be future.
- `reminderDays=0` sends before the due datetime; for a 00:00 due time, send at account-local 00:00 on the previous day.
- `EXPIRED` and `DELETED` stay distinct; restore is limited to 7 days and history remains retained indefinitely.
- History records approved changes with before/after values, actor, and timestamp.

## 3. Server/API tests

- Registration succeeds with valid data.
- Registration routes to Login; verification/reset tokens expire after 15 minutes; passwords require 8+ characters with uppercase/lowercase/digit; change-password revokes all active sessions.
- Duplicate email is rejected case-insensitively.
- Password hash is stored and never returned.
- Login succeeds and sets the expected session cookie.
- Invalid login returns a generic authentication error.
- Logout clears the session cookie.
- Protected endpoints reject requests without a valid session.
- CRUD operations work for the owning user.
- A user cannot read, update, renew, or delete another user's records.
- Invalid currency, amount, date, cycle, status, and category are rejected.
- Dashboard totals match seeded records in the account default currency and disclose conversion provenance.
- Upcoming excludes paused/cancelled subscriptions.
- In-app reminders (`GET /api/notifications`) are owner-scoped, ACTIVE-only, appear once the OQ-08 reminder time passes, and repeated reads return the same list (no duplicate delivery). Covered by `tests/unit/reminders-expenses.test.ts`.
- One-time expenses: CRUD, future `spentAt` rejected, soft delete/restore/history, counted only in the month of `spentAt`.
- SQLite foreign keys and migrations behave as expected.

## 4. UI manual / browser checks

### Desktop

- Sidebar navigation works.
- Dashboard cards align and values are readable.
- Tables support search/filter and row actions.
- Forms show field-level validation.
- Confirmations and error messages are understandable.

### Phone

- Four-item bottom navigation is reachable and does not cover content.
- Subscription and warranty records display as cards or compact lists.
- Add/edit forms use one column and fit the viewport.
- Date/select inputs can be operated by touch.
- Buttons have adequate touch area.
- No unintended horizontal page scrolling.
- Dialogs/sheets fit the visible screen and allow internal scrolling.
- No action depends on hover.

### Required viewports

| Profile | Viewport |
|---|---|
| Small phone | 360×800 |
| Common phone | 390×844 |
| Tablet | 768×1024 |
| Small desktop | 1024×768 |
| Desktop | 1440×900 |

## 5. MVP acceptance criteria

- [x] User can register, log in, log out, and retrieve current account.
- [x] Private API routes require a valid session.
- [x] All record operations enforce owner scoping.
- [x] Subscription CRUD works.
- [x] Mark-as-renewed updates the next billing date according to documented rules.
- [x] Monthly recurring amounts are correct in the account default currency with conversion provenance.
- [x] Warranty CRUD works.
- [x] Warranty state is derived correctly from the end date.
- [x] Dashboard summary displays correct values.
- [x] Upcoming shows overdue and future items correctly.
- [x] Core workflows work at 360px and 390px phone widths. (Pages were rendered and audited in headless Chrome. Form submits were verified through the API and the smoke script, not by tapping on a real device.)
- [x] Desktop layout remains usable; tablet may be delivered later. (768×1024 and 1024×768 were checked too.)
- [x] Loading, empty, validation, and error states are present.
- [x] Critical unit and server/API tests pass.
- [x] Nuxt production build succeeds.
- [x] SQLite database persists across server restarts and backup/restore is documented.
- [x] README explains local setup without exposing secrets.

Evidence (2026-12-10):
- `npm test`: 10 files, 93 tests.
- `npm run build`.
- `npm run smoke:api`: 0 failures, including cross-account 404s and persistence across a restart.
- Headless-Chrome audit: 18 pages × 5 viewports.
- Backup/restore was rehearsed (see README).

**Not release-ready yet.** These remain open:
- Real-user email delivery: needs a domain verified in Resend and `MAIL_FROM`/`APP_URL` set (Task 4 code is done and was tested against Resend's test address).
- Email and push reminders (deferred).
- Exact field limits (OQ-06).
- Owner visual sign-off on Nuxt UI.

## 6. Defect severity

| Severity | Definition | Release handling |
|---|---|---|
| Critical | Data leak, authentication bypass, data corruption, app cannot start | Must fix |
| High | Core workflow blocked or incorrect financial/date result | Must fix |
| Medium | Important UI behavior degraded but workaround exists | Fix if in MVP scope; otherwise document |
| Low | Cosmetic issue with little usability impact | May defer |
