# MyRenewals — User Flows

Flows describe actors, main path, result and exceptions. Each flow links to requirement IDs in [information-architecture.md](information-architecture.md). Unresolved details are marked **Pending** and must not be silently filled in.

## F-01 — Register and verify email

**Actor:** Visitor. **Requirements:** AUTH-01, AUTH-02, AUTH-05, UXR-AUTH.

1. Visitor opens Register and enters email and password.
2. UI validates required values and password minimum (8 characters, uppercase, lowercase, digit); server checks email uniqueness case-insensitively.
3. On success, account is created and verification is initiated when this P1 capability is available.
4. App navigates to Login, not directly to Dashboard.
5. Visitor opens the verification link before its 15-minute expiry; app reports verified or explains that the link expired/was already used.

**Result:** Account exists and email verification status is updated; user lands at Login after registration.

**Exceptions:** malformed email/password; duplicate email with different casing; network/server error; expired/invalid token; verification delivery delayed. Whether an unverified account can use protected features is **Pending**.

## F-02 — Log in and log out

**Actor:** Visitor / Account owner. **Requirements:** AUTH-03, AUTH-04, AUTH-06, BR-01.

1. Visitor enters email and password on Login.
2. Server authenticates and starts a session; UI routes to Dashboard.
3. Owner opens Account menu and selects Log out.
4. App clears session and returns to Login.

**Result:** Owner can access only their account's private workspace; logout ends the current session.

**Exceptions:** invalid credentials show one generic message; missing/expired session on protected route redirects to Login; private record not owned by the user resolves to not found; server/network failure allows retry without exposing record existence.

## F-03 — Request and complete password reset

**Actor:** Visitor. **Requirements:** UXR-AUTH.

1. Visitor chooses Forgot password and submits email.
2. App displays a generic acknowledgement (do not reveal whether the account exists); reset link may arrive later.
3. Visitor opens the link within 15 minutes and sets a compliant new password.
4. App confirms the password update and routes to Login.

**Result:** Password is reset; the user can sign in with the new password.

**Exceptions:** malformed email/password, expired/invalid token, delayed delivery, server/network error. Resend behavior and whether reset revokes existing sessions are **Pending**; the explicit all-session revocation requirement applies to Change password.

## F-04 — Change password

**Actor:** Account owner. **Requirements:** UXR-AUTH.

1. Owner opens Account → Change password.
2. Owner supplies a new password meeting the stated rule. Re-authentication with the current password is not specified by the product requirement and must follow the approved auth design.
3. UI shows field-level validation; server verifies current credentials and saves the new password.
4. On success, all active sessions are revoked; the page confirms the change and routes to Login.

**Result:** All sessions require authentication again.

**Exceptions:** wrong current password, new password rule failure, request error. Do not show success until the server confirms revocation/update.

## F-05 — Browse, search and filter subscriptions

**Actor:** Account owner. **Requirements:** SUB-02, SUB-07, SUB-09, UXR-LIST, UXR-LIFECYCLE.

1. Owner opens Subscriptions.
2. App loads only records owned by the account and shows their name, amount/currency, cycle, due datetime and status.
3. Owner searches by name or filters by name, amount range, due-date range and start-date range.
4. Owner opens a row/card to view detail, or chooses Add Subscription.
5. Owner can navigate to Deleted subscriptions to inspect history and restore items still within 7 days.

**Result:** A matching, owner-scoped list or a clear no-result state is displayed.

**Exceptions:** empty account, no filter matches, invalid range, load failure/retry, deleted record older than 7 days (history remains read-only), unauthorized record ID (not found).

## F-06 — Create or edit a subscription

**Actor:** Account owner. **Requirements:** SUB-01, SUB-03, SUB-05…07, SUB-10, BR-03…05, BR-09, BR-11…13, UXR-DATETIME, UXR-FX, UXR-BUDGET.

1. Owner opens Add Subscription or Edit from a record.
2. Owner enters supported subscription fields: name, optional provider/category, amount, currency, cycle, next billing datetime, optional start date, status, reminder days, timezone and optional notes.
3. Blank time defaults to 00:00. Start date may be in the past but not future; next billing datetime may be future.
4. Amount preview shows original amount plus conversion to account default currency, rate and update time. If no rate is available, apply the unresolved behavior from OQ-09 rather than inventing a fallback.
5. If the change would make monthly spending touch/exceed the cap, show a pre-save warning; owner may still continue.
6. Owner saves. After server success, show confirmation and, if over the cap, the amount over the limit.

**Result:** Subscription is saved; dashboard/list reflects updated state and calculations.

**Exceptions:** required/length/amount precision error; invalid datetime/timezone; rate source unavailable (use last saved rate if one exists); invalid form range; server error preserves entered values; duplicate submission is prevented. Exact category values and field limits remain pending.

## F-07 — Renew a subscription

**Actor:** Account owner. **Requirements:** SUB-08, BR-02, BR-06, BR-07, UXR-DATETIME.

1. Owner opens an ACTIVE subscription and chooses Mark as renewed.
2. App presents the expected next due datetime based on the recurrence rule.
3. Owner confirms; `renewedAt` defaults to the current date/time in the relevant user timezone unless the supported UI lets the owner enter another value.
4. Server advances one calendar month/year: early renewal uses existing due datetime as base; overdue renewal uses `renewedAt`; month-end is clamped.
5. App confirms the new date/time and refreshes Upcoming/Dashboard.

**Result:** Due datetime advances; history records the renewal action and timestamp (per UXR-LIFECYCLE).

