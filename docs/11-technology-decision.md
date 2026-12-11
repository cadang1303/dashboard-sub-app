# 11 – Technology Review and Decision Record

## 1. Decision summary

For the MyRenewals MVP, use a **single Nuxt fullstack application with Nitro server routes, PostgreSQL (Neon), and Drizzle ORM**. Nuxt UI v4 + Tailwind CSS v4 is approved for the design prototype only; its scorecard supports the human review, and production use requires explicit approval.

The prototype uses Nuxt UI because it is built for Nuxt, uses Reka UI and Tailwind Variants, and includes accessible typed components and dashboard layout primitives. This does not select a production UI framework.

## 2. Application stack and prototype UI

| Layer | Selected technology | Decision |
|---|---|---|
| Runtime | Node.js 22 LTS+ | Keep Node as the server runtime |
| Fullstack framework | Nuxt 4.6+ / Vue 3 | UI and server API in one app |
| Server/API | Nitro `server/api` | Built-in file-based API handlers |
| UI framework | Nuxt UI v4 (prototype only) | Nuxt-native components, Reka UI foundation, themeable slots; production selection remains open |
| Styling | Tailwind CSS v4 | Integrated through Nuxt UI's CSS-first setup |
| Client state | Nuxt data composables | Avoid Pinia until a concrete need appears |
| Validation | Zod | Explicit, reusable schemas; compatible with Nuxt UI Form Standard Schema |
| Auth | `nuxt-auth-utils` | Sealed cookie sessions and password helpers |
| Database | PostgreSQL 17 (Neon) | Vercel functions have no persistent disk; see §2.1 |
| ORM | Drizzle ORM | SQL-like, typed schema/query API |
| Driver | `pg` (node-postgres) | Interactive transactions and row locks over TCP to Neon, Docker and CI alike |
| Migrations | Drizzle Kit | Generate and apply SQL migrations |
| Tests | Vitest | Focus on domain logic and server behavior |
| Icons | Lucide icon collection | Consistent icon style; bundle locally via `@iconify-json/lucide` |

### 2.1 SQLite → PostgreSQL (2026-12)

The MVP started on SQLite with `better-sqlite3`. Deploying to Vercel ruled it out: functions run as many short-lived instances with no persistent disk, so a database file cannot survive or be shared. The app moved to PostgreSQL only, on Neon (one Neon branch per pull request) with Docker `postgres:17` for the local smoke test and PGlite for unit tests. `pg` was chosen over Neon's serverless drivers: `neon-http` has no interactive transactions, and `neon-serverless` (WebSocket) cannot reach plain Docker Postgres. Data started empty; there was no SQLite data migration.

**Version note:** The Nuxt UI release documentation lists v4.13.1, released 23 November 2026. Confirm the current version and Nuxt compatibility at implementation time, then commit the package lockfile. Do not blindly upgrade Nuxt or the rest of the stack just to adopt a newer UI patch.

## 3. UI framework comparison and rationale

| Candidate | Strength for MyRenewals | Trade-off | Decision |
|---|---|---|---|
| Nuxt UI v4 | Nuxt-native module, Tailwind v4 design system, dashboard layout, typed accessible components | Need to learn its component API and verify the three prototype screens | **Prototype target** |
| shadcn-vue | Excellent source-level ownership and visual customization | More component assembly and local component maintenance | Alternative if Nuxt UI fails design gate |
| Naive UI | Familiar ready-made Vue component library and strong TypeScript support | Separate styling system; less Tailwind-first | Not selected |
| PrimeVue | Rich business components, especially tables and forms | Additional styling decisions and version/license review | Not selected |
| Vuetify | Mature component ecosystem | Strong Material identity and separate styling approach | Not selected |
| Quasar | Web/PWA/mobile/desktop application tooling | Larger application framework scope than this Nuxt MVP needs | Not selected |

Nuxt UI is used for the prototype to assess whether its layout primitives and component theming support the intended visual identity. Production adoption remains undecided until the scorecard and human approval.

## 4. Prototype status versus production adoption

- **Prototype decision:** use Nuxt UI v4 for the design prototype covering Dashboard, Subscription List, and Subscription Form on desktop and phone.
- **Production decision:** open. The scorecard is supporting information, not a numeric pass/fail gate; production adoption requires explicit human approval after review.
- Keep the prototype isolated in a branch or disposable worktree. Do not ship screens that mix Element Plus and Nuxt UI.
- Present the scorecard and prototype findings for explicit human review; do not infer production adoption from the score or remove another framework automatically.
- Document any unresolved usability, responsive, accessibility, or visual concerns for the reviewer. Do not switch to shadcn-vue automatically without a separate decision.

