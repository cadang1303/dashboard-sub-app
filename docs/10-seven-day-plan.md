# 10 – Seven-day Implementation Plan

This plan keeps the original learning objective and medium-sized scope. It uses one Nuxt fullstack application; desktop is prioritized, phone uses bottom navigation, and tablet support may follow later.

Product behavior follows `docs/01-product/`; new approved features may be sequenced as P1, and open implementation decisions must remain open. Desktop is prioritized, phone uses bottom navigation, and tablet may be delivered later.

## Day 1 – Nuxt foundation, UI baseline, and SQLite

**Learn:** Nuxt 4 app structure, Nitro server routes, Node runtime basics, SQL schema, Drizzle, migrations.

**Tasks:**
- Create or inspect one Nuxt 4.6+ application.
- Use Nuxt UI v4 in the prototype only. Production use requires the scorecard and explicit human approval.
- If approved, configure Nuxt UI v4 and Tailwind CSS v4 using the official module/CSS setup.
- Install/configure Drizzle, Drizzle Kit, and `better-sqlite3`.
- Define User, Subscription, and Warranty schema.
- Create the first migration and development seed data.
- Add a health endpoint and the base responsive app shell.

**Exit criteria:** One app starts; SQLite connection works; migration/seed succeeds; shell adapts to desktop and phone.

## Day 2 – Authentication

**Learn:** Server handlers, password hashing, sealed sessions, HTTP-only cookies, authorization, route middleware.

**Tasks:**
- Configure `nuxt-auth-utils` and `NUXT_APP_SECRET` locally.
- Implement register-to-Login, login/logout/current-user, and approved verification/reset/change-password behavior as scheduled.
- Hash and verify passwords using the module utilities.
- Create and clear sealed sessions.
- Protect private server handlers with the session helper.
- Build responsive Login and Register pages.

**Exit criteria:** A user can sign in; protected pages and API routes reject anonymous access; no JWT/localStorage token is used.

## Day 3 – Subscription management

**Learn:** Zod schemas, Nitro request parsing, service layer, SQL queries, ownership checks, date helper tests.

**Tasks:**
- Implement subscription list/detail/create/update/soft-delete/restore/history and name/price/date filters as scheduled.
- Add pagination and basic status/search filters.
- Implement amount conversion to/from integer minor units.
- Implement monthly/yearly recurrence helper and renew endpoint.
- Build desktop table and phone card list.
- Build responsive create/edit form.

**Exit criteria:** A subscription can be managed end-to-end; renewal and amount conversion tests pass.

## Day 4 – Warranty management

**Learn:** CRUD patterns, SQL filtering, derived state, date comparisons, reusable UI patterns.

**Tasks:**
- Implement warranty CRUD and filters.
- Implement derived warranty status.
- Build desktop and phone list/card layouts.
- Build responsive create/edit form and detail view.

**Exit criteria:** Warranty records can be managed and correctly classified by end date.

## Day 5 – Dashboard and Upcoming

**Learn:** Aggregation, SQL query design, response shaping, frontend composition.

**Tasks:**
- Implement active subscription count.
- Calculate monthly equivalent in account default currency; show source/rate/time and use last good rate if provider is unavailable.
- Calculate warranties expiring soon.
- Implement due-today, overdue/upcoming, reminder and cap behavior as scheduled. Keep provider/scheduler, rounding, no-cache, expense-field, and lifecycle questions open.
- Build responsive Dashboard and Upcoming pages.

**Exit criteria:** Dashboard and Upcoming match seeded data and date rules.

## Day 6 – Integration and responsive QA

**Learn:** Integration testing, security regression, responsive debugging, error states.

**Tasks:**
- Test complete user journeys.
- Test cross-account access denial.
- Test loading, empty, validation, and network error states.
- Check phone, tablet, and desktop viewports.
- Fix layout overflow and touch usability issues.
- Verify SQLite data persists after server restart.

**Exit criteria:** Core flows pass at target viewport sizes; no critical security or data bugs remain.

## Day 7 – Review, documentation, and build

**Learn:** Code review, maintainability, release readiness, data backup.

**Tasks:**
- Review architecture and remove accidental duplication.
- Complete critical tests.
- Complete README and environment setup instructions.
- Document SQLite backup and restore.
- Run Nuxt production build and a production-mode smoke test.
- Record known limitations and next-version ideas.

**Exit criteria:** Another developer can follow the setup guide and run the MVP locally; production build succeeds; the database persists outside disposable build output.

## Daily learning routine

For each day:

1. Ask the AI agent to explain the concepts and propose the plan.
2. Approve a small implementation scope.
3. Review the code and run the tests.
4. Ask the agent to explain the request/data flow and important decisions.
5. Complete one small exercise without copying the generated solution.
