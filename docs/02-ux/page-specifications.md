# MyRenewals — Page Specifications

Page paths are proposed UI routes, not API contracts. Requirement identifiers are defined in [information-architecture.md](information-architecture.md); flows are in [user-flows.md](user-flows.md). New capabilities are P1 by time and may be deferred. Any field/behavior marked **Pending** must not be inferred during implementation.

## Shared page-state and interaction rules

| State | Required behavior |
|---|---|
| **Default** | Show page title, visible labels, primary action where the role may act, and current data/form values. |
| **Loading** | Use stable skeletons or inline progress; reserve space; prevent duplicate submissions. For a page with independent sections, keep successful sections visible while a failed section offers retry. |
| **Empty** | Explain that no records exist yet and show the relevant create action when allowed. |
| **Error** | Show a concise message at the affected page/field/action and provide retry for recoverable errors; never expose SQL/stack details or confirm another user's record exists. |
| **Success** | Confirm persisted result only after server success; update relevant list/dashboard. |
| **Disabled** | Disable unavailable actions with a clear reason; use for pending/invalid form submissions, non-ACTIVE renew, and restore after 7 days. |

Additional shared interaction rules: keyboard and pointer/touch support; visible focus; accessible names; status never conveyed by color alone; touch targets about 44×44px; destructive confirmation names the record; form errors sit beside fields; currencies show original amount, rate and rate time when converted. Phone forms are one column; no page-level horizontal scrolling.

Initial interface copy is Vietnamese-first. Use visible labels (not placeholder-only labels), consistent Vietnamese date/currency formatting for the selected account/record timezone, and plain validation messages.

## Page inventory

### 1. Login — `/login`

**Requirements:** AUTH-03, AUTH-06, UXR-AUTH. **Flow:** F-02.

- **Layout/components:** public auth shell, email/password fields, password visibility control if supported, primary Login button, links to Register and Forgot password, alert region.
- **Interactions:** submit credentials; generic invalid-credentials feedback; after success route to Dashboard or original protected destination; never identify which credential was wrong.
- **States:** Default: blank form; Loading: submit feedback; Empty: N/A; Error: generic credential/server error; Success: route away after session established; Disabled: submit while invalid or pending.
- **Responsive:** narrow centered form, full-width controls on phone, comfortable margins, no desktop app navigation.

### 2. Register — `/register`

**Requirements:** AUTH-01, AUTH-02, AUTH-05, UXR-AUTH. **Flow:** F-01.

- **Layout/components:** email, password, password confirmation only if required by validation design; password-rule helper, submit, Login link, error summary/inline errors.
- **Interactions:** validate minimum 8 chars with uppercase/lowercase/digit; server handles case-insensitive duplicate email; after successful registration show confirmation and route to Login.
- **States:** Default: registration form; Loading: submit pending; Empty: N/A; Error: malformed email/password, duplicate email, service failure; Success: account-created notice then Login; Disabled: invalid or pending.
- **Responsive:** same public auth shell as Login; one column on all widths.

### 3. Verify email — `/verify-email`

**Requirements:** UXR-AUTH. **Flow:** F-01.

- **Layout/components:** concise status panel, verify action when link-driven, link to Login; do not display token.
- **Interactions:** validate token; confirmation on success; expired/invalid state after 15 minutes. Whether verification gates private access remains **Pending**.
- **States:** Default: processing/awaiting verification; Loading: token check; Empty: N/A; Error: expired/invalid token or delivery issue; Success: verified confirmation and Login link; Disabled: verification action while checking or when token is expired.
- **Responsive:** single-column status card; content readable without relying on a wide dialog.

### 4. Forgot password — `/forgot-password`

**Requirements:** UXR-AUTH. **Flow:** F-03.

- **Layout/components:** email field, submit, Login link, generic acknowledgement region.
- **Interactions:** request reset; response must not reveal whether an email is registered.
- **States:** Default: email form; Loading: request pending; Empty: N/A; Error: validation/rate/network error with safe wording; Success: generic “if account exists” acknowledgement; Disabled: invalid or pending.
- **Responsive:** public auth shell, one column.

### 5. Reset password — `/reset-password`

**Requirements:** UXR-AUTH. **Flow:** F-03.

