# 12 – Nuxt UI Design Prototype and Adoption Plan

## 1. Decision

**Prototype framework:** Nuxt UI v4.

**Design priority:** High. The prototype should demonstrate a distinctive, polished MyRenewals visual identity rather than simply showing default component examples.

**Current status:** Approved for prototype. Not yet approved as the only production UI framework. Element Plus remains untouched on the baseline branch until the acceptance gate in Section 10 passes.

**Version baseline:** Nuxt UI v4.13.1 is the latest release listed in the official release documentation reviewed on 8 December 2026 (released 23 November 2026). Confirm compatibility with the repository's Nuxt version at implementation time and commit the package lockfile.

## 2. Prototype goals and boundaries

### Goals

1. Prove that Nuxt UI can produce the intended modern personal-finance SaaS visual direction.
2. Validate desktop and phone compositions for three core screens: Dashboard, Subscription List, and Subscription Form.
3. Validate the fit of the Nuxt UI dashboard shell, table, form, inputs, date control, badges, menus, and feedback components.
4. Test design-token and component-slot customization without rebuilding the component library.
5. Estimate implementation effort, dependency overhead, production build impact, and usability before removing Element Plus.

### Not in scope

- Real authentication or production API integration.
- Real database writes or migration work.
- Warranty and Upcoming pages beyond shell navigation placeholders.
- Charts requiring a separate charting dependency.
- Dark mode polish, animation work, or mobile native packaging.
- Replacing every Element Plus screen in the project before the gate is approved.

Use deterministic mock data. Interactions should be real within the prototype where practical: page navigation, search/filter state, form validation, currency/cycle selection, and a success toast. Do not present mock actions as persisted production data.

## 3. Visual direction

**Product style:** Modern Minimal Personal SaaS — warm, calm, precise, and more consumer-product than enterprise-admin.

Principles:

- Clear typography and generous whitespace.
- Restrained blue primary accent, neutral surfaces, and semantic status colors.
- Light surface hierarchy with subtle borders; avoid heavy shadows and excessive gradients.
- Clear numeric hierarchy for recurring costs and dates.
- Service identity should be represented by a logo when licensed/available, otherwise a consistent icon/initial tile. Do not invent brand logos.
- Status must always have text; color alone is insufficient.
- Use consistent 8px-based spacing and 10–14px corner radii.
- Prefer short transitions; respect `prefers-reduced-motion`.

### Initial design tokens

| Token | Initial value / intent |
|---|---|
| Brand primary | `#356AE6` (define a full Tailwind `brand` palette around this 500 shade) |
| App background | `#F7F8FA` |
| Card surface | `#FFFFFF` |
| Main text | `#172033` |
| Secondary text | `#667085` |
| Border | `#E6EAF0` |
| Success | `#16A36A` |
| Warning | `#D99016` |
| Danger | `#D64545` |
| Card radius | 12–14px |
| Control height | 40–44px desktop; at least 44px touch target on phone |
| Font | Inter with Noto Sans/system fallback; avoid downloading multiple font families |

These are starting tokens, not immutable branding. Tune hue, contrast, radius, and density during visual review, then centralize the final values.

Use Nuxt UI semantic classes (`bg-default`, `bg-elevated`, `border-default`, `text-highlighted`, `text-muted`, `text-primary`, etc.) for component surfaces and text. Use raw hex values only in the token definition, not throughout page templates.

## 4. Screen A – Dashboard

### Desktop: 1280–1440px reference

**Layout**

- App shell: left sidebar approximately 240–256px; content fills remaining width.
- Main content max width approximately 1440px; horizontal padding 28–32px; vertical spacing 24px.
- Top bar contains page title, concise greeting/context, user menu, and one primary `Add subscription` action.
- First row: four summary cards — Active subscriptions; Monthly equivalent grouped by currency; Renewals in next 7 days; Warranties expiring in 30 days.
- Monthly cost must never combine different currencies. Render a separate amount row per currency, for example VND and USD.
- Main content grid: 7/5 split. Left: upcoming renewals timeline/list. Right: warranty alerts and compact recurring-cost breakdown.
- Lower section: recently updated/active subscriptions with a `View all` link.

**Visual hierarchy**

- The most important monetary metric is prominent but does not dominate the whole page.
- Date and urgency labels are scannable.
- “Due today”, “In 3 days”, and “Expired” use semantic badges with text.
- Use simple horizontal bars/progress indicators only when they explain a proportion. No pie chart for mixed currencies.

**Empty state**

