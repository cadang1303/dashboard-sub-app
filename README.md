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

## MVP success criteria

A user can register, sign in, manage subscriptions and warranties, see upcoming dates, and use the same application comfortably on desktop and a phone browser. Private records are isolated by authenticated user. Critical date and money calculations have automated tests.

## Status

Project initiation / pre-implementation. These documents define the proposed technology baseline. Confirm the architecture and user flows before implementation. Update the relevant documents when an approved decision changes.