**Exceptions:** PAUSED/CANCELLED cannot be renewed; request failure keeps the old date; month-end/leap-year boundaries follow the documented calendar rule; record outside owner scope is not found.

## F-08 — Update subscription status

**Actor:** Account owner. **Requirements:** SUB-07, BR-02, BR-13, UXR-LIFECYCLE.

1. Owner changes status to ACTIVE, PAUSED or CANCELLED from detail/edit.
2. UI clarifies that CANCELLED is a user-maintained label and does not cancel the provider service.
3. On save, the system records actor, old/new values and update time; UI shows success feedback.
4. Dashboard/Upcoming recalculates active totals and renewal inclusion.

**Result:** User-controlled status changes are visible and auditable.

**Exceptions:** save failure retains old persisted state and shows retry; PAUSED/CANCELLED records are excluded from active cost/upcoming renewal calculations.

## F-09 — Delete, restore and inspect record history

**Actor:** Account owner. **Requirements:** BR-14, UXR-LIFECYCLE, UXR-ACCESS.

1. Owner chooses Delete on a subscription or warranty.
2. Confirmation identifies the specific record; owner can cancel or confirm.
3. On confirm, lifecycle becomes `DELETED`, the action is logged, and the record leaves normal lists/calculations.
4. Within 7 days, owner opens the module's Deleted view and restores the record; system logs the restoration.
5. After 7 days, restore is disabled, but the retained record/history remains available read-only.

**Result:** Record is soft-deleted and recoverable only during the defined window; history is retained indefinitely.

**Exceptions:** cancel dialog causes no change; delete/restore request error leaves the prior state; expired restore window is read-only; history is owner-scoped.

## F-10 — Manage warranties

**Actor:** Account owner. **Requirements:** WAR-01…07, BR-08…10, UXR-DATETIME, UXR-LIST, UXR-LIFECYCLE.

1. Owner opens Warranties and sees owner-scoped records with asset, purchase datetime, end datetime and derived state.
2. Owner searches by name; filters by name, price range, warranty-end range and purchase-date range.
3. Owner adds/edits a warranty with required asset name/category, purchase date/time and warranty end date/time; optional details remain optional.
4. Blank time defaults to 00:00. Purchase date cannot be future; warranty end cannot precede purchase date.
5. Detail displays asset information, derived state and change history. Owner may delete/restore using F-09.

**Result:** Warranty is saved and classified as expired, expires today, expiring soon or under warranty based on its datetime and timezone.

**Exceptions:** invalid date ordering; future purchase date; invalid currency/price pairing; duplicate submit; load/save error; no records/no matches; unauthorized ID not found.

## F-11 — Review Dashboard and Upcoming

**Actor:** Account owner. **Requirements:** DASH-01…05, UPC-01…05, UXR-FX, UXR-BUDGET, UXR-DASH, UXR-DATETIME.

1. Owner opens Dashboard.
2. App loads active subscription count, monthly equivalent by account currency, monthly cap status, warranty expiring-soon count and up to three upcoming items.
3. Upcoming preview sorts by absolute datetime ascending, then amount descending; owner can choose View all.
4. Owner opens Upcoming for separate overdue, due-today, upcoming subscription, expiring-soon warranty and expired warranty sections.
5. Opening an item routes to its detail page.

**Result:** Owner can identify the next action and open the corresponding record.

**Exceptions:** no data shows relevant empty states; partial failures identify which section failed and allow retry; conversion uses the latest stored rate if provider is unavailable; no cached rate behavior remains pending; currencies are never silently shown as a single unlabelled total.

## F-12 — Update account currency, timezone and spending cap

**Actor:** Account owner. **Requirements:** AUTH-04, BR-03, BR-09, BR-11, UXR-FX, UXR-BUDGET, UXR-DATETIME.

1. Owner opens Account settings.
2. Owner sets default currency, account timezone and one monthly cap.
3. On currency change, app converts the stored cap and presents original/new values before the setting is saved; exact rate and rounding policy remains pending.
4. Owner saves; updated values are used for future summaries. Per-record timezone may override the account timezone for due checks.

**Result:** Account defaults are saved and used by cost/budget/date views.

**Exceptions:** unsupported currency/timezone, conversion unavailable, cap precision error, save failure. If no stored FX rate exists, behavior remains pending.

## F-13 — Record one-time spending

**Actor:** Account owner. **Requirements:** BR-11, UXR-BUDGET (P1; flow details pending OQ-01).

1. Owner starts a one-time expense entry from the budget context.
2. UI collects only fields approved in the final product decision; the current source confirms that one-time spending counts toward the monthly cap but has not approved a field set or full CRUD flow.
3. Before saving, app warns if the amount would reach/exceed the cap; owner may continue.
4. After save, app confirms the entry and, if over limit, states the amount over.

**Result:** A one-time expense is included in the applicable month's budget total.

**Exceptions:** until field/period decisions are approved, this flow remains a UX placeholder and must not be implemented as if its missing rules were settled.

## F-14 — Receive a reminder

**Actor:** Notification scheduler/delivery channels and account owner. **Requirements:** UXR-NOTIFY, BR-05, BR-09.

1. System identifies an active subscription due in `reminderDays` days.
2. At 00:00 in account timezone, it sends an in-app notification, email and push notification.
3. If `reminderDays=0` and the due datetime is 00:00, send at 00:00 on the preceding local day so delivery precedes the due datetime.
4. Owner follows the notification to the related subscription.

**Result:** Owner is notified ahead of the due datetime through all confirmed channels.

**Exceptions:** per-record/account timezone interaction and retry/deduplication when a channel fails remain pending; do not claim delivery when a channel reports failure.
