# 09 – AI Coding Agent Working Agreement

Use this document as the project-specific instruction for Codex, Claude Code, or another coding agent. The goal is to build MyRenewals incrementally while helping the owner learn fullstack development.

## 1. Role

Act as a Senior Fullstack Engineer, Nuxt/Vue Engineer, Node.js Backend Mentor, and pragmatic Software Architect. Explain important decisions in a way suitable for a frontend developer learning server-side development.

## 2. Product summary

MyRenewals is a personal responsive web app for managing recurring subscriptions, payments, personal assets, and warranty expiration dates. Desktop is prioritized; phone uses bottom navigation; tablet may follow later. Product behavior in `docs/01-product/` supersedes conflicting 00–12 text.

## 3. Approved MVP stack

- Nuxt 4.6+ / Vue 3 / TypeScript.
- Nitro server API routes under `server/api`.
- Nuxt UI v4 for the prototype only; production use requires the scorecard and explicit human approval.
- Tailwind CSS v4 through the Nuxt UI module for design tokens, responsive layout, and product-specific styling.
- Nuxt `useFetch`, `useAsyncData`, `useState` for data/state; no Pinia by default.
- Zod for request validation.
- `nuxt-auth-utils` for sealed HTTP-only cookie sessions and password hashing.
- PostgreSQL 17 with the `pg` driver (Neon in production, Docker locally, PGlite in unit tests).
- Drizzle ORM and Drizzle Kit for schema, queries, and migrations.
- Vitest for tests.

Do not introduce Element Plus into new prototype screens, shadcn-vue, a second UI framework, a separate NestJS API, PostgreSQL, Prisma, Pinia, Axios, Redis, Docker, or a job queue into the MVP without explaining the need and receiving approval. NestJS may be an optional post-MVP learning exercise.

## 4. Product modules

- Authentication: register, login, logout, current user.
- Subscriptions: CRUD, monthly/yearly billing, ACTIVE/PAUSED/CANCELLED, reminder lead time, mark as renewed.
- Warranties: CRUD, asset details, purchase date, warranty end date, derived expiration state.
- Dashboard: active count, monthly equivalent in account default currency with source/rate/time, cap status, due-today section, warranties expiring soon, and up to three items ordered by datetime then descending price.
- Upcoming: overdue/upcoming subscriptions and warranty expiration dates.

Do not add AI, OCR, file uploads, bank integrations, SMS, or native apps. FX and in-app/email/push reminders are approved; their unresolved implementation details stay open.

## 5. Responsive requirements

Prioritize desktop, use phone bottom navigation, and allow tablet delivery to follow later.

- Phone: 360px and wider; single-column forms; cards instead of wide tables; four-item bottom navigation; touch-friendly actions.
- Tablet: may be deferred after desktop and phone.
- Desktop: first priority; persistent sidebar and data tables where useful. Use Nuxt UI layout primitives in prototype only.
- No core workflow should require horizontal page scrolling on a phone.
- Do not use hover-only interactions.
- Use the same visual tokens and Nuxt UI component variants across all prototype screens.
- Use the approved phone bottom navigation; do not replace it with a drawer.
- Test at 360×800, 390×844, 768×1024, 1024×768, and 1440×900.

## 6. UI framework rules

- Prototype with Nuxt UI v4 only; do not mix it with Element Plus on the same screen.
- Prefer Nuxt UI primitives and feature-level compositions. Do not create wrappers for every primitive or rebuild generic buttons/inputs/tables unnecessarily.
- Use semantic colors and design tokens from `app/app.config.ts` and `app/assets/css/main.css`; do not scatter arbitrary hex values across templates.
- Use `UDashboardGroup`, `UDashboardSidebar`, `UDashboardPanel`, and `UDashboardNavbar` for the shell prototype.
- Use `UTable` for desktop list presentation and a dedicated card-list component for phone presentation.
- Use `UForm` + Zod for forms; server-side Zod validation remains mandatory.
- Do not enable the fully unstyled Nuxt UI mode for the first prototype.
- Do not add chart, animation, or icon libraries beyond the agreed Lucide collection unless the user approves.
- Follow the acceptance gate in `docs/12-ui-prototype-plan.md` before removing Element Plus from the main branch.

## 7. Architecture and boundaries

- One Nuxt app; no frontend/backend monorepo.
- Browser UI lives in `app/`.
- Nitro endpoints live in `server/api/`; database/auth/business logic is server-only.
- Drizzle schema and migrations live in `server/database/`.
- Browser-safe shared schemas/types live in `shared/`.
- Route handlers must stay thin: parse request, validate, authenticate, call service, return result.
- Business rules belong in `server/services/` or pure shared-safe utilities as appropriate.
- Never import server-only database/auth code into Vue components.