- Explain that no subscriptions/assets have been added.
- Show two clear actions: Add subscription and Add warranty.
- Keep the dashboard useful rather than showing empty chart axes.

### Phone: 360–430px reference

- Single-column scroll.
- Compact top app bar with page title and menu toggle.
- Summary cards use a 2-column grid where labels and values remain readable; if a metric is currency-grouped, allow the card to span both columns.
- Place the next 7 days list immediately after summary cards.
- Warranty alerts follow, then recent subscriptions.
- Primary Add action appears in the page header as a compact button or clearly labelled icon button; do not cover content with a floating action button.
- Avoid charts and wide tables. Use compact lists/cards.
- Maintain 16–20px side padding and touch targets around 44px.

### Dashboard prototype acceptance

- The user can identify current active subscriptions, per-currency recurring cost, next renewal, and warranty risks within a few seconds.
- No false combined currency total appears.
- Desktop hierarchy remains balanced; phone page has no horizontal scrolling.

## 5. Screen B – Subscription List

### Desktop

**Header and toolbar**

- Page title `Subscriptions`, short supporting text, and primary `Add subscription` button.
- Search input with clear affordance.
- Status filter (All / Active / Paused / Cancelled) and optional category filter.
- Result count and sorting control.

**Table columns**

1. Service: icon/initial tile, service name, provider/category secondary text.
2. Amount: amount and currency; billing cycle appears as secondary text.
3. Next billing: absolute date and relative label.
4. Status: text badge.
5. Actions: row menu with View/Edit/Delete; destructive action requires confirmation.

Use `UTable` backed by its TanStack Table API for sorting, filtering, pagination, and row actions. Keep the prototype dataset small but verify the API shape and custom cell slots. Do not add a second table package.

### Phone

- Search spans full available width.
- Status filters are horizontally scrollable chips or a compact filter trigger; page itself must not scroll horizontally.
- Replace the table with stacked subscription cards.
- Card top row: service icon/initial tile, service name, status badge.
- Middle: amount + billing cycle; next billing date + relative urgency.
- Bottom/trailing area: visible Edit action or an accessible overflow menu with a minimum 44px hit area.
- Add button remains visible near the page title; no need for a persistent floating button.

### States

- Loading: skeleton rows/cards with stable dimensions.
- Empty: explain no subscriptions; primary Add action.
- No search results: show clear-filter action.
- Error: concise error message and retry action.
- Paused/Cancelled records remain visible when their corresponding filter is selected; they do not appear in active upcoming totals.

### Subscription list acceptance

- Search and status filter update the displayed mock rows correctly.
- Sorting by next billing and amount works on desktop.
- Phone shows cards, not a horizontally scrolling table.
- Actions are keyboard and touch accessible.

## 6. Screen C – Subscription Form

The prototype must support both create and edit presentation, even if the first route only demonstrates create mode.

### Desktop

- Use a dedicated route/page, not a small centered modal. This gives enough space for service identity and billing details and provides a clean route for deep linking.
- Page width approximately 900–1040px.
- Header includes breadcrumb/back link, `New subscription` title, and short description.
- Form is split into two visual sections or cards:
  - **Service details:** name, provider, category, notes.
  - **Billing details:** amount, currency, billing cycle, next billing date, status, reminder lead time.
- Two-column grid for paired short fields; long notes and service name span full width.
- Footer actions: Cancel (secondary) and Save subscription (primary). On long forms, a sticky action row is acceptable if it does not obscure fields.

### Phone

- Single-column layout with 16–20px horizontal padding.
- Section cards/headers remain visually distinct but do not create nested cards for every field.
- Amount and currency may share a row only if each control retains sufficient width; otherwise stack.
- Billing cycle uses a segmented control if readable, otherwise a select.
- Date field uses `UInputDate` or another tested touch-usable Nuxt UI date input. Validate actual keyboard/date-picker behavior on Android Chrome and iOS Safari; do not assume desktop behavior transfers to mobile.
- Save/Cancel actions are full-width or stacked. A sticky bottom action bar may be used with safe-area padding and must not cover the last field.
- On validation errors, scroll/focus to the first invalid field and show the error near that field.

### Validation and interaction

- Required: name, amount, currency, billing cycle, next billing date.
- Amount must be positive and fit the currency precision rules.
- Reminder days must be within 0–90.
- Status must be one of the supported enum values.
- Use `UForm` + Zod for the prototype's client validation. Production Nitro endpoints must independently validate request data with Zod.
- Save shows a success toast and a prototype-only confirmation; do not claim that mock data was written to the real database.