- **Layout/components:** new password + confirmation fields, password rule, submit, token-expired panel.
- **Interactions:** token expires after 15 minutes; successful reset confirms and routes to Login. Do not assume reset revokes all other sessions; only Change password explicitly does.
- **States:** Default: reset form if token valid; Loading: token check/save; Empty: N/A; Error: mismatch, policy failure, invalid/expired token, request failure; Success: password reset confirmation; Disabled: expired token, invalid form or pending.
- **Responsive:** public auth shell, one column.

### 6. Dashboard — `/dashboard`

**Requirements:** DASH-01…05, UXR-FX, UXR-BUDGET, UXR-DASH. **Flow:** F-11.

- **Layout/components:** summary cards for active subscriptions, converted monthly cost, monthly cap status and warranties expiring soon; upcoming preview up to 3; View all link; currency source/rate timestamp detail; budget alert.
- **Interactions:** open linked record; view all upcoming; show cap warning before save in the originating add flow and post-save overage amount. Dashboard is not a separate place to edit the cap; Account settings owns that setting.
- **States:** Default: populated summaries; Loading: card/list skeletons; Empty: zero-data dashboard with relevant module links; Error: per-section retry; Success: refreshed data after mutations; Disabled: links/actions unavailable during route transition or for unavailable record.
- **Responsive:** desktop grid; phone one/two-column compact metrics with upcoming early in scroll; no wide chart; tablet can use intermediate grid.

### 7. Upcoming — `/upcoming`

**Requirements:** UPC-01…05, BR-05, BR-07…09, UXR-NOTIFY, UXR-DATETIME. **Flow:** F-11, F-14.

- **Layout/components:** sections for overdue subscriptions, due today, upcoming subscriptions, warranties expiring soon and expired warranties; row/card includes date/time, name, type, status and relevant amount; direct detail link.
- **Interactions:** sort by due instant; render due time in record timezone and reminder schedule in account timezone; active subscription supports Mark as renewed; use labels alongside color.
- **States:** Default: grouped sections; Loading: section skeletons; Empty: no upcoming/overdue items; Error: section-level retry; Success: refreshed state after renewal/edit; Disabled: renewal for PAUSED/CANCELLED; actions for deleted records.
- **Responsive:** desktop grouped lists/table; phone vertical chronological cards with visible section labels; tablet adapts columns.

### 8. Subscription list — `/subscriptions`

**Requirements:** SUB-02, SUB-07, SUB-09, UXR-LIST, UXR-LIFECYCLE. **Flow:** F-05.

- **Layout/components:** page heading, Add Subscription, name search, filters for name/amount range/due range/start-date range, active-filter clear action, status text, desktop table, phone cards, pagination if list is paginated.
- **Interactions:** changing filters updates results; distinguish no records from no matches; Add opens create form; row/card opens detail; link to Deleted subscriptions.
- **States:** Default: owner-scoped records; Loading: list skeleton; Empty: no subscriptions with Add action; Error: list retry; Success: filter or mutation result; Disabled: submit/apply while request pending; invalid range has inline error.
- **Responsive:** desktop table; phone cards and compact filter sheet; no horizontal page scroll.

### 9. Add/edit subscription — `/subscriptions/new`, `/subscriptions/:id/edit`

**Requirements:** SUB-01, SUB-03, SUB-05…07, SUB-10, BR-03…07, BR-09, BR-11…13, UXR-DATETIME, UXR-FX, UXR-BUDGET. **Flow:** F-06, F-08.

- **Layout/components:** name, provider, category, amount, currency, cycle, next billing datetime, start date, status, reminder days, timezone, notes; converted amount/rate/time; field/helper/error components; Save/Cancel; budget warning.
- **Interactions:** defaults use account currency/timezone; blank time means 00:00; start date cannot be future; due date may be future; show field limits (usual 30–50 chars, exact per-field values pending); warn before save if cap reached/exceeded, allow save, then show overage. Status save logs old/new, actor and time.
- **States:** Default: create defaults/edit values; Loading: load edit record or save; Empty: N/A; Error: field-level validation, FX unavailable, authorization/not-found, save failure; Success: saved notice and return/detail navigation; Disabled: Save while invalid/pending; renewal/status actions disabled where status disallows.
- **Responsive:** desktop may use two columns by related field groups; phone one column/full-page, actions remain reachable and do not cover last field.
- **Pending:** exact category values, max amount/field lengths, FX rounding/no-cache behavior, and whether status change has a confirmation are unresolved.

### 10. Subscription detail — `/subscriptions/:id`

