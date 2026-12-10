# MyRenewals — Design System

## Selected direction and scope

**Selected visual direction: C — Modern Creative SaaS.** The later-approved **Monthly Statement** is the dashboard composition; it does not replace Direction C. Keep Direction C's precise, energetic identity through Space Grotesk, restrained Electric Sky and Chartreuse accents, and expressive but orderly data bands. The monthly total and cap lead the dashboard; due-today and chronological upcoming rows retain their approved priority.

This is a design specification, not page implementation. The IA/UX Specification remains the source for product behavior. Tokens below define a light theme for the initial design; a dark theme is not included because no product requirement currently calls for it.

## 1. Color tokens

Use three layers: palette values (primitive), purpose-based semantic aliases, then component aliases only where a component needs a distinct role. Status must always include a readable label and must never depend on color alone.

### Primitive palette

| Token | Value | Use |
|---|---|---|
| `color.frost` | `#F4F7FA` | Main page canvas |
| `color.white` | `#FFFFFF` | Reading surfaces and text on strong fills |
| `color.ink` | `#183042` | Primary text and navigation |
| `color.cobalt` | `#356AE6` | Primary action fill, selected date, active navigation |
| `color.cobalt.deep` | `#2F61D1` | Cobalt text/link on Frost |
| `color.electric-sky` | `#B9D2FF` | Graphic date marker and selected surface; not small text |
| `color.chartreuse` | `#D6E85E` | Small brand marker paired with ink; not a status color |
| `color.tide` | `#2F7F76` | Positive/secondary accent |
| `color.amber` | `#A85A24` | Due-soon and attention accent |
| `color.danger` | `#B42318` | Destructive and error state |
| `color.warning` | `#8A4B00` | Warning text on light surfaces |
| `color.slate` | `#465867` | Secondary text |
| `color.rule` | `#D7E0E8` | Dividers and quiet borders |
| `color.disabled` | `#687784` | Disabled text on light surfaces |

### Semantic aliases

| Semantic token | Light value | Application |
|---|---|---|
| `surface.canvas` | `color.frost` | App background |
| `surface.default` | `color.white` | Forms, dialogs, table/list surfaces |
| `surface.subtle` | `#EAF0F5` | Quiet grouping and hover backgrounds |
| `text.primary` | `color.ink` | Headings and body |
| `text.secondary` | `color.slate` | Supporting detail |
| `text.on-strong` | `color.white` | Text over cobalt, Tide, amber, danger |
| `text.link` | `color.cobalt.deep` | Links on Frost or white |
| `border.default` | `color.rule` | Inputs, separators, card outlines |
| `border.control` | `#7C8B98` | Input/control boundary where a visible edge is needed |
| `action.primary` | `color.cobalt` | Main action background |
| `action.primary-hover` | `#2E5FCF` | Main action hover |
| `action.primary-pressed` | `#244FB8` | Main action pressed |
| `focus.ring` | `color.cobalt.deep` | Visible keyboard focus ring |
| `status.success` | `color.tide` | Success state with label/icon |
| `status.attention` | `color.amber` | Due soon and attention with label/icon |
| `status.warning-text` | `color.warning` | Warning copy on light surface |
| `status.error` | `color.danger` | Error and destructive action |
| `status.info` | `color.cobalt.deep` | Informational state |

Status backgrounds should be pale tints (for example, Tide `#EAF5F2`, amber `#FFF3E8`, danger `#FDECEA`, cobalt `#EDF2FF`) with the corresponding semantic text color. Verify the actual text/background pair after any tint change. Electric Sky and Chartreuse are identity accents only; do not use them to replace status semantics or for small text.

### Contrast decisions

Text and essential control labels target WCAG 2.2 AA contrast: at least 4.5:1 for normal text and 3:1 for large text and non-text control boundaries. Checked relative luminance ratios for key pairs:

| Foreground / background | Contrast |
|---|---:|
| White / cobalt `#356AE6` | 4.82:1 |
| White / Tide `#2F7F76` | 4.75:1 |
| White / amber `#A85A24` | 5.06:1 |
| Ink / white | 13.63:1 |
| Ink / Frost | 12.68:1 |
| Deep cobalt `#2F61D1` / Frost | 5.21:1 |
| Control boundary `#7C8B98` / Frost | 3.50:1 |
| Original cobalt `#356AE6` / Frost | 4.48:1 — do not use for normal text |

The cobalt accent remains suitable as a filled control with white text. Use `text.link` for cobalt text on Frost. Status foregrounds on tinted surfaces require pair verification when those surfaces are finalized.

## 2. Typography

| Role | Family / weight | Size / line height | Notes |
|---|---|---|---|
| Display date / key amount | Space Grotesk Semibold | 32 / 40 px | Use sparingly for the next event or key figure |
| Page title | Space Grotesk Semibold | 28 / 36 px | Sentence case |
| Section title | Space Grotesk Semibold | 20 / 28 px | Clear group hierarchy |
| Card/row title | Source Sans 3 Semibold | 16 / 24 px | Service or asset name |
| Body | Source Sans 3 Regular | 16 / 24 px | Default reading size |
| Control label | Source Sans 3 Semibold | 14 / 20 px | Keep labels visible above fields |
| Supporting text | Source Sans 3 Regular | 14 / 20 px | Descriptions and help text |
| Compact metadata | Source Sans 3 Regular | 12 / 16 px | Only secondary metadata; never the sole way to convey a date/status |

