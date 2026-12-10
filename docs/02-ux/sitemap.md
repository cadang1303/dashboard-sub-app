# MyRenewals — Sitemap

Routes below are proposed information architecture labels for the UX specification, not implemented URLs or API contracts. Requirement identifiers are defined in [information-architecture.md](information-architecture.md).

```text
Public
├── Login
├── Register
├── Verify email
├── Forgot password
└── Reset password

Authenticated app
├── Dashboard
├── Subscriptions
│   ├── Subscription list
│   ├── Add subscription
│   ├── Subscription detail
│   │   └── Change history
│   ├── Edit subscription
│   └── Deleted subscriptions
│       └── Deleted record history / Restore (within 7 days)
├── Warranties
│   ├── Warranty list
│   ├── Add warranty
│   ├── Warranty detail
│   │   └── Change history
│   ├── Edit warranty
│   └── Deleted warranties
│       └── Deleted record history / Restore (within 7 days)
├── Upcoming
├── Account (menu)
│   ├── Account settings
│   │   ├── Default currency
│   │   ├── Account timezone
│   │   └── Monthly spending limit
│   ├── Change password
│   └── Log out
└── One-time expense entry [P1; fields and management flow pending]
```

## Page register and requirement mapping

| Page | Proposed route | Primary actor | Requirement mapping |
|---|---|---|---|
| Login | `/login` | Visitor | AUTH-03, AUTH-06, UXR-AUTH |
| Register | `/register` | Visitor | AUTH-01, AUTH-02, AUTH-05, UXR-AUTH |
| Verify email | `/verify-email` | Visitor | UXR-AUTH |
| Forgot password | `/forgot-password` | Visitor | UXR-AUTH |
| Reset password | `/reset-password` | Visitor | UXR-AUTH |
| Dashboard | `/dashboard` | Account owner | DASH-01…05, UXR-FX, UXR-BUDGET, UXR-DASH |
| Subscription list | `/subscriptions` | Account owner | SUB-02, SUB-07, SUB-09, UXR-LIST, UXR-LIFECYCLE |
| Add subscription | `/subscriptions/new` | Account owner | SUB-01, SUB-05…07, SUB-10, UXR-DATETIME, UXR-FX, UXR-BUDGET |
| Subscription detail | `/subscriptions/:id` | Account owner | SUB-02, SUB-08, UXR-DATETIME, UXR-LIFECYCLE |
| Edit subscription | `/subscriptions/:id/edit` | Account owner | SUB-03, SUB-05…10, UXR-DATETIME, UXR-FX, UXR-BUDGET, UXR-LIFECYCLE |
| Deleted subscriptions | `/subscriptions/deleted` | Account owner | UXR-LIFECYCLE |
| Warranty list | `/warranties` | Account owner | WAR-02, WAR-07, BR-08, UXR-LIST, UXR-LIFECYCLE |
| Add warranty | `/warranties/new` | Account owner | WAR-01, WAR-05…06, BR-10, UXR-DATETIME |
| Warranty detail | `/warranties/:id` | Account owner | WAR-02, BR-08, UXR-DATETIME, UXR-LIFECYCLE |
| Edit warranty | `/warranties/:id/edit` | Account owner | WAR-03, WAR-05…07, BR-10, UXR-DATETIME, UXR-LIFECYCLE |
| Deleted warranties | `/warranties/deleted` | Account owner | UXR-LIFECYCLE |
| Upcoming | `/upcoming` | Account owner | UPC-01…05, BR-05, BR-07…09, UXR-NOTIFY, UXR-DATETIME |
| Account settings | `/account/settings` | Account owner | AUTH-04, UXR-FX, UXR-BUDGET, UXR-DATETIME |
| Change password | `/account/security` | Account owner | UXR-AUTH |
| One-time expense entry | `/expenses/new` (provisional) | Account owner | UXR-BUDGET; field-level requirements pending OQ-01 |

## Route access behavior

- Public routes are available without a session. An authenticated visitor opening Login/Register may be sent to Dashboard only if the session is valid; exact redirect policy is not otherwise specified.
- Protected routes require an authenticated session. An expired/missing session returns the user to Login with a safe return path where supported.
- A record ID outside the current user's ownership resolves to the standard not-found state; do not reveal that the record exists.
- `/` is a neutral entry point: show Login for a visitor and Dashboard for an authenticated owner. This is a proposed routing convenience, not a new product feature.
- Deleted record pages retain historical access indefinitely. Restore action is available only during the first 7 days after deletion; after that, show read-only history.
- One-time expense route remains a P1 placeholder until its fields, list/detail needs and edit/delete behavior are resolved.
