# MyRenewals — Component Guidelines

## Basis and shared rules

These guidelines implement selected **Direction C — Modern Creative SaaS** with the later-approved **Monthly Statement** dashboard composition. Space Grotesk, small Electric Sky/Chartreuse identity accents, chronological event rows and a restrained cobalt action style are the recurring cues. Product behavior and field rules remain as specified in the approved IA/UX and requirements documents; component styling must not imply new actions.

Across components, provide visible focus, keyboard access, clear labels, adequate contrast and equivalent touch access. Do not communicate state by color alone, hide actions on hover, or announce success before an operation succeeds. Respect reduced-motion preferences. Phone targets should be approximately 44×44px.

## Buttons and links

| Variant | Purpose |
|---|---|
| Primary | Main action such as Save or Add |
| Secondary | Supporting action such as Cancel or Back |
| Quiet | Low-emphasis action in a toolbar or row |
| Destructive | Delete action, paired with explicit consequence/confirmation where required |
| Text link | Navigation to a related page or list |

- **Default:** stable size and label; avoid multiple competing primary buttons in one group.
- **Hover:** deepen primary fill or tint the quiet surface; do not scale or shift layout.
- **Focus:** 2px visible cobalt-deep ring with offset; keyboard focus must not be obscured.
- **Active:** use the pressed token and preserve label contrast.
- **Disabled:** muted text/border and non-interactive semantics; explain unmet requirements through nearby text where needed.
- **Loading:** keep the action label understandable, show a small progress indicator, prevent duplicate submission, and expose the busy state accessibly.

Links remain visibly distinguishable from body text and show focus. Underlining is preferred in long-form or dense content; do not rely on cobalt color alone.

## Inputs and forms

Applies to text/password, amount and currency, date/time and timezone, and range filters already named in the UX Specification.

- **Default:** visible label above the control, concise hint only where needed, and a quiet border on a white surface.
- **Hover:** border becomes slightly stronger without changing geometry.
- **Focus:** cobalt-deep outline/ring; keep the typed value and label readable.
- **Active/filled:** preserve entered value and show selected date/time or currency in full.
- **Disabled:** muted surface and text, with the reason available nearby if it is not self-evident.
- **Loading:** use only when a field is actually waiting for data; do not replace user input with a skeleton.
- **Error:** mark the field with danger color and an inline text explanation; associate the message programmatically. Keep the value where correction is possible.
- **Success:** use a concise confirmation for completed save/update only; field validity alone does not need celebratory feedback.

Amount fields keep original currency visible; converted amount, rate and update time use a separate explanatory line. Date/time fields keep timezone context visible where the UX requires it. A blank time is represented according to the approved default of 00:00; no visual hint should suggest a different default.

## Search and filters

Search is name-based; filter controls cover name, price range and the specified date ranges. Keep active filters visible and removable, and provide a clear distinction between an empty dataset and no matching results. Preserve criteria while loading or when a recoverable request fails. Do not add filter categories that are not in the requirements.

## Tables, record rows and cards

- **Desktop default:** open table/list rows with thin separators, consistent column alignment and date/status adjacent. Amounts align on their decimal edge.
- **Hover:** subtle row surface tint only; row actions remain discoverable without hover.
- **Focus:** visible focus on interactive row/link/action; keyboard order follows visual order.
- **Active/selected:** use a clear surface tint and marker; do not rely on text color alone.
- **Disabled:** indicate unavailable row actions with disabled semantics and, when useful, a short reason.
- **Loading:** skeleton rows preserve approximate column geometry; do not make skeletons look like valid records.
- **Empty:** distinguish “no records yet” from “no results for these criteria”; offer only actions already supported by the page.
- **Error:** show a concise explanation and retry only where the request can be retried; do not replace saved record history with an error state.
- **Success:** show save/update/delete/restore feedback only after the operation succeeds.

On phone, use a stacked record card with the same hierarchy: name, date/time, labeled status, then amount and relevant actions. Keep conversion provenance available when the UX calls for it. Do not encode the event rail as an interactive calendar unless a separately approved requirement defines that behavior.

## Chronological events and due dates

Chronological event rows organize the approved renewal sequence; they are not an interactive calendar. Use readable date labels and a restrained marker for the next event. Keep exact dates and times in the event row; a marker must not be the only source of a deadline. At narrow widths, retain the next event, due-today section and chronological order. Avoid animation that moves the user's focus when data changes.

Due/overdue/today indicators pair a label and date/time with color or a simple icon. Sort and group according to approved behavior; visual emphasis must not change business ordering.

## Navigation

- **Desktop sidebar:** persistent, text-labeled destinations; active item uses a marker and surface tint. Hover is subtle; focus is explicit; disabled destinations, if any, remain visibly unavailable.
- **Phone bottom bar:** four destinations from the approved IA, fixed above the safe area. Active state uses icon and label treatment, not color alone. Keep the last content/action clear of the bar.
- **Tablet compact form:** preserve current-page clarity and accessible names when labels are visually reduced.
- **Loading/error:** navigation remains stable while page content loads or fails; do not show a full-page blank state in place of navigation.

## Dialogs and alerts

Dialogs are reserved for decisions requiring confirmation. A delete confirmation names the subscription or asset and states the effect; Cancel is a clear escape route. Focus enters the dialog, stays within it, and returns to the trigger after close. On phone, actions remain visible without horizontal scrolling.

Budget warnings are non-blocking and follow the approved sequence: warn before save when the new amount reaches the cap, allow the user to continue, then show the saved overage amount after successful save. Do not style that warning as a failed save. Error alerts explain failure and offer retry only when supported.

## Status, empty, loading, error and success patterns

| Pattern | Visual treatment | Required behavior |
|---|---|---|
| Status | Text label plus optional shape/icon and semantic color | Keep subscription state, warranty expiry, time condition and `DELETED` distinct |
| Loading | Small inline progress for actions; skeleton for page data | Preserve navigation and context; avoid false content |
| Empty | Plain explanation with a relevant supported next action | Differentiate no saved records from no search/filter matches |
| Error | Text explanation adjacent to affected content; danger color/icon as support | Preserve entered data and history; retry only when available |
| Success | Brief confirmation using Tide or neutral confirmation treatment | Show only after server-confirmed completion; avoid relying on a transient toast as the only record of the result |
| Disabled | Reduced emphasis plus true disabled semantics | Keep label readable and provide reason when the disabled state could be unclear |

Lifecycle labels are explicit: `ACTIVE`, `PAUSED`, `CANCELLED`, warranty-derived `UNDER_WARRANTY`, `EXPIRING_SOON`, `EXPIRES_TODAY`, `EXPIRED`, and record `DELETED` are not interchangeable. A deleted record remains visually distinct from an expired warranty and its retained history remains readable.

## Motion and responsive behavior

Use short opacity/color transitions for hover and state changes; no scale, parallax or decorative movement for the time rail. Honor reduced-motion preferences by removing nonessential transitions. At phone widths, forms become one column, wide tables become cards, and dialogs fit the viewport with internal scrolling if needed. At desktop widths, retain persistent sidebar and table scanning. Verify all states at the approved phone, tablet and desktop targets before implementation.
