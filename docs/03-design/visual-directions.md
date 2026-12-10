# MyRenewals — Visual Direction Proposals

## Purpose and decision gate

This is the earlier visual-direction proposal. Its **Direction A — The Renewal Almanac** selection was superseded when the product owner later chose **Direction C — Modern Creative SaaS** in `creative-directions.md`. The current source of truth is `design-system.md`; the subsequent Monthly Statement decision selects dashboard composition only and does not change the visual direction.

### Product truths that shape every direction

- MyRenewals is a private personal control center for recurring subscriptions and warranty-bearing assets.
- The core visual task is time clarity: overdue, due today, upcoming, warranty expiry, and exact date/time with timezone.
- Money must remain transparent: original value, converted value, exchange rate and update time; one account currency; one monthly cap.
- Records need a durable, understandable history and a clear distinction between `EXPIRED` and `DELETED`.
- Desktop is the first responsive priority; phone uses four-item bottom navigation; tablet can follow later.
- The product should feel calm and personal rather than like a dense enterprise console.

## Direction A — The Renewal Almanac

### Design concept

Treat the product as a personal calendar instrument. Time is the organizing structure: a restrained date ruler and an event rail make the next renewal or warranty deadline immediately legible. The memorable element is the **time rail**, not a dashboard full of identical metric cards.

### Visual personality

Precise, composed and reassuring. It feels like an instrument for staying ahead of dates, with enough warmth to remain personal. Use a single vivid cobalt accent to connect navigation, selected dates and primary actions.

### Layout strategy

- Desktop dashboard: compact account summary at top; next event and date rail first; currency/cap summary in a single aligned row; upcoming events as a chronological list below.
- Subscription and warranty lists: strong date column, quiet metadata, status text adjacent to the date.
- Detail pages: event date/time gets the strongest hierarchy; history reads as a chronological vertical rail.
- Phone: next event card-like panel at top, then the same chronological list; bottom navigation stays fixed with safe-area spacing.
- Keep all content left-aligned; align numeric amounts by their decimal edge, not centered.

```text
DESKTOP
┌──────────┬──────────────────────────────────────────────┐
│ nav      │ Next: Cloud storage       24 Feb · 00:00     │
│          │ ── 20 Feb ─ 22 Feb ─ 24 Feb ─ 26 Feb ─────  │
│          │ Active  8   Monthly cost by currency   Cap  │
│          │ Today / overdue / upcoming event rail        │
│          │ Subscriptions and warranties                 │
└──────────┴──────────────────────────────────────────────┘

PHONE
┌──────────────────────────┐
│ Next due · 24 Feb 00:00  │
│ date rail / short summary│
│ Due today                │
│ Upcoming event list      │
│                          │
├──────────────────────────┤
│ Home  Subs  Items  Dates │
└──────────────────────────┘
```

### Color direction

| Name | Hex | Role |
|---|---|---|
| Frost | `#F4F7FA` | Main canvas |
| White | `#FFFFFF` | Reading surface |
| Deep ink | `#183042` | Main text and navigation |
| MyRenewals cobalt | `#356AE6` | Primary action, selected date and active navigation; preserves the current baseline accent |
| Tide | `#2F7F76` | Secondary positive/date context |
| Burnished amber | `#A85A24` | Due-soon emphasis; pair with text/icon, never color alone |

Status colors still need semantic contrast checks after direction selection; the palette above is art direction, not final tokens.

### Typography direction

- **Headings and dates:** Barlow, medium/semibold; use its compact proportions for dates and page titles, not for long paragraphs.
- **Body and controls:** Source Sans 3, regular/semibold, with generous line height for Vietnamese text.
- **Amounts:** tabular numerals in the interface sans; do not use monospaced micro-labels.
- **Hierarchy:** sentence-case page titles; date and time are a typographic unit; helper text remains readable at 14px or larger.

### Component styling

- Tables/list rows use alignment and thin rules to communicate sequence; do not box every row.
- Status uses a small shape plus readable label; overdue gets a clear left marker and label.
- The date rail uses short ticks and selected-date emphasis; no decorative calendar illustration.
- Cards are reserved for the next event, cap warning and summary groups; each has a distinct job.
- Buttons are crisp rectangles with a modest radius; hover changes surface/border, not scale.

### Advantages, tradeoffs and fit

