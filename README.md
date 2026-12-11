# MyRenewals

**Never miss a renewal. Never lose a warranty.**

MyRenewals is a personal responsive web application for tracking recurring subscriptions, upcoming payments, personal assets, and warranty expiration dates. It is built as one Nuxt full-stack application so the MVP is quick to run, simple to deploy, and still teaches practical backend development.

## Product direction

- One responsive web application for desktop, tablet, and phone browsers.
- One Nuxt codebase and one same-origin API; no separate native app or backend service in the MVP.
- Vietnamese-first interface, with UI text centralized for future localization.
- Each account can access only its own records.
- No AI, bank integration, push/email notifications, file uploads, or payment execution in the MVP.

## Technology

| Layer | Technology | Why it is used |
|---|---|---|
| Fullstack framework | Nuxt 4.6+ / Vue 3 / TypeScript | One app for UI and server API |
| Server/API | Nitro server routes | Built into Nuxt; no separate API server |
| UI components | Nuxt UI v4 | Nuxt-native, accessible components built on Reka UI and Tailwind Variants; highly themeable |
| Styling | Tailwind CSS v4 via Nuxt UI module | CSS-first design tokens and responsive utilities; no separate Tailwind Vite plugin |
| Data fetching/state | Nuxt `useFetch`, `useAsyncData`, `useState` | Avoid an extra state library for this MVP |
| Validation | Zod | Shared input schemas and server-side validation |
| Authentication | `nuxt-auth-utils` | Sealed HTTP-only cookie sessions and password hashing |
| Database | PostgreSQL 17 (Neon in production) | Vercel functions have no persistent disk, so the database is a managed service |
| ORM/migrations | Drizzle ORM + Drizzle Kit | Type-safe, SQL-like queries and migrations |
| Postgres driver | `pg` (node-postgres) | Interactive transactions and row locks; works with Neon and plain Postgres alike |
| Tests | Vitest | Unit tests for business logic and server utilities |

NestJS, Prisma, Pinia, and a separate backend app are intentionally removed from the MVP to reduce setup and maintenance. Backend learning continues through Node.js, Nitro handlers, authentication, validation, SQL, Drizzle, database migrations, and automated tests. A later optional exercise can extract the API into NestJS after the MVP is complete.

## UI framework decision

Nuxt UI v4 is the selected framework for the design prototype. It becomes the production UI framework only after the acceptance gate in [`docs/12-ui-prototype-plan.md`](docs/12-ui-prototype-plan.md) passes. Until then, keep the existing Element Plus baseline intact on the main implementation branch; do not mix both libraries in production screens.

## Documentation

Read [`docs/INDEX.md`](docs/INDEX.md), then follow the numbered documents. The technology comparison and rationale are in [`docs/11-technology-decision.md`](docs/11-technology-decision.md), and the prototype/adoption plan is in [`docs/12-ui-prototype-plan.md`](docs/12-ui-prototype-plan.md).

## Runtime requirements

- Node.js 22 LTS or later.
- Nuxt 4.6 or later (required by the selected `nuxt-auth-utils` version).
- A PostgreSQL 17 database (Neon on Vercel). Docker for `npm run smoke:api`.
- Use `nuxt build` and run the Nuxt server output; this app is not a static `nuxt generate` site because authentication and API routes require a server.

## Local setup

Requires Node.js 22 or later; development used Node 24. Environment variables go in your shell or an untracked `.env`. Never commit their values.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string the app uses (Neon: the pooled URL). Required, also for `npm run dev`. |
| `DATABASE_URL_UNPOOLED` | Optional direct (non-pooled) URL; `npm run db:migrate` prefers it over `DATABASE_URL`. |
| `NUXT_APP_SECRET` | Secret that seals the session cookie (nuxt-auth-utils 0.6+), e.g. from `openssl rand -base64 32`. Set it in production; changing it signs every user out. |
| `RESEND_API_KEY` | Resend key with **sending access** only, used for verification and reset emails. Without it, registration still works but no email is sent (the error is logged). |
| `MAIL_FROM` | Sender address. The default `MyRenewals <onboarding@resend.dev>` only delivers to the Resend account owner's own address; real users need a sender on a domain verified in Resend. |
| `APP_URL` | Public base URL used in email links, e.g. `https://myrenewals.example.com`. Required in production (the Host header is not trusted); dev falls back to the request origin. |

```bash
npm install
docker run -d --name myr-pg -e POSTGRES_PASSWORD=dev -p 127.0.0.1:5432:5432 postgres:17   # or any Postgres 17
export DATABASE_URL=postgres://postgres:dev@127.0.0.1:5432/postgres
npm run db:migrate      # applies drizzle/ migrations
npm run dev             # http://localhost:3000
npm test                # Vitest unit/service tests
npm run typecheck       # nuxt typecheck (vue-tsc): app, server, shared, tests
npm run check           # typecheck + tests; CI runs it on every pull request
npm run build && APP_URL=http://localhost:3000 node .output/server/index.mjs
npm run smoke:api       # API-flow smoke test against the build, on a throwaway postgres:17 container (needs Docker)
```

Run `npm run db:migrate` before every start after pulling new code; the server does not migrate on boot.

## Deployment (Vercel + Neon)

GitHub Actions migrates and deploys; Vercel's own git deployments are off (`vercel.json`).

- **Pull request** (`ci.yml`): checks, build and `smoke:api`; then creates the schema-only Neon branch `preview/pr-<n>` (no production data), migrates it, deploys a Vercel preview that uses it, and comments the URL on the PR. Closing the PR deletes the branch (`preview-cleanup.yml`).
- **Push to `master`** (`deploy.yml`): the same checks, `db:migrate` on production, then `vercel deploy --prod`. One deploy runs at a time.

GitHub settings: secrets `NEON_API_KEY`, `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `PROD_DATABASE_URL_UNPOOLED`; variable `NEON_PROJECT_ID`.
Vercel env vars: Production needs `DATABASE_URL` (Neon pooled URL), `NUXT_APP_SECRET`, `APP_URL`, `RESEND_API_KEY`, `MAIL_FROM`; Preview needs the same except `DATABASE_URL`, which each preview deployment gets from its Neon branch.
In the Neon–Vercel integration, turn off preview branch creation so each PR gets exactly one branch.

Migrations run before the new code is live, so the old code must keep working on the new schema: expand (add columns/tables, nullable or with defaults) → deploy → contract (drop the old parts) in a later release.

## Backup and restore

Neon keeps a restore window (point-in-time restore from the Neon console); use it for production. For a local or extra copy:

```bash
pg_dump "$DATABASE_URL_UNPOOLED" --format=custom --file=myrenewals-$(date +%F).dump
pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL_UNPOOLED" myrenewals-YYYY-MM-DD.dump
npm run db:migrate      # brings an older dump up to the current schema
```

Use a `pg_dump` whose major version is at least the server's (17). Keep dumps off the server, and test a restore now and then.

## MVP success criteria

A user can register, sign in, manage subscriptions and warranties, see upcoming dates, and use the same application comfortably on desktop and a phone browser. Private records are isolated by authenticated user. Critical date and money calculations have automated tests.

## Status

MVP implementation in progress on the `implement-myr-renewals-mvp` plan. Email verification, password reset and change-password are implemented with Resend; sending to real users needs a verified domain (`MAIL_FROM`). Reminders are in-app only; email and push are deferred. Update the relevant documents when an approved decision changes.
