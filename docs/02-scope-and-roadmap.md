# 02 – Scope and Delivery Roadmap

## 1. MVP scope

### In scope

- Registration, login, logout, and current-user endpoint.
- Subscription CRUD and mark-as-renewed action.
- Warranty CRUD.
- Dashboard summary and Upcoming view.
- Search by name and filter by name, price range, due-date range, and start-date range.
- Responsive desktop and phone web UI; phone uses bottom navigation. Desktop is prioritized; tablet may be delivered later.
- Approved account security, FX, reminders, monthly cap, detail/history, soft-delete/restore, datetime, and timezone requirements; expense field/lifecycle details remain open.
- Zod validation, loading/empty/error states, unit tests, API tests, and production build.
- One Nuxt app with Nitro server routes, Drizzle, and a local SQLite database.

### Out of scope

- A separate NestJS API service in the MVP.
- Native iOS/Android apps.
- SMS or unapproved notification channels; notification provider/scheduler/retry design remains open.
- AI, OCR, bank integrations.
- File attachments, collaboration, payment processing, subscription cancellation on behalf of the user.

## 2. Seven-day implementation plan

The schedule remains seven focused days. Responsive behavior is part of each feature rather than a separate mobile project.

| Day | Milestone | Main tasks | Exit criteria |
|---|---|---|---|
| 1 | Nuxt foundation and database | Create one Nuxt app; pass the Nuxt UI prototype gate or retain Element Plus, configure Tailwind, Zod, Drizzle, SQLite; define schema, migration and seed; build responsive app shell | One app runs; SQLite connection and migration succeed |
| 2 | Authentication | Register routes to Login; implement login/logout/current user and approved verification/reset/change-password behavior as scheduled | Password/session rules match product docs; protected routes reject anonymous users |
| 3 | Subscriptions | Implement Zod schemas, server handlers, database queries, ownership checks, date helper, renew endpoint, responsive list and form | Subscription lifecycle works end-to-end |
| 4 | Warranties | Implement CRUD, derived expiration status, search/filter, responsive list/form/detail | Warranty lifecycle works end-to-end |
| 5 | Dashboard and Upcoming | Default-currency totals with rate provenance, due-today section, cap and ordered preview | Dashboard values and ordering match product docs |
| 6 | Integration and responsive QA | End-to-end user flows, phone/tablet layouts, keyboard/touch checks, error/empty states, cross-account security tests | Core flows pass at required viewport sizes |
| 7 | Review and documentation | Refactor, tests, README, environment example, build checks, SQLite backup/restore notes, known limitations | MVP can be set up locally from docs and production build succeeds |

## 3. Recommended implementation sequence

1. Treat `docs/01-product/**` as product source of truth and confirm responsive wireframes.
2. Build and score the Nuxt UI prototype for Dashboard, Subscription List, and Subscription Form; production use requires a passing scorecard and human approval.
3. Confirm the single-app architecture, SQLite schema, and API contract.
4. Create the Nuxt project and development environment.
5. Implement one vertical slice at a time: server API + database + UI + tests.
6. Test each feature at desktop and phone widths before moving to the next feature.
7. Integrate dashboard after subscription and warranty data are available.
8. Finish security, regression tests, and documentation.

## 4. Definition of done for each feature

A feature is complete only when:

- Acceptance criteria are met.
- Server-side validation and ownership checks exist.
- UI has loading, empty, error, and success feedback where applicable.
- Desktop and phone layouts are usable.
- Critical business logic has tests.
- No unrelated files or configuration were modified.
- The AI agent explains changed files and test results.

## 5. Delivery risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Datetime and timezone bugs | Incorrect due dates/reminders | Apply record timezone with account fallback; blank time is 00:00; test boundaries |
| Cross-account data exposure | Critical privacy issue | Derive user ID from sealed session; scope every database query; add negative tests |
| SQLite single-writer / single-instance constraint | Write contention or deployment limitation | Keep MVP low-write and single-instance; use a persistent disk; migrate to PostgreSQL if multi-instance/high-write is required |
| Native SQLite driver installation | Local install/build issue | Use supported Node LTS and verify `better-sqlite3` install on the target OS before feature work |
| Mobile tables become cramped | Poor phone usability | Convert rows to cards on small screens; test at 360px |
| AI generates too much code at once | Hard to review and learn | Work in approved milestones and small vertical slices |

## 6. Release approach

MVP release means a working responsive web app served by a Nuxt Node server, not a static export or native mobile app. Keep the SQLite database in a persistent writable directory and document backup/restore. If the product later requires multiple app instances or significant concurrent writes, evaluate PostgreSQL and a separate API before scaling.