## 5. Nuxt UI + Tailwind integration rules

Use the official Nuxt UI v4 Nuxt module setup:

1. Install `@nuxt/ui` and `tailwindcss`.
2. Register `@nuxt/ui` in `nuxt.config.ts`.
3. In the main app stylesheet, import `tailwindcss` followed by `@nuxt/ui`.
4. Define Tailwind v4 design tokens in CSS using `@theme` / `@theme static`.
5. Define semantic UI aliases (primary, neutral, success, warning, error, etc.) in `app/app.config.ts`.

Do not simultaneously register `@tailwindcss/vite` or `@nuxtjs/tailwindcss` for this setup. Do not manually register `@nuxt/icon`, `@nuxt/fonts`, or `@nuxtjs/color-mode` unless a concrete need arises; Nuxt UI's Nuxt module registers the related modules automatically and exposes their configuration through Nuxt config.

Use the locally installed Lucide icon collection so icons are available in production builds without relying on runtime network fetching. If `UInputDate` and `UInputNumber` are used directly, declare `@internationalized/date` / `@internationalized/number` as direct dependencies only when the application imports their APIs directly; avoid depending on undocumented transitive imports.

## 6. Why not NestJS in the MVP?

NestJS is a good framework for larger APIs, teams, dependency injection, and independently deployed backends. It adds a second application, package setup, process, port, cookie/CORS configuration, and more concepts to learn at the same time.

The MVP still teaches backend fundamentals through Nitro: HTTP handlers, request parsing, validation, sessions, authorization, service boundaries, SQL, ORM access, migrations, error handling, and tests. Once this is stable, extracting the same API into NestJS becomes a focused comparison exercise rather than a prerequisite for shipping the product.

## 7. Why PostgreSQL (Neon)?

The MVP first used SQLite (a file, no server). Deployment to Vercel changed that: functions are many short-lived instances with no persistent disk, so the database must be a network service. Neon is managed Postgres with branching, which gives every pull request its own database.

Trade-offs:

- Local development and the smoke test need a Postgres server (Docker `postgres:17`); unit tests use in-process PGlite.
- Migrations run in CI before deploy and must stay backward compatible with the running code.
- Backups: Neon point-in-time restore; `pg_dump` for extra copies.

## 8. UI quality principles

- Build a distinctive visual system rather than using every component's default appearance unchanged.
- Customize through semantic tokens, component slots, and small application-owned compositions.
- Prefer domain-specific feature components over generic wrappers that duplicate Nuxt UI APIs.
- Do not enable `unstyled: true` for the prototype; it removes structural styles and increases the amount of UI code that must be rebuilt.
- Do not add another charting library or animation library for the three-screen prototype.
- Treat desktop and phone as separate compositions of the same data, not as one layout squeezed to fit.

## 9. Future transition path

If the project grows or the learning objective specifically requires NestJS:

1. Keep the current API contract stable.
2. Create a separate NestJS app and move one module at a time (auth, subscriptions, warranties, dashboard).
3. Move business logic into framework-independent functions where practical.
4. Evaluate PostgreSQL only if concurrency or deployment requires it; do not change database and backend framework simultaneously without a reason.
5. Add API integration tests before switching the frontend to the new API origin.

## 10. Sources reviewed

- Nuxt UI module, version, framework foundation, and templates: https://nuxt.com/modules/ui
- Nuxt UI v4.13.1 release: https://ui.nuxt.com/docs/releases
- Nuxt UI installation for Nuxt and Tailwind CSS v4: https://ui.nuxt.com/docs/getting-started/installation/nuxt
- Nuxt UI design system and CSS tokens: https://ui.nuxt.com/docs/getting-started/theme/design-system
- Nuxt UI dashboard layout: https://ui.nuxt.com/docs/components/dashboard-group, https://ui.nuxt.com/docs/components/dashboard-sidebar, https://ui.nuxt.com/docs/components/dashboard-navbar
- Nuxt UI Table: https://ui.nuxt.com/docs/components/table
- Nuxt UI Form: https://ui.nuxt.com/docs/components/form
- Nuxt UI InputDate: https://ui.nuxt.com/docs/components/input-date
- Nuxt UI InputNumber: https://ui.nuxt.com/docs/components/input-number
- Nuxt server directory and API handlers: https://nuxt.com/docs/4.x/directory-structure/server
- Nuxt Auth Utils module and requirements: https://nuxt.com/modules/auth-utils
- Drizzle PostgreSQL (node-postgres) support: https://orm.drizzle.team/docs/get-started-postgresql
- Drizzle schema and migrations: https://orm.drizzle.team/docs/sql-schema-declaration