### Subscription form acceptance

- Form is readable and operable at 360px without browser zoom.
- Each field has a visible label and clear required/error state.
- Currency, billing cycle, amount, and date can be changed by touch and keyboard.
- Save/Cancel stay visible or reachable without obscuring inputs.

## 7. App shell and responsive navigation

Use Nuxt UI's dashboard components as the initial shell:

- `UDashboardGroup`: provides the dashboard context and sidebar state.
- `UDashboardSidebar`: primary navigation and brand area; fixed/persistent on desktop and compact on tablet. Phone uses the approved four-destination bottom navigation with safe-area spacing.
- `UDashboardPanel`: main page panel.
- `UDashboardNavbar`: page title, mobile navigation toggle, contextual actions.

Primary navigation:

1. Dashboard
2. Subscriptions
3. Warranties
4. Upcoming

Place account/profile and future Settings in the sidebar footer or user menu. On phone, use the approved bottom navigation for Dashboard, Subscriptions, Warranties, and Upcoming; do not replace it with a drawer.

## 8. Component architecture

Use feature-oriented components. Nuxt UI owns generic interaction primitives; MyRenewals owns product-specific compositions and domain presentation.

```text
app/
├── app.config.ts
├── assets/css/main.css
├── layouts/
│   ├── dashboard.vue
│   └── auth.vue
├── pages/
│   ├── index.vue                         # Dashboard
│   ├── subscriptions/index.vue
│   ├── subscriptions/new.vue             # Prototype form route
│   └── subscriptions/[id]/edit.vue       # Edit route after prototype
├── components/
│   ├── layout/
│   │   ├── AppBrand.vue
│   │   ├── AppSidebarNav.vue
│   │   └── AppUserMenu.vue
│   ├── dashboard/
│   │   ├── DashboardSummaryGrid.vue
│   │   ├── CurrencySpendCard.vue
│   │   ├── UpcomingRenewalsList.vue
│   │   └── WarrantyAlertsCard.vue
│   ├── subscriptions/
│   │   ├── SubscriptionToolbar.vue
│   │   ├── SubscriptionTable.vue
│   │   ├── SubscriptionCardList.vue
│   │   ├── SubscriptionCard.vue
│   │   ├── SubscriptionStatusBadge.vue
│   │   └── SubscriptionForm.vue
│   └── shared/
│       ├── EmptyState.vue
│       └── PageSectionHeader.vue
├── composables/
│   └── usePrototypeData.ts               # Local fixture state only
└── mocks/
    └── subscriptions.ts
```

Guidelines:

- Do not wrap every Nuxt UI component in an application component. Use `UButton`, `UInput`, `USelect`, `UBadge`, `UCard`, etc. directly when no MyRenewals-specific behavior is needed.
- Create components when they encode product meaning, repeat a domain pattern, or isolate a responsive composition.
- Keep the desktop `UTable` and phone `SubscriptionCardList` as separate presentations over the same typed data.
- Keep mock data in one typed fixture/composable, not duplicated across pages.
- Do not put API/database imports in the prototype components.
- Avoid prop drilling through many levels; use local page composition and composables before introducing a global store.

## 9. Installation and configuration

### Preconditions

- Work in a dedicated branch or disposable worktree, for example `feat/nuxt-ui-design-prototype`.
- Confirm Node and Nuxt versions; Nuxt UI v4.13.1 is the prototype baseline, and the project must be on a compatible Nuxt 4 version.
- Keep the existing Element Plus setup unchanged on the baseline branch.
- Do not edit CI/CD, deployment, `.env*`, TypeScript, lint, or formatting configuration as part of this prototype unless separately approved.

### Install dependencies

```bash
npm install @nuxt/ui@^4.13.1 tailwindcss @iconify-json/lucide
npm install @internationalized/date
```

Zod is already part of the approved MyRenewals backend validation stack. If it is not present in the actual package, install it explicitly:

```bash
npm install zod
```

The `@internationalized/date` dependency is needed only if application code directly imports `CalendarDate` or related date utilities for `UInputDate`. Keep direct imports explicit rather than relying on transitive packages.

### Nuxt configuration

Add Nuxt UI to the `modules` array and register the main stylesheet. Preserve existing unrelated Nuxt configuration:

```ts
export default defineNuxtConfig({
  modules: [
    // Keep other approved modules here.
    '@nuxt/ui'
  ],
  css: ['~/assets/css/main.css']
})
```