Fallbacks: Space Grotesk, Arial, sans-serif and Source Sans 3, Arial, sans-serif. The standalone review prototype loads the approved families from Google Fonts; the production app should provide the approved font files with its own deployment so typography does not depend on a third-party request. Validate Vietnamese diacritics and number glyphs. Use tabular numerals for aligned prices, rates, and date/time columns. Keep prose at 16px where practical and avoid all-caps micro-labels.

## 3. Spacing scale

Use a 4px base scale, with 8px as the common layout rhythm: `space-1` 4px, `space-2` 8px, `space-3` 12px, `space-4` 16px, `space-6` 24px, `space-8` 32px, `space-10` 40px, `space-12` 48px, `space-16` 64px. Use 4px mainly for tight icon/text or label relationships; avoid compressing touch controls to fit dense data.

## 4. Border radius and elevation

| Token | Value | Use |
|---|---:|---|
| `radius.control` | 4px | Inputs and buttons; crisp, restrained shape |
| `radius.card` | 8px | Summary and event surfaces |
| `radius.dialog` | 12px | Modal/dialog container |
| `radius.pill` | 999px | Compact status indicator only |

Keep cards primarily flat with a border. Shadows are reserved for overlay separation: `shadow.popover: 0 4px 16px rgb(24 48 66 / 12%)`; `shadow.dialog: 0 12px 32px rgb(24 48 66 / 18%)`. Focus rings are outlines, not shadows: 2px solid `focus.ring` with a 2px offset.

## 5. Grid and containers

| Viewport | Grid | Page gutter | Content width |
|---|---|---:|---:|
| Phone, under 768px | 4 columns | 16px | Fluid |
| Tablet, 768–1023px | 8 columns | 24px | Fluid |
| Desktop, 1024px and up | 12 columns | 32px | Max 1280px, excluding navigation |

Desktop content begins after the persistent sidebar. Keep long forms at a readable width and allow list/detail data to use the available grid. Align page title, filters, table/list, and pagination to the same content edges. Phone has no horizontal page scroll; wide tables become record cards.

## 6. Buttons

| Variant | Treatment | Use |
|---|---|---|
| Primary | Cobalt fill, white label | Main page action, one per action group where possible |
| Secondary | White/Frost surface, ink label, default border | Supporting action |
| Quiet | Transparent, deep-cobalt label | Low-emphasis action |
| Destructive | Danger fill with white label, or danger text with explicit confirmation | Delete actions |
| Icon button | Quiet surface, visible accessible name/tooltip | Only for a familiar single action; never icon-only without an accessible name |

Desktop controls are at least 40px high; phone targets are approximately 44×44px. Include leading/trailing icons only when they clarify the action. Do not use color or size animation as the only feedback.

## 7. Inputs and forms

Visible labels sit above fields; placeholders are examples, not labels. Text, password, amount/currency, date/time, timezone and range-filter fields share the same border, radius, spacing and focus treatment. Error text appears next to the field and describes how to correct the value. Preserve entered values after recoverable save errors. Currency conversion context (original amount, converted value, rate and update time) is explanatory content adjacent to the relevant amount, not compressed into a placeholder.

## 8. Tables and lists

Desktop tables use a clear header, thin horizontal rules and aligned columns. Names and dates align left; money aligns by decimal edge; numeric values use tabular numerals. Status text remains adjacent to its date or record name. Row actions remain available to keyboard users and are not hover-only. On phone, convert each row to a record card with name, due date/time, amount and labeled status; preserve the same information and action access.

## 9. Cards

Use cards only for a distinct grouping: a next-event/date treatment, monthly cap warning, or a summary that needs separation. Avoid wrapping every table row or dashboard value in its own card. Keep the event title, date/time, status and relevant amount in a stable order. Cap warning content must state the threshold context and the amount over the cap when saved, as specified by the UX requirements.

## 10. Navigation

- Desktop: persistent sidebar with Dashboard, Subscriptions, Warranties, Upcoming and account/settings access; active item uses a left marker plus label and a subtle cobalt surface.
- Phone: fixed four-item bottom navigation for Dashboard, Subscriptions, Warranties and Upcoming; include safe-area padding and keep page content clear of the bar.
- Tablet: compact navigation may reduce sidebar width; maintain visible labels for the active destination and accessible names for icon controls.
- Current location is conveyed by more than color. Navigation targets meet the phone touch-size guidance.

## 11. Modals and dialogs

Use a dialog for decisions that need immediate confirmation, such as deleting a named record. State the consequence in plain language; provide a clear cancel route and keep focus contained and restored on close. Budget threshold warnings must follow the approved pre-save and post-save behavior; they are warnings, not blocking confirmation dialogs. Dialogs must fit phone height, scroll internally if necessary, and keep actions reachable.

## 12. Status indicators

Use a short text label, optional simple shape/icon, and semantic color. Do not collapse independent concepts into a single color: subscription lifecycle (`ACTIVE`, `PAUSED`, `CANCELLED`), warranty-derived status (`UNDER_WARRANTY`, `EXPIRING_SOON`, `EXPIRES_TODAY`, `EXPIRED`), and record deletion (`DELETED`) remain distinct. Upcoming, due today and overdue are time conditions; show the date/time alongside them. `EXPIRED` and `DELETED` must remain distinguishable in text and history views.

## 13. Responsive breakpoints and theme

Breakpoints follow the UX targets: phone `<768px`, tablet `768–1023px`, desktop `≥1024px`; verify phone layouts at 360px and 390px, and desktop at 1024px and 1440px. Desktop is the first priority; tablet refinement can follow. Light theme is the initial direction. Dark theme tokens and behavior are out of scope until there is a product requirement and contrast review.
