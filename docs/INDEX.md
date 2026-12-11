# MyRenewals – Documentation Index

`docs/01-product/product-brief.md`, `requirements-analysis.md`, and `open-questions.md` are the canonical product sources and supersede conflicting decisions in the older 00–12 documents. UX, design, and prototype docs under `02-ux/`, `03-design/`, and `04-prototype/` define the reviewed experience/prototype scope. OQ-01 through OQ-10 remain open. Keep them open; do not infer notification provider/scheduler, deployment, or session-revocation design. Nuxt UI production adoption requires explicit human approval; its scorecard is supporting evidence, not a numeric gate. The current prototype result is recorded in [the Nuxt UI v4 scorecard](04-prototype/nuxt-ui-v4-scorecard.md).

| Document | Purpose |
|---|---|
| [Product Brief](01-product/product-brief.md) | Current product scope, confirmed decisions, and assumptions |
| [Requirements Analysis](01-product/requirements-analysis.md) | Business-rule and priority traceability; distinguishes decisions from open details |
| [Open Questions](01-product/open-questions.md) | Product decisions still required; do not infer answers |
| [00 Project Charter](00-project-charter.md) | Vision, goals, constraints, success measures |
| [01 Product Requirements](01-product-requirements.md) | Functional/non-functional requirements and business rules |
| [02 Scope and Roadmap](02-scope-and-roadmap.md) | MVP boundaries, risks, seven-day milestone overview |
| [03 User Flows](03-user-flows.md) | Main user journeys, stories, edge cases |
| [04 UX/UI Responsive](04-ux-ui-responsive.md) | Desktop, tablet, and phone experience requirements |
| [05 Technical Architecture](05-technical-architecture.md) | Nuxt/Nitro architecture, server responsibilities, security, decisions |
| [06 Data Model](06-data-model.md) | PostgreSQL/Drizzle ERD, fields, relations, constraints, date/money conventions |
| [07 API Contract](07-api-contract.md) | Same-origin Nitro REST endpoints and request/response conventions |
| [08 Test Plan and Acceptance](08-test-plan-and-acceptance.md) | Unit/server/UI tests and release acceptance |
| [09 AI Agent Working Agreement](09-ai-agent-working-agreement.md) | Project-specific coding-agent prompt and guardrails |
| [10 Seven-day Plan](10-seven-day-plan.md) | Daily learning and implementation tasks |
| [11 Technology Decision](11-technology-decision.md) | Stack decision, Nuxt UI comparison, rationale, and adoption status |
| [12 Nuxt UI Prototype Plan](12-ui-prototype-plan.md) | Dashboard/List/Form specification, desktop/mobile behavior, installation, architecture, and acceptance gate |

## Recommended reading order

Read Product Brief → Requirements Analysis → Open Questions → 00 → 01 → 02 → 03 → 04 → 11 → 12 → 05 → 06 → 07 → 08 → 09 → 10.

## Decision traceability

| Decision area | Canonical source | PRD | Flows / UX | Architecture | Data model | API | Acceptance |
|---|---|---|---|---|---|---|---|
| Authentication, ownership, and account settings | Product Brief; Open Questions | §3.1, §5 | User Flows §2; IA §3, §6 | §6 | §3.1, §5 | §§3, 7 | §3 |
| Subscription/warranty datetime, lifecycle, and history | Requirements Analysis; Open Questions | §§3.2–4.5 | User Flows §§3–7; IA §§5–9 | §§5, 9 | §§3–9 | §§4–7 | §§2–5 |
| Currency, budget, and reminders | Product Brief; Open Questions | §§4.1, 4.5 | User Flows §3; IA §§4, 8, 11 | §§8, 12 | §§7, 9 | §6 | §§2–3 |
| Search, filters, responsive behavior, and navigation | Requirements Analysis; IA; Design System; Prototype Review | §§3.2–3.6 | User Flows §1; UX/UI §§2–7; IA §§6–10 | §5 | — | §§4–5 | §4 |
| Visual direction and production UI adoption | Design System; Prototype Review; Open Questions | — | UX/UI §§5, 9; Prototype Plan | §§2, 12 | — | — | UI Prototype Plan |

Before implementation, review product scope, business rules, responsive behavior, architecture, database schema, and API contracts together. Treat these documents as the baseline and update them when an approved decision changes.