- **Advantages:** strongest support for upcoming, due-today and timezone-sensitive tasks; date hierarchy is easy to scan; works well for an event-first Dashboard.
- **Tradeoffs:** can make money/currency conversion feel secondary; timeline needs careful phone compression; should not imply a calendar view or editing behavior beyond the approved pages.
- **Fit:** high for the renewal/warranty promise and approved Upcoming flows; medium-high for the monthly budget and currency transparency requirements.

## Direction B — The Home Record Index

### Design concept

Treat MyRenewals as a well-kept personal register of things and services the owner is responsible for. The memorable element is the **record index**: service and asset records read as distinct entries with clear identity, ownership details and lifecycle, rather than generic dashboard tiles.

### Visual personality

Human, orderly and grounded. It avoids both enterprise density and decorative lifestyle imagery. The interface should feel useful on an ordinary day: an uncluttered inventory that is easy to maintain and revisit.

### Layout strategy

- Dashboard: a simple “what needs attention” list above the owner's saved records; use compact count summaries rather than a hero metric.
- Lists: open, generously spaced rows. Warranty entries foreground asset name/model and end date; subscription entries foreground service name and next bill.
- Detail: record identity first, then dates and money, then optional notes/metadata, then change history.
- Phone: record cards stack in one column; create/edit forms remain full-page and grouped by “What is it?”, “Dates” and “Cost”.
- Left-align names and prose; right-align amounts; keep metadata in a consistent second line.

```text
DESKTOP
┌──────────┬──────────────────────────────────────────────┐
│ nav      │ My records                   Add record      │
│          │ Attention: 2 dates need a look                │
│          │ Subscriptions                                 │
│          │ Service name     Cycle   Next date     Amount │
│          │ Warranty assets                               │
│          │ Asset / model                Ends       State │
└──────────┴──────────────────────────────────────────────┘

PHONE
┌──────────────────────────┐
│ My records       Add     │
│ Attention: 2 dates       │
│ [Service name]           │
│ Next date · Amount       │
│ [Asset / model]          │
│ Warranty end · State     │
├──────────────────────────┤
│ Home  Subs  Items  Dates │
└──────────────────────────┘
```

### Color direction

| Name | Hex | Role |
|---|---|---|
| Cool mist | `#F2F6F4` | Main canvas |
| Chalk | `#FFFFFF` | Record surface |
| Evergreen | `#23483E` | Navigation and primary text |
| Pine leaf | `#24715D` | Primary action and selected state |
| Dry grass | `#C08A23` | Upcoming/attention marker |
| Graphite | `#303A36` | Supporting text and rules |

This is a deliberate move away from the current blue baseline. Validate all semantic pairings against contrast requirements before token lock.

### Typography direction

- **Single family:** Atkinson Hyperlegible for interface text, numbers and controls; use weight/size changes rather than a decorative display face.
- **Record names:** medium weight, sentence case; brand/model remain secondary.
- **Dates and amounts:** tabular numerals, fixed alignment; never shrink below comfortable reading size to fit a row.
- **Copy:** plain Vietnamese labels; avoid all-caps metadata and catalog jargon.

### Component styling

- List entries get a restrained category marker (subscription vs asset) and an explicit text label.
- Use subtle open rows and selective separators; avoid repeated rounded cards and shadows.
- Optional record detail sits in labeled groups; notes remain text, not a fake document preview.
- Use a simple, consistent line icon only where it identifies an action or category; never invent provider logos.
- Status pills are compact and text-bearing; `DELETED` and `EXPIRED` are visibly different lifecycle concepts.

### Advantages, tradeoffs and fit

- **Advantages:** supports the user's need to return to record history; makes asset details and soft-delete lifecycle easy to understand; works naturally for CRUD lists.
- **Tradeoffs:** dates may lose prominence unless row hierarchy is carefully maintained; the product could read as a static inventory rather than a timely reminder tool; two record types need distinct but related list patterns.
- **Fit:** high for warranty records, history and restoration; medium for the renewal-first dashboard and currency/budget summary.

## Direction C — The Personal Exchange Desk

### Design concept

Treat MyRenewals as a transparent personal money desk. It does not imitate a trading terminal; it makes each amount accountable by showing its **original value → account-currency value → rate timestamp** as one readable unit. The memorable element is the conversion line and the single monthly cap marker.