Do not register `@tailwindcss/vite` or `@nuxtjs/tailwindcss` for this Nuxt UI v4 setup. Do not manually add `@nuxt/icon`, `@nuxt/fonts`, or `@nuxtjs/color-mode` to the module list unless there is a separately approved reason; Nuxt UI registers these integrations automatically.

### Main stylesheet

Create or update `app/assets/css/main.css`:

```css
@import "tailwindcss";
@import "@nuxt/ui";

@theme static {
  --font-sans: "Inter", "Noto Sans", ui-sans-serif, system-ui, sans-serif;

  --color-brand-50: #f0f4ff;
  --color-brand-100: #dce7ff;
  --color-brand-200: #bdd0ff;
  --color-brand-300: #8caeff;
  --color-brand-400: #5a88f2;
  --color-brand-500: #356ae6;
  --color-brand-600: #2b59cc;
  --color-brand-700: #244ba8;
  --color-brand-800: #203f85;
  --color-brand-900: #1d376d;
  --color-brand-950: #14264c;
}
```

If Inter/Noto Sans are not loaded by the app's font setup, the system fallback remains usable. Avoid adding a remote font dependency solely for the prototype if it noticeably hurts startup or rendering.

### Semantic Nuxt UI theme

Create or update `app/app.config.ts`:

```ts
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'brand',
      neutral: 'slate',
      success: 'green',
      warning: 'amber',
      error: 'red',
      info: 'blue'
    }
  }
})
```

Use semantic color props and token classes in components. Do not scatter raw color values across Vue templates. Keep the CSS palette and `app.config.ts` aliases in sync.

### Prototype-only removal rules

On the isolated prototype branch, remove Element Plus from that branch's active UI setup only if necessary to avoid plugin/style collisions. Do not merge the removal to the baseline branch before acceptance.

After acceptance, in a separate reviewed migration change:

1. Remove `@element-plus/nuxt` from Nuxt modules.
2. Remove `element-plus` and `@element-plus/nuxt` packages if no longer used.
3. Remove Element Plus style imports, resolvers, auto-import configuration, and Element-specific CSS overrides.
4. Remove `@tailwindcss/vite` if it was only installed to run Tailwind v4; keep Tailwind via the Nuxt UI CSS import.
5. Check for Element Plus components and replace them feature by feature with Nuxt UI or product-specific components.
6. Run type-check, tests, lint, and production build; visually recheck all supported viewports.

Do not perform these cleanup steps before the prototype has been accepted.

## 10. Prototype workflow and acceptance gate

### Prototype sequence

1. Create an isolated branch/worktree.
2. Install Nuxt UI v4 and configure Tailwind v4 using the documented setup.
3. Build the shared dashboard shell and semantic design tokens.
4. Build Dashboard with mock data at desktop and phone widths.
5. Build Subscription List with desktop `UTable` and phone cards.
6. Build Subscription Form with Zod validation and touch-tested date input.
7. Test empty, loading, validation, success, and no-results states.
8. Run production build and record bundle/build measurements.
9. Review screenshots at the required viewport sizes.
10. Score the result and make an explicit adopt/reject decision.

### Weighted scorecard

Score each category from 1 to 5, multiply by its weight, and normalize to 100.

| Category | Weight | What to inspect |
|---|---:|---|
| Visual quality / design control | 25% | Brand identity, typography, spacing, color hierarchy, component customization; does not look like untouched default UI |
| Responsive quality | 20% | Desktop/tablet/phone composition, no overflow, usable interactions at 360px |
| Usability and accessibility | 15% | Labels, focus, keyboard, touch targets, contrast, status text, validation clarity |
| Component fit and delivery speed | 15% | Table, Form, Date, Select, Navigation, toast, skeleton; amount of custom code needed |
| Consistency and maintainability | 10% | Reusable domain compositions, tokens, clear component boundaries, no duplicated primitive layer |
| Runtime/build impact | 10% | Production build succeeds, no unnecessary chart/animation dependencies, compare generated JS/CSS and build duration against a comparable baseline when available |
| AI-agent implementation quality | 5% | Agent follows conventions, generates typed code, does not duplicate library primitives, changes are easy to review |

**Review decision:** the weighted score is supporting information, not a numeric pass/fail gate. The human reviewer weighs visual quality, personal needs, and the recorded responsive/accessibility evidence; production use still requires explicit owner approval.

### Mandatory checks