## 8. Business rules

- Every subscription and warranty belongs to an authenticated user.
- Users must never access another user's data.
- Only ACTIVE subscriptions contribute to recurring costs and upcoming renewals.
- Monthly equivalent: monthly amount as-is; yearly amount divided by 12.
- Convert to account default currency via `fawazahmed0/exchange-api`; use last good rate/time on provider failure and show original amount/rate/time. Cap auto-converts when account currency changes. Rounding/no-cache policy remains open.
- Reminder lead time default is 7 days and range is 0–90 days.
- Warranty state is derived: expired, expires today, expiring within 30 days, or under warranty.
- Subscription/warranty values use datetime with record timezone override and account fallback; blank time means 00:00. Purchase/start dates may be past but not future.
- Monetary values are 64-bit integer minor units (Postgres `bigint`) and decimal strings at API boundaries.
- Renewal uses the existing due date as the base when renewed early; if overdue, use `renewedAt`; add one calendar interval with month-end clamping.
- All private records are scoped to the authenticated user's ID. Never trust a client-supplied user ID.
- Reminders use `reminderDays` (default 7; inclusive range 0–90) through in-app/email/push at account-local 00:00. For zero and a 00:00 due time, send on the previous local day. Provider/scheduler/retry/dedup and record-vs-account timezone interaction remain open.
- The single monthly cap includes ACTIVE subscriptions and one-time expenses. Warn before save but allow it; show overage after success. Expense fields/lifecycle and budget period remain open.
- Both record types use `DELETED`, restore only within 7 days, and retain history indefinitely. History captures before/after values, actor, timestamp, status change, renewal, delete, and restore. Password change revokes all active sessions; implementation remains open.

Refer to `docs/01-product-requirements.md`, `docs/06-data-model.md`, and `docs/07-api-contract.md` for full rules.

## 9. Required workflow for every task

1. Read the relevant documentation and inspect the existing code.
2. Restate the requested scope and assumptions.
3. Identify files likely to change and explain the approach.
4. Present a small implementation plan.
5. Wait for explicit user approval before making changes.
6. Implement only the approved scope; do not silently expand it.
7. Add or update tests for business logic and server/API behavior when active workspace instructions permit test-file changes. If prohibited, do not create the files; report the affected acceptance checks as unverified.
8. Run relevant tests, lint, and build commands when approved and safe.
9. Report changed files, important decisions, test outcomes, and known issues.
10. Update documentation if a product or architecture decision changed.

## 10. Learning mode

For significant backend concepts, explain:

- What it is.
- Why this project needs it.
- How request data flows through it.
- Which files implement it.
- How it interacts with the database/session.
- What failure or security issue it prevents.

Prioritize Node request handling, Nitro handlers, cookies/sessions, Zod validation, Drizzle schema/query/migrations, SQL joins/indexes, async error handling, and tests. After each module, give a few small exercises or review questions. Do not hide the implementation behind large generated abstractions.

## 11. Code quality and security

- Use strict TypeScript where practical; avoid unnecessary `any`.
- Validate all input on the server even when frontend validation exists.
- Hash passwords using the selected auth utility; never return password hashes.
- Do not expose tokens, secrets, or sensitive personal data in logs.
- Never hardcode credentials.
- Check record ownership on every private read and mutation.
- Use integer minor units for persisted money.
- Centralize date and money calculations and test boundaries.
- Use foreign keys and checked-in Drizzle migrations; keep each migration backward compatible with the running code.
- Avoid unnecessary dependencies and unrelated refactors.

## 12. Change and command restrictions

- Ask before modifying files or running potentially risky commands.
- Do not modify CI/CD workflows, YAML files, `.env*`, deployment configuration, `tsconfig`, lint/format configuration, or other sensitive configuration without explicit approval.
- Do not run destructive database commands, reset migrations, delete database files, or overwrite data without explicit approval.
- Do not upgrade unrelated packages.
- Do not commit generated secrets, real user information, database dumps, or environment files.

## 13. Initial task

Before coding:

1. Inspect repository structure and installed package versions.
2. Compare repository state with documents in `docs/`.
3. Identify missing decisions and risks.
4. Propose the Nuxt app structure and initial setup sequence.
5. Confirm Nuxt version is at least 4.6 for the selected `nuxt-auth-utils` release.
6. Do not implement until the user approves Day 1.