### Visual personality

Clear-eyed, analytical and trustworthy, but still light enough for a personal tool. It emphasizes provenance of money over abstract financial charts. No market tickers, charts or trading metaphors are introduced.

### Layout strategy

- Dashboard: monthly cost and cap share one purposeful budget panel; original and converted totals are shown together; upcoming dates remain a separate chronological column/section.
- Lists: record name/date on the left; amount and converted value aligned to the right; rate/time detail revealed inline or on detail, not hidden behind hover.
- Detail: original amount, account-currency amount and rate timestamp grouped together; history follows.
- Phone: stack conversion values vertically and keep the cap warning adjacent to the amount being added.
- Align prose left and all numeric values right; do not center financial data.

```text
DESKTOP
┌──────────┬──────────────────────────────────────────────┐
│ nav      │ Monthly cost                     This month │
│          │ VND 1,240,000  →  USD 49.60                 │
│          │ Rate: ... · Updated: ...                    │
│          │ Cap ━━━━━━━━━━━  82%                         │
│          │ Due today / next dates      Record list      │
└──────────┴──────────────────────────────────────────────┘

PHONE
┌──────────────────────────┐
│ Monthly cost             │
│ VND 1,240,000            │
│ USD 49.60 · rate/time    │
│ Cap status and warning   │
│ Due today                │
│ Next records             │
├──────────────────────────┤
│ Home  Subs  Items  Dates │
└──────────────────────────┘
```

### Color direction

| Name | Hex | Role |
|---|---|---|
| Blue haze | `#F4F5FB` | Main canvas |
| Clean white | `#FFFFFF` | Reading surface |
| Ink navy | `#22304B` | Primary text |
| Indigo | `#5657C9` | Primary action and active navigation |
| Clear teal | `#168A91` | Conversion/neutral positive context |
| Persimmon | `#B94D3B` | Over-limit/overdue emphasis with text label |

Keep conversion color distinct from status color; do not imply that a currency conversion is a success/error state.

### Typography direction

- **Interface:** IBM Plex Sans, regular/medium, supports a data-aware personality without the terminal look.
- **Amounts:** same family with tabular numerals and stronger weight; currency code remains visible.
- **Headings:** restrained size and weight; avoid oversized marketing-style hero numbers.
- **Reading density:** short labels, legible rate timestamp and source context; allow the original and converted values to wrap on phone.

### Component styling

- Amounts use a paired-value row, not a chart or decorative exchange arrow; the relationship is stated in text.
- Cap is a labeled meter with remaining/over amount, not color alone.
- Dense data stays in aligned rows; reserve surfaces for the conversion/cap group and important warnings.
- Warning panel appears before save and the overage amount appears after save, matching product behavior.
- Rate timestamp is a visible secondary line, never tooltip-only.

### Advantages, tradeoffs and fit

- **Advantages:** directly supports default-currency conversion, stale-rate disclosure and the monthly cap; gives financial amounts an understandable source trail.
- **Tradeoffs:** risks feeling like a finance product and reducing warranty salience; the conversion detail can crowd phone layouts; requires careful distinction between recurring cost and one-time spending.
- **Fit:** high for currency/budget requirements; medium-high overall if date and warranty sections retain equal visual priority.

## Comparison for review

| Direction | Strongest organizing idea | Strongest requirement fit | Main risk |
|---|---|---|---|
| A — Renewal Almanac | Chronological time rail | Upcoming, due-today and renewal visibility | Currency/budget could feel secondary |
| B — Home Record Index | Identity and lifecycle of saved records | Warranty details, history and restore | May feel static rather than time-sensitive |
| C — Personal Exchange Desk | Money provenance and monthly cap | Currency conversion and budget warnings | Can over-financialize warranty tracking |

No direction is selected in this document. Reviewer choice should consider the Dashboard and subscription/warranty list together, not palette alone.

## Review against the non-generic requirement

- Each proposal is organized around a different product truth: time, record identity, or money provenance.
- None relies on a generic set of equal metric cards, decorative gradients, a stock hero illustration or an invented service logo.
- Visual accents are limited to meaningful dates, money conversion and lifecycle states.
- Contrast, text size, keyboard states and phone touch targets remain mandatory after the reviewer chooses a direction.
