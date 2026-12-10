# 04 – UX/UI Requirements: Desktop and Phone

## 1. Experience direction

MyRenewals should look like a calm, modern personal finance/productivity dashboard: clean typography, restrained color, clear hierarchy, compact information, and obvious actions. Avoid a dense enterprise admin appearance.

The product is a **responsive web application**. Desktop and phone use the same routes, backend, account, and frontend codebase. Do not create a separate native mobile app as part of the MVP.

## 2. Responsive strategy

Prioritize desktop, then adapt the same routes to phone; tablet refinement may follow. Phone remains a required core experience.

| Viewport | Target | Layout behavior |
|---|---|---|
| Phone | 360–767 CSS px | Single-column content; four-item bottom navigation; cards instead of wide tables; stacked forms |
| Tablet | 768–1023 CSS px | Collapsible sidebar or compact navigation; two-column cards where space allows |
| Desktop | 1024 CSS px and wider | Persistent sidebar; full dashboard grid; tables where they improve scanning |

The breakpoints are starting points, not rigid device definitions. Components should respond to available width.

## 3. Global application shell

### Desktop

- Fixed or sticky left sidebar with product logo/name and primary navigation.
- Main content area with page title, concise supporting text, and primary action.
- User menu in the top area.
- Content constrained to a readable maximum width when appropriate.

### Phone

- Compact top bar with page title, contextual action, and account/avatar menu for settings and logout.
- Fixed bottom navigation contains Dashboard, Subscriptions, Warranties, and Upcoming; preserve safe-area spacing.
- Keep important actions reachable without covering content; avoid a second competing navigation system.
- Avoid hover-only interactions.

### Tablet

- Use a collapsible sidebar or compact navigation rail.
- Keep content readable; avoid squeezing desktop tables into narrow columns.

## 4. Page requirements

### 4.1 Login and Register

- Centered, narrow form panel.
- Clear product identity and short value proposition.
- Labels remain visible; do not rely only on placeholders.
- Password visibility toggle is optional.
- Validation and authentication errors appear next to the relevant form or in a clear alert.
- Phone form fills available width with comfortable margins.

### 4.2 Dashboard

Desktop:
- Summary cards in a responsive grid.
- Active subscription count.
- Monthly equivalent costs in the account's default currency; when converted, show original amount, rate, and update time.
- Warranties expiring soon count.
- Upcoming items section.

Phone:
- One-column or two-column compact summary cards depending on width.
- Upcoming list appears early in the scroll order.
- Avoid wide charts; a simple list or compact visualization is preferred for MVP.
- Each currency is clearly labelled beside its amount.

### 4.3 Subscriptions

Desktop:
- Search/filter toolbar and Add Subscription action.
- Table columns: name/provider, amount, cycle, next billing date, status, actions.
- Status chips must include readable text, not color alone.

Phone:
- Render each subscription as a card containing name, amount/cycle, next billing date, and status.
- Put Edit and More actions in a visible menu/button.
- Avoid horizontal table scrolling for the primary workflow.
- Add Subscription action should remain easy to reach.

### 4.4 Subscription form

- Fields: name, provider, category, amount, currency, billing cycle, next billing date, status, reminder days, notes.
- Use a two-column form on wide screens where it improves readability.
- Use one column on phones.
- Date and select controls must be usable by touch.
- Show validation near the field.
- On phones, use a full-width page or near-full-screen sheet rather than a cramped desktop dialog.

### 4.5 Warranties

Desktop:
- Table or grid with asset, brand/model, purchase date, warranty end date, and derived status.
- Filters for all, under warranty, expiring soon, and expired.

Phone:
- Card list with asset name, brand/model, warranty end date, and status.
- Make the end date and status prominent.
- Do not require horizontal scrolling to understand the record.

### 4.6 Upcoming

- Separate sections for overdue subscriptions, upcoming subscription renewals, warranties expiring soon, and optionally expired warranties.
- Display date and status clearly.
- Use relative labels such as “Today” or “In 5 days” alongside the absolute date.
- Provide a direct action to open the related record.
- On phones, use a vertical chronological list with section labels.

## 5. Design tokens

Use the current selected Direction C and Monthly Statement composition in [`03-design/design-system.md`](03-design/design-system.md); the earlier token values below are superseded.

Use semantic tokens from the design system rather than hardcoding colors. Maintain its contrast and status-label requirements.

## 6. Interaction and accessibility

- Touch targets should be approximately 44×44 CSS px where practical.
- All actions must work with keyboard and pointer/touch.
- Provide visible focus states.
- Do not communicate status using color alone; include labels/icons/text.
- Forms need labels, required indicators, and actionable error messages.
- Confirm destructive delete actions.
- Provide loading indicators and prevent duplicate submissions.
- Provide empty states with a clear next action.
- Provide retry guidance for recoverable errors.
- Avoid hover-only tooltips or controls on phones.

## 7. Responsive acceptance checks

Test at minimum:

- 360×800 phone viewport.
- 390×844 phone viewport.
- 768×1024 tablet viewport.
- 1024×768 small desktop viewport.
- 1440×900 desktop viewport.

Pass conditions:

- No unintended horizontal page scrolling.
- Navigation remains accessible.
- Forms fit and can be completed without zooming.
- Lists are scannable and actions are reachable.
- Dialogs/sheets fit within the viewport and can scroll internally when needed.
- Text is not clipped or overlapping.
- Browser back/forward navigation behaves as expected.

## 8. Design deliverables before implementation

Create lightweight wireframes for:

1. Desktop app shell and Dashboard.
2. Phone app shell and Dashboard.
3. Subscription list desktop and phone.
4. Subscription form desktop and phone.
5. Warranty list desktop and phone.
6. Upcoming page phone and desktop.

Wireframes can be low fidelity. Confirm page hierarchy and navigation before polishing colors or animations.


## 9. UI implementation guidance

- Nuxt UI v4 is approved for the prototype only. Record the scorecard as supporting evidence; production use requires an explicit human decision and approval, not a numeric score threshold.
- Use Nuxt UI primitives for buttons, inputs, forms, table, badges, menus, dialogs/drawers, navigation, and feedback. Build MyRenewals-specific compositions around them; do not create a competing generic component library.
- Use Tailwind CSS v4 for page composition, spacing, responsive behavior, and product-specific visual styling. Define semantic design tokens once and avoid scattered hardcoded colors.
- Use the Nuxt UI dashboard layout components (`UDashboardGroup`, `UDashboardSidebar`, `UDashboardPanel`, `UDashboardNavbar`) as the starting point for the app shell. Desktop uses a persistent sidebar; tablet may use a compact rail; phone uses the approved four-destination bottom navigation with safe-area spacing.
- Keep the visual layer mobile-first. Desktop subscription tables become cards on phone widths; do not shrink a wide table until it is unreadable.
- Use `UForm` with Zod schemas for client-side feedback, while validating every request again in Nitro server handlers.
- Use Nuxt built-in data composables for server data. Do not add Pinia unless a concrete cross-page client-only state requirement appears.
- Do not add charting or animation libraries for the MVP. Build simple spending indicators with CSS or Nuxt UI progress components only if they improve comprehension.
- Do not use Nuxt UI's fully `unstyled` mode for the prototype. Customize its design tokens and component slots first so accessibility and structural styles are retained.
- Keep Element Plus changes isolated to the prototype branch. Do not mix Element Plus and Nuxt UI controls on the same production screen.
