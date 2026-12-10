# Nuxt UI v4 Prototype Scorecard

**Reviewed:** 2026-12-10  
**Status:** Prototype-only; manual owner review pending  
**Provisional score:** 73/100 (was 66; responsive and accessibility re-rated after the production-page browser checks below)

**Production adoption:** Not approved. The owner chose to keep this as a prototype and review it manually first.  
**Update 2026-12-10:** during implementation the owner said the production pages use Nuxt UI ("Các trang có sử dụng Nuxt UI"). The visual-quality rating stays with the owner.

This score summarizes implementation evidence. It is not a numeric pass/fail gate or approval to use Nuxt UI in production. Visual and responsive scores are provisional because browser screenshots and device checks could not be completed.

| Category | Weight | Rating / 5 | Weighted points | Evidence |
|---|---:|---:|---:|---|
| Visual quality / design control | 25% | 3 | 15 | Direction C tokens and Monthly Statement composition are implemented; rendered screenshots were unavailable for visual inspection. |
| Responsive quality | 20% | 4 | 16 | Headless Chrome: 18 production pages × 5 viewports have no page-level horizontal overflow. A tablet toolbar overflow at 768px was found and fixed. |
| Usability and accessibility | 15% | 4 | 12 | Automated checks on all pages and viewports: every visible control is labelled, every button/link is named, each page has one h1. Tab order and focus rings were checked; a skip link was added; primary link-buttons got their contrast fixed. |
| Component fit and delivery speed | 15% | 4 | 12 | Nuxt UI table, form, date input, select, navigation, badges and toast are used without another UI or chart library. |
| Consistency and maintainability | 10% | 4 | 8 | Shared prototype state feeds the Dashboard and Subscription List; custom groups and record timezones have explicit demo handling. |
| Runtime/build impact | 10% | 3 | 6 | Production build succeeds; no equivalent baseline exists for comparison. |
| AI-agent implementation quality | 5% | 4 | 4 | Spec and code-quality reviews were completed for each screen; review findings were fixed and rechecked. |
| **Total** | **100%** |  | **73/100** | Weighted points = weight × rating ÷ 5. |

## Verification evidence

- `npm run build` exited 0 in 7.54 seconds. Nitro output was 5.75 MB total and 1.34 MB gzip.
- The built server returned HTTP 200 for `/`, `/subscriptions`, and `/subscriptions/new`; each response included its expected page heading and fixture/form markers.
- Spec and code-quality reviews found no remaining code blocker for owner visual review.

## Production-page checks (Task 10, 2026-12-10)

- A CDP script in headless Chrome logged in, seeded data and audited `/`, subscriptions, warranties, upcoming, expenses (list/new/detail/edit/deleted) and account, plus `/login` and `/register`, at 360×800, 390×844, 768×1024, 1024×768 and 1440×900. The final run found no problems.
- Fixed from these checks:
  - toolbar overflow at 768px;
  - unlayered `a { color }` overriding UButton link text (blue on blue);
  - Upcoming timezone label overflowing at 360px;
  - collapsed space between amount and cycle;
  - missing skip link.
- Screenshots were reviewed for Dashboard, Upcoming and Expenses at 360/1440.

## Not verified

- Measured color-contrast ratios (only visual review); reduced-motion beyond the single existing `prefers-reduced-motion` rule.
- Screen-reader behavior, and the native date/time controls in Android Chrome or iOS Safari.
- A comparison against an equivalent implementation using another component framework.

The earlier prototype review could not run headless Chrome (`setsockopt: Operation not permitted`); the production-page checks above did run it. The Nuxt UI adoption decision remains with the owner.

## Build and dependency notes

- The build uses `vite.ssr.noExternal: ['unctx']` to work around duplicate `unctx` resolution paths in the installed Nuxt dependency tree.
- Build output includes module-type and CSS source-map deprecation warnings.
- npm reported 13 dependency advisories (12 moderate, 1 high); they were not automatically changed as part of this prototype task.
- The prototype uses a system-font fallback because remote font metadata could not be fetched during the build.