**Requirements:** SUB-02, SUB-08, BR-01…07, BR-13…14, UXR-DATETIME, UXR-LIFECYCLE. **Flow:** F-07…09.

- **Layout/components:** name/status header, amount in original/default currency with rate/time, cycle, due datetime/timezone, reminder, metadata, history timeline, Edit, Mark as renewed, Delete.
- **Interactions:** renew displays expected next due datetime before confirmation; status action labels are user-maintained; Delete opens identifying confirmation; history shows changes with actor/time and before/after values.
- **States:** Default: record and history; Loading: detail/history skeleton; Empty: N/A; Error: not found (including non-owner ID) or request failure; Success: update/renew feedback; Disabled: Renew unless ACTIVE; edit/delete for `DELETED`; pending actions.
- **Responsive:** stacked summary and metadata on phone; history below details; actions remain keyboard/touch reachable.

### 11. Deleted subscriptions — `/subscriptions/deleted`

**Requirements:** UXR-LIFECYCLE, BR-01, BR-14. **Flow:** F-09.

- **Layout/components:** deleted list with name, deleted timestamp, restore-until timestamp, status and View history; Restore button while within 7 days.
- **Interactions:** restore confirmation/result; after seven days disable restore but retain read-only record/history indefinitely.
- **States:** Default: deleted records; Loading: list skeleton; Empty: no deleted records; Error: retry; Success: restored confirmation and list refresh; Disabled: restore window passed or request pending.
- **Responsive:** table on desktop, cards on phone.

### 12. Warranty list — `/warranties`

**Requirements:** WAR-02, WAR-07, BR-08…10, UXR-LIST, UXR-LIFECYCLE. **Flow:** F-10.

- **Layout/components:** Add Item, name search, filters for name/price range/warranty-end range/purchase-date range, asset, brand/model, purchase/end datetime, derived status, desktop table, phone cards, Deleted link.
- **Interactions:** status text accompanies color; open detail; filters apply to owner-scoped records.
- **States:** Default: all active records; Loading: list skeleton; Empty: no warranties with Add action; Error: retry; Success: filter/mutation result; Disabled: invalid range/pending request.
- **Responsive:** desktop table/grid; phone card list with end datetime and status prominent; compact filter sheet.

### 13. Add/edit warranty — `/warranties/new`, `/warranties/:id/edit`

**Requirements:** WAR-01, WAR-03, WAR-05…06, BR-08…10, UXR-DATETIME, UXR-LIFECYCLE. **Flow:** F-10.

- **Layout/components:** asset name, category, purchase datetime, warranty-end datetime, optional brand/model/seller/serial/price/currency/notes, timezone, Save/Cancel, field validation.
- **Interactions:** blank time defaults to 00:00; purchase date cannot be future; end cannot precede purchase; optional purchase price requires currency; show a success notification after save.
- **States:** Default: create/edit values; Loading: edit load/save; Empty: N/A; Error: invalid date order, future purchase, currency/price mismatch, request failure; Success: saved confirmation; Disabled: invalid/pending submit.
- **Responsive:** desktop two columns if readable; phone single-column form with safe-area-aware actions.

### 14. Warranty detail — `/warranties/:id`

**Requirements:** WAR-02, BR-01, BR-08…10, BR-14, UXR-DATETIME, UXR-LIFECYCLE. **Flow:** F-09, F-10.

- **Layout/components:** asset identity, purchase/end datetime and timezone, derived `UNDER_WARRANTY`/`EXPIRING_SOON`/`EXPIRES_TODAY`/`EXPIRED`, optional data, history, Edit/Delete.
- **Interactions:** status recalculates from end datetime; delete confirmation names asset; history shows before/after, actor and timestamp.
- **States:** Default: record; Loading: detail/history skeleton; Empty: N/A; Error: not found/non-owner or request failure; Success: saved/deleted/restored feedback; Disabled: edit/delete on deleted record; restore eligibility appears in deleted view.
- **Responsive:** stacked sections; status and end datetime first on phone.

### 15. Deleted warranties — `/warranties/deleted`

**Requirements:** BR-01, BR-14, UXR-LIFECYCLE. **Flow:** F-09.

- **Layout/components/interactions:** parallel to Deleted subscriptions, with asset name/end date and deleted/restore timestamps; history remains readable indefinitely; Restore only for first seven days.
- **States:** Default: deleted records; Loading: skeleton; Empty: none deleted; Error: retry; Success: restored confirmation; Disabled: expired restore window or pending.
- **Responsive:** desktop table, phone cards.

