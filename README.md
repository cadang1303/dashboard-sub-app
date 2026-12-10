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
| Database | SQLite | File-based database; no database service to run |
| ORM/migrations | Drizzle ORM + Drizzle Kit | Type-safe, SQL-like queries and migrations |
| SQLite driver | `better-sqlite3` | Mature SQLite driver supported by Drizzle |
| Tests | Vitest | Unit tests for business logic and server utilities |

NestJS, PostgreSQL, Prisma, Pinia, and a separate backend app are intentionally removed from the MVP to reduce setup and maintenance. Backend learning continues through Node.js, Nitro handlers, authentication, validation, SQL, Drizzle, database migrations, and automated tests. A later optional exercise can extract the API into NestJS after the MVP is complete.

## UI framework decision

Nuxt UI v4 is the selected framework for the design prototype. It becomes the production UI framework only after the acceptance gate in [`docs/12-ui-prototype-plan.md`](docs/12-ui-prototype-plan.md) passes. Until then, keep the existing Element Plus baseline intact on the main implementation branch; do not mix both libraries in production screens.

## Documentation

Read [`docs/INDEX.md`](docs/INDEX.md), then follow the numbered documents. The technology comparison and rationale are in [`docs/11-technology-decision.md`](docs/11-technology-decision.md), and the prototype/adoption plan is in [`docs/12-ui-prototype-plan.md`](docs/12-ui-prototype-plan.md).

## Runtime requirements

- Node.js 22 LTS or later.
- Nuxt 4.6 or later (required by the selected `nuxt-auth-utils` version).
- A persistent writable directory for the SQLite database in production.
- Use `nuxt build` and run the Nuxt server output; this app is not a static `nuxt generate` site because authentication and API routes require a server.

## Local setup

Requires Node.js 22 or later; development used Node 24. Environment variables go in your shell or an untracked `.env`. Never commit their values.

| Variable | Purpose |
|---|---|
| `DATABASE_PATH` | SQLite file path (default `.data/myrenewals.db`) |
| `NUXT_APP_SECRET` | Secret that seals the session cookie (nuxt-auth-utils 0.6+), e.g. from `openssl rand -base64 32`. Set it in production; changing it signs every user out. |
| `RESEND_API_KEY` | Resend key with **sending access** only, used for verification and reset emails. Without it, registration still works but no email is sent (the error is logged). |
| `MAIL_FROM` | Sender address. The default `MyRenewals <onboarding@resend.dev>` only delivers to the Resend account owner's own address; real users need a sender on a domain verified in Resend. |
| `APP_URL` | Public base URL used in email links, e.g. `https://myrenewals.example.com`. Required in production (the Host header is not trusted); dev falls back to the request origin. |

```bash
npm install
npm run db:migrate      # creates the DB directory and applies drizzle/ migrations
npm run dev             # http://localhost:3000
npm test                # Vitest unit/service tests
npm run typecheck       # nuxt typecheck (vue-tsc): app, server, shared, tests
npm run check           # typecheck + tests; run before every push (no CI yet)
npm run build && APP_URL=http://localhost:3000 node .output/server/index.mjs
npm run smoke:api       # API-flow smoke test against the build, on a throwaway DB
```

Run `npm run db:migrate` before every start after pulling new code; the server does not migrate on boot. Some migrations (0001–0003) check existing data first and stop with `Migration 000N blocked: …` when rows would break a new constraint. A blocked migration changes nothing (it runs in one transaction): back up the database, fix the rows the message names, and run `db:migrate` again.

## Backup and restore (SQLite)

The database runs in WAL mode, so do not copy the file by hand while the server is running. Use SQLite's online backup instead; it is safe while the app is serving requests:

```bash
node -e "const D=require('better-sqlite3');new D(process.argv[1],{readonly:true}).backup(process.argv[2]).then(()=>console.log('ok'))" \
  .data/myrenewals.db .data/backups/myrenewals-$(date +%F).db
# or, with the sqlite3 CLI: sqlite3 .data/myrenewals.db ".backup '.data/backups/myrenewals.db'"
```

To restore:
1. Stop the server.
2. Replace the database file with the backup and delete any `myrenewals.db-wal` and `myrenewals.db-shm` files next to it.
3. Run `npm run db:migrate`, which brings an older backup up to the current schema.
4. Start the server.

Keep backups outside the server's disk, and test a restore now and then. This procedure was verified with `PRAGMA integrity_check` and a restart that kept the data.

## MVP success criteria

A user can register, sign in, manage subscriptions and warranties, see upcoming dates, and use the same application comfortably on desktop and a phone browser. Private records are isolated by authenticated user. Critical date and money calculations have automated tests.

## Status

MVP implementation in progress on the `implement-myr-renewals-mvp` plan. Email verification, password reset and change-password are implemented with Resend; sending to real users needs a verified domain (`MAIL_FROM`). Reminders are in-app only; email and push are deferred. Update the relevant documents when an approved decision changes.