- Viewports: 360×800, 390×844, 768×1024, 1024×768, and 1440×900.
- No page-level horizontal overflow at any viewport.
- Sidebar/navigation is operable by touch and keyboard.
- Table is replaced by cards on phone; no forced horizontal scroll for the main task.
- Form can be completed at 360px without zoom; date control tested in Android Chrome and iOS Safari where available.
- Required and invalid fields show visible, understandable errors.
- Loading, empty, error, no-result, and success states are present.
- Contrast and focus indicators are visibly acceptable.
- `npm run build` succeeds; record warnings and output size.
- Mock data is clearly marked as prototype data and does not imply database persistence.

### Comparison method

If an Element Plus implementation of these same screens exists, compare both implementations using the same data, viewport sizes, content density, browser, and production-build mode. Record:

- Time from clean install to first working screen.
- Time to complete the three screens.
- Number of custom domain components and amount of custom CSS.
- Production JS/CSS output or analyzer report, excluding source maps.
- Build duration on the same machine and Node version.
- Screenshot review and usability issues.

Do not claim one framework is faster/lighter based only on npm package count or subjective impressions. If there is no equivalent Element Plus implementation, record the Nuxt UI baseline and compare after the first existing screen is available; visual acceptance remains the primary gate because design is the stated priority.

## 11. Decision outcomes

### Adopt Nuxt UI

- Merge the prototype design decisions.
- Remove Element Plus in a separately reviewed cleanup change.
- Update README, package dependencies, global UI rules, and all UI implementation references.
- Use Nuxt UI as the only component framework in MVP screens.

### Reject or defer Nuxt UI

- Keep Element Plus in the main branch.
- Record failed criteria and screenshots.
- Do not mix two UI frameworks in production.
- Consider one focused refinement pass; if still unsuccessful, create a separate shadcn-vue prototype only after approval.

## 12. Coding-agent prompt for the prototype

```text
You are the Senior Nuxt UI Designer/Engineer for MyRenewals.

Goal: build a design-first prototype using Nuxt UI v4 and Tailwind CSS v4.
Do not implement real authentication, Nitro APIs, database access, or production CRUD.
Use typed local mock data only.

Build exactly these screens:
1. Dashboard
2. Subscription List
3. Subscription Form (create mode, with edit-ready composition)

Each screen must have a desktop and phone composition. Use a responsive shared shell with a desktop sidebar and Nuxt UI dashboard navbar/sidebar behavior; use the approved four-destination bottom navigation on phone.

Visual direction: modern minimal personal SaaS, design-first, restrained blue accent (#356AE6), neutral surfaces, clear typography, high-quality spacing, subtle borders, 12–14px card radius. Avoid generic untouched admin-template appearance.

Use Nuxt UI primitives for generic behavior. Create app-specific components only for domain patterns. Use UTable on desktop and subscription cards on phone. Use UForm + Zod for validation. Do not add charting or animation libraries.

Requirements:
- No horizontal page overflow at 360, 390, 768, 1024, and 1440 CSS px.
- All controls have labels and accessible names.
- Touch targets are approximately 44px or larger on phone.
- Show loading, empty, error, no-result, validation, and success states.
- Do not pretend mock data is persisted.
- Keep semantic tokens centralized in app/app.config.ts and app/assets/css/main.css.
- Do not add Element Plus components to these prototype screens.

Before editing, inspect package versions and current Nuxt configuration. Work only in the approved prototype branch. Report planned files and changes, then wait for approval. After implementation, run type-check/build and provide a viewport checklist, screenshots, known issues, and a filled scorecard. Do not remove Element Plus from the baseline branch; adoption requires the documented acceptance gate.
```

## 13. Official references

- Installation: https://ui.nuxt.com/docs/getting-started/installation/nuxt
- Design system: https://ui.nuxt.com/docs/getting-started/theme/design-system
- Releases: https://ui.nuxt.com/docs/releases
- DashboardGroup: https://ui.nuxt.com/docs/components/dashboard-group
- DashboardSidebar: https://ui.nuxt.com/docs/components/dashboard-sidebar
- DashboardPanel: https://ui.nuxt.com/docs/components/dashboard-panel
- DashboardNavbar: https://ui.nuxt.com/docs/components/dashboard-navbar
- Table: https://ui.nuxt.com/docs/components/table
- Form: https://ui.nuxt.com/docs/components/form
- InputDate: https://ui.nuxt.com/docs/components/input-date
- InputNumber: https://ui.nuxt.com/docs/components/input-number
- Select: https://ui.nuxt.com/docs/components/select