### 16. Account settings — `/account/settings`

**Requirements:** AUTH-04, BR-03, BR-09, BR-11, UXR-FX, UXR-BUDGET, UXR-DATETIME. **Flow:** F-12.

- **Layout/components:** default currency selector, account timezone selector, one monthly spending limit, Save action; current values and rate context where a conversion is shown.
- **Interactions:** changing default currency converts the stored cap; show original and converted value/rate/time before save as explanatory feedback; account timezone is fallback for records without override.
- **States:** Default: saved settings; Loading: initial load/save; Empty: N/A; Error: invalid currency/timezone, FX unavailable, save failure; Success: settings saved; Disabled: save pending/invalid; cap must not be silently lost during currency change.
- **Responsive:** grouped single-column settings sections on phone; wider layout on desktop.
- **Pending:** rate snapshot/rounding and behavior when no saved rate exists.

### 17. Change password — `/account/security`

**Requirements:** UXR-AUTH. **Flow:** F-04.

- **Layout/components:** new password, confirmation, password rule, submit. Re-authentication with the current password may be included if required by the auth design; the product requirement does not specify that step.
- **Interactions:** validate 8+ chars including uppercase/lowercase/digit; after success revoke every active session, show confirmation and route to Login.
- **States:** Default: form; Loading: verify/save; Empty: N/A; Error: wrong current password, policy/confirmation mismatch, request failure; Success: password changed and sessions revoked; Disabled: invalid/pending.
- **Responsive:** single column public-style form within authenticated shell.

### 18. One-time expense entry — `/expenses/new` (P1 placeholder)

**Requirements:** BR-11, BR-15, UXR-BUDGET. **Flow:** F-13.

- **Layout/components:** entry form and budget warning, but the field set is not approved. Do not ship a guessed field list.
- **Interactions:** warn before saving a record that touches/exceeds the cap; permit save; after save report overage.
- **States:** Default/loading/error/success/disabled follow the shared patterns. Empty: N/A for the entry form; an expense list/empty state is not specified yet.
- **Responsive:** eventual form should be one column on phone, but exact controls await OQ-01.
- **Pending:** create/edit/delete, fields, date/currency handling and list/history.

## Cross-page exception and disabled-state matrix

| Condition | UI behavior | Requirement |
|---|---|---|
| Visitor opens protected route or session expires | Redirect to Login; no private data flash; preserve return path only if safely supported. | AUTH-06 |
| Record belongs to another owner / invalid ID | Generic not-found page; no confirmation that it exists. | BR-01 |
| No list records vs. search/filter returns none | Different empty and no-results messages; reset filters from no-results. | UXR-LIST |
| FX provider fails with saved rate | Continue with last saved rate and disclose its timestamp. | UXR-FX |
| FX fails without any saved rate | Behavior is unresolved; do not silently assume a rate or combine currencies. | OQ-09 |
| Renewal attempted on PAUSED/CANCELLED | Disable action with reason; server still rejects. | SUB-07, BR-02, BR-06 |
| Delete confirmation canceled | Return to unchanged detail/list. | UXR-LIFECYCLE |
| Restore after seven days | Keep history viewable; disable restore. | UXR-LIFECYCLE |
| New/edit action reaches/exceeds budget | Show pre-save warning; allow continuation; after successful save show overage. | UXR-BUDGET |
| Reset/verification token older than 15 minutes | Show expired-token state; do not accept token. | UXR-AUTH |
| Notification delivery failure | Do not show delivery success; retry/deduplication policy remains pending. | UXR-NOTIFY, OQ-07 |
| Date/time field has no time entered | Use 00:00 in the applicable record timezone. | UXR-DATETIME |

## Responsive acceptance recommendation

- **Phone:** 360×800 and 390×844; bottom nav remains usable; cards replace wide tables; forms remain one column; no horizontal page scroll; controls around 44×44px.
- **Tablet:** 768×1024; keep information readable and navigation compact. This target may be delivered after desktop/phone.
- **Desktop:** 1024×768 and 1440×900; desktop is prioritized; table scanning and persistent sidebar remain usable.
- All states (loading, empty, error, success, disabled) must remain understandable at each supported width. Do not rely on hover-only actions.
