# 00 – Project Charter

## 1. Project summary

| Item | Definition |
|---|---|
| Product name | MyRenewals |
| Tagline | Never miss a renewal. Never lose a warranty. |
| Product type | Personal responsive web application |
| Primary goal | Track recurring subscriptions, payment dates, personal assets, and warranty dates in one place |
| Learning goal | Practice fullstack development with Nuxt, Node.js/Nitro server APIs, SQL, Drizzle, authentication, testing, and responsive UI |
| Delivery target | Medium-sized MVP, planned over 7 focused development days |
| Platforms | Responsive web; desktop is prioritized, phone uses bottom navigation, and tablet may follow later |
| Initial language | Vietnamese-first; keep strings centralized for future localization |

## 2. Problem statement

People often pay for multiple recurring services and own devices or household items with different warranty periods. The information is scattered across emails, invoices, notes, and memory. This makes it easy to miss a renewal, forget a subscription, or lose track of warranty expiration.

MyRenewals centralizes these records and presents the next important dates in a simple dashboard.

## 3. Product vision

Provide a lightweight personal control center where a user can quickly answer:

- Which subscriptions am I paying for?
- What is the next renewal date for each subscription?
- What is my estimated recurring cost in my account's default currency, with the original amount and rate shown?
- Which assets are still under warranty, expiring soon, or already expired?

## 4. Goals

### Product goals

1. Let a user manage recurring subscription records.
2. Let a user manage warranty information for personal assets.
3. Highlight due, upcoming, and expired dates clearly.
4. Summarize active recurring costs in the account's default currency and disclose the original amount, exchange rate, and update time.
5. Provide a responsive desktop-first experience, with phone bottom navigation; tablet support may follow later.

### Learning goals

1. Understand Node.js server-side request handling through Nuxt/Nitro server routes.
2. Learn how frontend pages call same-origin REST endpoints.
3. Design relational data and implement Drizzle schema, SQL queries, and migrations.
4. Implement cookie-based authentication and authorization safely.
5. Validate requests and design consistent API errors.
6. Implement date and money business logic with automated tests.
7. Build responsive layouts and test user flows across screen sizes.
8. Understand the trade-offs of a single-app architecture and when a separate NestJS API is justified.

## 5. Non-goals for the MVP

- Separate native Android or iOS applications.
- A separate NestJS backend service.
- AI recommendations or AI-based receipt extraction.
- Bank-account or payment-provider integrations.
- Automatic cancellation of subscriptions.
- SMS notifications and any channel beyond in-app, email, and push.
- Shared household/team workspaces and collaboration.
- Warranty document/image upload.
- Complex accounting, invoices, or tax calculations.

## 6. Target users and primary scenario

**Target user:** An individual who manages several paid digital services and owns devices or household items with warranty periods.

**Primary scenario:** The user opens MyRenewals on a laptop or phone, checks the dashboard, adds a subscription or asset, and sees upcoming renewals and warranty deadlines without searching through separate notes.

## 7. Product principles

- Personal data must remain private to its owner.
- Important dates and amounts must be easy to scan.
- Convert costs into the account's default currency and show the source amount, rate, and rate time.
- Desktop and phone experiences are both first-class; mobile is not an afterthought.
- Keep the MVP small and understandable; do not introduce infrastructure without a requirement.
- Use the project as a learning exercise: explain important code and decisions rather than generating opaque solutions.

## 8. Success measures

The MVP is successful when:

- A new user can register and sign in.
- The user can create, read, update, and delete subscriptions and warranties.
- Renewal and warranty statuses are calculated correctly for boundary dates.
- Dashboard costs match the underlying records in the account's default currency and disclose conversion provenance.
- Search and filters cover name, price range, due-date range, and start-date range; detail, history, and restore flows follow the approved product decisions.
- One account cannot read or mutate another account's records.
- Core flows work at desktop and phone widths without horizontal page scrolling; tablet may be delivered later.
- Automated tests cover critical date and amount calculations.
- The Nuxt production build completes successfully and the SQLite database persists across restarts.

## 9. Assumptions and constraints

- The MVP is a responsive web application accessed through a browser.
- The application runs as one Nuxt server; API routes are provided by Nitro.
- SQLite is appropriate for the MVP's low-write personal workload and single-instance deployment. It is not the target for a high-write, horizontally scaled SaaS.
- The initial default locale and account timezone are Vietnamese / `Asia/Ho_Chi_Minh`; account timezone is the fallback when a subscription or warranty has no timezone override.
- The first release supports monthly and yearly billing cycles only.
- Reminders use `reminderDays` and the in-app, email, and push channels at 00:00 in the account timezone. For `reminderDays=0`, delivery must precede the due datetime; when its time is 00:00, send at 00:00 on the previous local day. Provider, scheduler, retry, and deployment details remain unresolved.
- A seven-day schedule is an accelerated learning plan and assumes focused work, controlled scope, and use of an AI coding agent. Extend it if implementation or testing reveals complexity.

## 10. Initial technology decisions

| Decision | Initial choice | Reason |
|---|---|---|
| Client platforms | Responsive web | One codebase for desktop and phone |
| Fullstack framework | Nuxt 4.6+ | Existing Vue familiarity and built-in server routes |
| API | Nuxt/Nitro `server/api` | Avoid a second app, CORS, and duplicated configuration |
| Database | SQLite | No database daemon or Docker service required for local development |
| Data access | Drizzle ORM + Drizzle Kit | SQL-like TypeScript queries and migrations |
| Auth | `nuxt-auth-utils` sealed cookie session | Avoid implementing JWT/cookie plumbing manually |
| UI | Nuxt UI v4 + Tailwind CSS v4 | Approved for the prototype only; production use requires the scorecard and human approval |
| Client state | Nuxt data composables | No separate state library required for MVP |
| Reminder mechanism | Unresolved | Channels and timing are approved; provider/scheduler design remains open |
| Currency | Account default currency and `fawazahmed0/exchange-api` | Keep the last good rate and timestamp; disclose original amount, rate, and time |

## 11. Future learning path

NestJS remains a valuable next step, but it is not required to ship this MVP. After the MyRenewals API and business rules are stable, an optional learning milestone can move the server API into NestJS while keeping the Nuxt frontend and database model. This isolates NestJS learning from initial product delivery.

## 12. Approval checkpoints

Before implementation, review and approve:

1. Product scope and business rules.
2. Responsive page structure and navigation, including the Nuxt UI prototype acceptance gate.
3. Single-app architecture and SQLite trade-offs.
4. Database schema and API contracts.
5. Authentication and cookie configuration for local and production environments.
6. Each implementation milestone before the AI agent changes files.
