# 03 – User Flows and Stories

## 1. Main navigation

Authenticated users can navigate to:

- Dashboard
- Subscriptions
- Warranties
- Upcoming
- Account / Logout

On desktop, use a persistent sidebar. Phones use bottom navigation for Dashboard, Subscriptions, Warranties, and Upcoming, with settings/logout in the account menu. Desktop is prioritized; tablet may follow later.

## 2. Registration and login

### Register flow

1. Visitor opens Register.
2. Enters email and password, confirms password if the UI requires it.
3. Frontend validates required fields and basic format.
4. The server handler validates with Zod and checks case-insensitive email uniqueness in SQLite.
5. Nuxt server handler hashes the password using the selected auth utility and creates the account in SQLite through Drizzle.
6. App confirms account creation and routes the user to Login. Email verification may be delayed; verification/reset tokens expire after 15 minutes.

### Login flow

1. Visitor enters email and password.
2. Nuxt server handler verifies credentials using the stored password hash.
3. Nuxt Auth Utils writes the sealed HTTP-only session cookie.
4. The app reads the session using `useUserSession()` and navigates to Dashboard.
5. Invalid credentials produce a generic error without revealing which field was wrong.

### Logout flow

1. User selects Logout.
2. Frontend calls the same-origin Nitro logout endpoint.
3. Nuxt Auth Utils clears the session cookie.
4. Client state is cleared and user is redirected to Login.

## 3. Create subscription

1. User opens Subscriptions.
2. Selects Add Subscription.
3. Enters name, optional provider/category, amount, currency, billing cycle, next billing date, status, reminder lead time, and optional notes.
4. Frontend validates required fields and amount format.
5. The server handler validates with Zod and creates a record scoped to the authenticated session user.
6. User returns to the list; the new record is visible and dashboard data can refresh.

## 4. Edit or delete subscription

### Edit

1. User opens a subscription detail or edit form.
2. App loads the record using the authenticated API.
3. User changes fields and saves.
4. The server handler checks ownership, validates, and updates the record through Drizzle.

### Delete

1. User selects Delete.
2. App displays a confirmation dialog identifying the subscription.
3. On confirmation, the server handler checks ownership and sets lifecycle to `DELETED`; history records the change.
4. The record leaves normal lists and calculations; restore is available for 7 days, while record/history retention is indefinite.

## 5. Mark subscription as renewed

1. User selects a subscription with ACTIVE status.
2. User selects Mark as Renewed.
3. App displays the expected renewed date or a confirmation step.
4. By default, `renewedAt` is the user's local current date; the user may provide a different date if needed.
5. The server handler checks ownership and status, calculates the next date using the PRD recurrence rule, and updates `nextBillingDate`.
6. App displays the new next billing date and refreshed upcoming information.

## 6. Create warranty

1. User opens Warranties.
2. Selects Add Item.
3. Enters asset name, category, purchase datetime, warranty-end datetime, optional timezone override, and optional details. Blank time means 00:00; purchase date may be past but not future.
4. Frontend provides immediate feedback; the server validates the date range and numeric fields with Zod.
5. The server handler creates the warranty under the authenticated session user.
6. Warranty list and dashboard refresh.

## 7. Upcoming flow

1. User opens Upcoming from desktop sidebar or phone navigation.
2. App loads overdue/due/upcoming subscriptions and expiring/expired warranties.
3. User can open the relevant record.
4. For subscriptions, user can mark as renewed or edit the date.
5. For warranties, user can update details or leave the record as historical after expiration.

## 8. User stories

| ID | User story | Expected outcome |
|---|---|---|
| US-01 | As a visitor, I want to register so I can keep my own records | Account is created and I am sent to Login |
| US-02 | As a user, I want to sign in securely | I can access only my workspace |
| US-03 | As a user, I want to add a subscription | It appears in my list and affects totals if active |
| US-04 | As a user, I want to mark a subscription as renewed | Next billing date advances correctly |
| US-05 | As a user, I want to pause or cancel a subscription | It is excluded from active recurring costs and upcoming renewals |
| US-06 | As a user, I want to record an asset warranty | I can see its end date and derived status |
| US-07 | As a user, I want to see upcoming dates | I can take action before a deadline |
| US-08 | As a phone user, I want to manage records without desktop-only controls | Main workflows are usable with touch and a narrow screen |

## 9. Key edge cases

- User submits a duplicate email with different letter casing.
- Subscription has a due date in the past.
- Subscription is paused or cancelled and the user attempts to renew it.
- Monthly renewal crosses a month-end date.
- Yearly renewal crosses February 29.
- Warranty end date is today, tomorrow, or already in the past.
- Amount is zero, negative, has too many decimal places, or is malformed.
- User opens a record ID belonging to a different account.
- User opens the app with an expired/missing cookie.
- User changes viewport from desktop to phone while on a list or form.
