# NVector — Approvals Page Production Audit (Read-Only)

| | |
|---|---|
| **URL** | `https://app.nvector.io/approvals` |
| **Audit date** | 2026-11-24 |
| **Session** | Existing GRC Chrome profile (Claude in Chrome), signed in as **Demo Admin** (role badge in sidebar footer: **CISO**) |
| **Viewport inspected** | 2560 × 1249 CSS px (DPR 1), maximized window. Screenshots are downscaled to ~1538–1568 px wide. |
| **Production data changed** | **None** (see §6 and §18) |
| **Local app code changed** | **None**. Only this report and `docs/audits/screenshots/approvals/*` were added. |

**Legend used throughout**

- **Observed**: verified directly in the production UI (or its live DOM / network).
- **Observed (code)**: read from the production JavaScript bundle shipped to the browser for this page. It is the shipped behavior, but it was not exercised end-to-end.
- **Inferred**: a reasonable interpretation that was not directly verified.
- **Not verified**: could not be inspected safely, or was not reachable.
- **Recommendation**: a suggestion, not existing functionality.

---

## 1. Executive Summary

The Approvals page is a **single-table register of approval requests** with no KPI cards, charts or visualizations. It has:

- A page header with title **Approvals**, a dynamic subtitle (`4 requests · 1 pending`), an **Export** menu (CSV / PDF / HTML) and a primary **+ New Approval** button.
- A full-width **structured query search bar** with field/operator/value autocomplete, inline syntax errors, a match counter, a clear button and a **How to search** help dialog. The query is synced to the URL (`?q=`).
- Five **status filter pills**: `All` · `Pending` · `Approved` · `Rejected` · `Expired`. Status filtering is server-side.
- A 6-column table (`REF`, `REQUEST`, `PROGRESS`, `STATUS`, `VALIDITY`, and an unlabeled delete column `✕`). There is no sorting, pagination, row selection or bulk actions.
- A **row-click detail modal** that shows the status, routing mode, subject, raised-by, due date, validity and the **approval chain** with per-step decisions, timestamps, typed-name e-signatures and comments. For the current user's own pending step it offers **Sign in-app**: an inline form with **Approve & sign** / **Reject**, a typed full name, and a comment that is required to reject.
- A **New Approval Request** modal: title, description, subject type (7 types) with a record picker, validity (auto-expire), due date, routing (Sequential/Parallel × All/Any one), and a dynamic list of approver/reviewer steps that accept a role or a person. Segregation of duties is enforced.

Current production data: **4 requests** (APR-001…APR-004), 3 Approved and 1 Pending (overdue). All subjects are Policies.

**Most important findings**

1. **"Cancel request" runs immediately with no confirmation** (Observed (code): `onClick → cancel API`, with no confirm dialog). One misclick changes production state. Not clicked during this audit.
2. **Rows cannot be opened by keyboard.** Rows have `tabindex=-1`, no role and no key handler, so keyboard users cannot reach the detail modal or the signing flow.
3. **Row delete buttons (`✕`) have no accessible name, tooltip or column header.** The only cue is the confirmation dialog `Delete "<title>"? This cannot be undone.`
4. **The filtered empty state reuses the "no data" message** (`No approval requests` / `Route a request to approvers and collect e-signatures.` + `+ New Approval`) even when a search or tab filter is what hides the records.
5. **Data inconsistency in the UI:** APR-001 shows `Approved` / `1/1 approvers` while its second step (Demo Admin · Reviewer) is still `Pending` and offers `Sign in-app`. The "Any one" and "approver-only counting" logic is not explained in the list.
6. **Export menu items have no accessible names** in the accessibility tree (empty `menuitem`s).
7. Responsive layouts **could not be rendered**. The window could not be resized, and the app blocks framing. Breakpoint behavior is documented as *Inferred* from the shipped Tailwind classes.

---

## 2. Audit Scope and Methodology

**In scope:** everything reachable from `/approvals` without changing production data: header, search, help dialog, filter pills, table, row hover, detail modals for all 4 records, inline sign form, New Approval form (including client-side validation), subject picker, export menu and column chooser, delete confirmation, topbar notifications and account menu, keyboard tabbing, DOM/CSS styling and network calls.

**Method**

1. Opened a new tab in the GRC Chrome profile and navigated to the exact URL. The session was already authenticated (topbar avatar `DA`, notifications `2 unread`).
2. Captured screenshots and extracted the accessibility tree, page text and computed styles via JS (read-only).
3. Opened every menu, dialog and picker. Before clicking any control that might write data, I read the shipped page bundle to confirm what it does:
   - `Sign in-app` only toggles an inline form, and approval needs a typed name plus a button press → safe to open.
   - `Create & Route` validates on the client before any API call → safe to click with incomplete data. The network log confirmed no POST.
   - `✕` opens an in-app confirm dialog → opened and **Cancelled**.
   - `Cancel request` fires immediately → **not clicked**.
   - Export → `CSV` opens a column chooser. `PDF`/`HTML` would download a file → **not clicked**. The CSV dialog was **Cancelled**.
   - `Download this row` / `Download these 0` (search results download) → **not clicked**, because it would download a file.
4. Confirmed at the end that all 4 records were unchanged.

**Limitations**

- The window is maximized at 2560 px and `resize_window` had no effect. An iframe at fixed widths was refused by the app's framing policy (screenshot 35). **Tablet/mobile layouts were not rendered.**
- The signed-in user is the requester on all records, so the approver view (Approve/Reject as the step owner on someone else's request) was seen only through APR-001's reviewer step.
- No Rejected, Expired, Cancelled or Draft records exist, so their row rendering was not observed. It is described from code where possible.

---

## 3. Page Structure and Layout

### 3.1 App shell (Observed)

| Region | Details |
|---|---|
| **Sidebar** (`aside`) | Width 256 px (`w-64`), background navy `rgb(15,34,64)`. Brand: shield logo + **NVector** / `GRC Platform`. Sections (small uppercase labels with letter badges): **Governance**, **Administration**, **Risk**, **Compliance**. Active item **Approvals** is highlighted with a translucent green background `rgba(220,252,231,0.2)`, white text and a teal icon. Several items are rendered bold (Policies, Org Hierarchy, Risk Register, Vulnerabilities, Asset Inventory, Controls Library); this looks like a "recently visited/pinned" emphasis (Inferred). The nav scrolls independently with a thin scrollbar. Footer: green pill `● CISO` and caption `SBP CRMD Circular 01/2026`. Hidden helper text: `Menu items you cannot open are hidden`. |
| **Topbar** (`header`) | 64 px high, white, bottom border `slate-200`. Left: page title **Approvals** (an h1-level heading duplicating the page H1). Right: bell **Notifications (2 unread)** with a red count badge, and a green circular avatar **DA** (**Account menu**). A hamburger **Open menu** button exists for small screens (hidden at desktop). |
| **Main** | `main` scrolls (`overflow-y-auto`), padding 24 px (16 px below `sm`). Page background `rgb(248,250,252)`. |

Sidebar links, in order: CISO Dashboard, Dashboard · *Governance:* Policies, Policy Library, Procedures, Tasks, **Approvals**, Reports, Audit Trail · *Administration:* Users, Teams, Org Hierarchy, Roles & Permissions, Access Governance, Org Structure · *Risk:* Risk Register, Vulnerabilities, Incidents, Asset Inventory, Vendors, Vendor Campaigns, Exceptions · *Compliance:* Compliance, Controls Library, Audit Projects, Monitoring, Evidence Vault, CAPA & Findings.

**Breadcrumbs:** none. Navigation context comes only from the topbar title and the active sidebar item.

### 3.2 Page content, top to bottom (Observed)

1. **Page header row** (`flex`, column below `sm`, row from `sm`, `mb-6`)
   - Left: **H1 `Approvals`** (24 px / 700 / `rgb(15,34,64)`). Subtitle `4 requests · 1 pending` (14 px / 400 / `slate-500 rgb(100,116,139)`).
   - Right: **Export** (ghost button with download icon, 13 px/500, slate-500, radius 10 px) and **+ New Approval** (filled teal `rgb(16,163,127)`, white 14 px/500, radius 10 px, padding 6×16).
2. **Search bar**: full width, white, 1 px border, rounded. Leading magnifier icon, input (14 px), trailing **?** help icon (`How to search`). While a query is active: a match counter (`4 matches`, `1 match`, `0 matches`) and a clear `✕` appear. Focused state: teal border. Error state: red border plus a red message below.
3. **Search results strip** (only while a query is active): `1 row matched` / `0 rows matched` + an outlined teal button `⤓ Download this row` / `Download these 0`.
4. **Status filter pills** (`flex-wrap gap-2 mb-5`): `All` `Pending` `Approved` `Rejected` `Expired`. Selected: navy background, white text, navy border. Unselected: white background, slate-600 text, slate-200 border, hover slate-50. Radius 8 px, padding 6×12, 14 px.
5. **Table card**: white, 1 px border `slate-100 rgb(241,245,249)`, radius 12 px, `overflow-hidden`. The inner wrapper has `overflow-x-auto`. Header cells: 12 px / 600 / slate-500, **uppercase**, padding 12×16, `whitespace-nowrap`. Body cells: 14 px, slate-800, padding 12×16. Row height ~65 px (more with extra lines). Rows have a hover tint and `cursor:pointer`. Rows are separated by light dividers.
6. Nothing below the table (no pagination, no footer). The page does not scroll vertically with 4 rows.

**Sticky/fixed elements:** the sidebar and topbar stay fixed because the shell is `h-screen overflow-hidden` and only `main` scrolls. The table header is **not** sticky (Observed: no sticky class or style).

**Horizontal scroll:** only inside the table wrapper (`overflow-x-auto`). No page-level horizontal scroll at 2560 px.

**Typography:** `system-ui, "Segoe UI", Roboto, sans-serif`. Refs and subject refs (`APR-004`, `POL-004`) use a monospace font.

### 3.3 Color tokens observed

| Use | Value |
|---|---|
| Navy (sidebar, H1, selected pill) | `rgb(15,34,64)` |
| Primary teal (buttons, focus) | `rgb(16,163,127)`; deeper teal `rgb(13,122,95)` |
| Page background | `rgb(248,250,252)` |
| Approved badge | background `rgb(220,252,231)`, text `rgb(22,101,52)`, pill radius 9999 px, 12 px/500 |
| Pending badge | background `rgb(254,243,199)`, text `rgb(180,83,9)` |
| "waiting on …" text | amber `rgb(180,83,9)`, 12 px |
| "due … — overdue" text | red `rgb(185,28,28)`, 12 px/500 |
| Muted text | slate-500 `rgb(100,116,139)`, slate-400 |
| Delete confirm button | dark red filled |

---

## 4. Exact Text and Content Inventory

### 4.1 Page

| Element | Exact text |
|---|---|
| Browser tab title | `Approvals · NVector` |
| Topbar title / H1 | `Approvals` |
| Subtitle (All) | `4 requests · 1 pending` |
| Subtitle (Pending tab) | `1 request · 1 pending` |
| Subtitle (Approved tab) | `3 requests` |
| Subtitle (Rejected/Expired/no match) | `0 requests` |
| Subtitle rule (code) | `` `${n} request${n===1?'':'s'}${pending ? ` · ${pending} pending` : ''}` ``, computed over the **currently loaded (filtered) rows** |
| Buttons | `Export`, `+ New Approval` |
| Search placeholder | `Search approvals — try approver = "Fatima" or due_date overdue` |
| Search help icon (tooltip and aria) | `How to search` |
| Filter pills | `All`, `Pending`, `Approved`, `Rejected`, `Expired` |
| Table headers (DOM: Title case; displayed uppercase) | `Ref`, `Request`, `Progress`, `Status`, `Validity`, *(blank)* |
| Row action | `✕` |
| Search counter | `4 matches` / `1 match` / `0 matches` |
| Results strip | `1 row matched` + `Download this row`; `0 rows matched` + `Download these 0` |
| Empty state title | `No approval requests` |
| Empty state description | `Route a request to approvers and collect e-signatures.` |
| Empty state button | `+ New Approval` |

### 4.2 Row content templates (Observed and Observed (code))

- Request cell: **title** (bold), optional **description** (slate, small), meta line: `<Subject type> <REF mono> <Subject label> · raised by <name> · <M/D/YYYY>`.
- Progress cell: one small circular chip per step (✓ = approved green; ring = current turn; grey = waiting) + `<approved>/<total> approvers` + (pending only) `waiting on <name>` + (pending with due date) `due <YYYY-MM-DD>` + ` — overdue` if past.
- Validity cell (code):
  - Approved with `valid_until`: `until <YYYY-MM-DD> (<N>d)`, red if negative.
  - Otherwise, if validity days are set: `<N>d once approved`.
  - Otherwise: `—`.
- Subject "Unverified" badge (code): `Unverified` (shown if the subject cannot be verified; not seen in data).

### 4.3 Detail modal text (Observed)

| Element | Text |
|---|---|
| Title | `<REF> — <title>` e.g. `APR-003 — Asset Managament policy approval v4` |
| Status line | `<badge>` · `0/1 approvers` · `Sequential · All must approve` / `Sequential · Any one approves` · (pending) `waiting on Maizah Kaleem` |
| No description | `No description was given when this request was raised.` (italic, muted) |
| Field labels | `Subject`, `Raised by`, `Due`, `Validity` |
| Raised by value | `Demo Admin on 11/22/2026` |
| Due value | `2026-11-23 — overdue` (red) / `2026-11-16` / *(row omitted if no due date)* |
| Validity value | `90 days once approved` / `until 2027-05-14 (171d left)` / (code) `— expired …d ago` / `No expiry` |
| Chain list (aria) | `Approval chain` |
| Step | `<name or role> · Approver` / `· Reviewer`, badge `Pending` / `Approved`, `Their turn` (green) |
| Decision line | `Decided by Nimra Khan as Compliance Manager · 11/15/2026, 10:44:40 PM · ✍ Nimra Khan — I approved this policy till next 3 months` |
| Actions | `Sign in-app`, (code) `Copy e-sign link` / `Copied!`, `Cancel request` (pending only) |
| Inline sign form | placeholder `Type your full name to sign` (aria `Your full name`), placeholder `Comment (required to reject)` (aria `Comment`), buttons `Cancel`, `Reject`, `Approve & sign` |
| Validation (code) | `A comment is required when rejecting: say why.` |
| Deep-link error (code) | `That approval request could not be opened. It may have been deleted, or you may not have access to it.` |

### 4.4 Delete confirmation (Observed)

- Title: `Delete Approval` (with a red warning-triangle icon)
- Message: `Delete "rerweer"? This cannot be undone.`
- Buttons: `Cancel`, `Delete` (red)

### 4.5 New Approval Request modal: see §8. Export dialog: see §10.

### 4.6 How to search dialog (Observed, verbatim content)

- Title: `How to search`
- Intro: `A search is a field, a symbol and a value — criticality = "critical". Text goes in quotes, as it would in a database query; numbers and dates do not (impact >= 4, review_date overdue). Type a word on its own to search names and descriptions instead. Picking more than one value in a filter writes in ( … ), which matches any of them. Every search stays inside your organisation automatically.`
- **APPROVALS — TRY ONE** (clickable chips): `status = "pending" and due_date overdue` · `subject_type = "policy"` · `valid_until expiring 30`
- **SYMBOLS** (Symbol | Means | Example):

| Symbol | Means | Example |
|---|---|---|
| `:` | contains (partial text) | `owner : "khan"` |
| `=` | equals exactly | `status = "OPEN"` |
| `!=` | is not | `status != "CLOSED"` |
| `in ( … )` | is any of these (an OR) | `severity in ("CRITICAL", "HIGH")` |
| `> >= < <=` | greater / less than | `impact >= 4` |
| `between a..b` | in a range | `impact between 3..5` |
| `has` | list contains | `tags has "PCI"` |
| `is empty / is set` | blank / not blank | `review_date is empty` |

- **DATES** (Type this | Finds): `overdue` → `A due or review date already in the past`; `today / yesterday` → `Dated today / yesterday`; `last 30d / last 3m` → `Within the last 30 days / 3 months`; `next 7d` → `Coming up in the next 7 days`; `this_week / this_month / this_quarter / this_year` → `In the current period`; `expiring 30` → `Expiring within the next 30 days`
- **COMBINING** (Example | Means): `category = "cyber" and status = "OPEN"` → `Both must be true`; `severity = "CRITICAL" or severity = "HIGH"` → `Either one`; `not status = "CLOSED"` → `Everything except closed`; `(status = "OPEN" or status = "MITIGATING") and impact >= 4` → `Brackets group the 'or'`
- **FIELDS IN APPROVALS** (field | label | type):

| Field | Label | Type |
|---|---|---|
| approver | Approver | text |
| created | Created | datetime |
| created_by | Raised by | text |
| decision | Step decision | pending, approved, rejected |
| description | Description | text |
| due_date | Due | date |
| ref | Reference | ref |
| signed | Signed | datetime |
| status | Status | draft, pending, approved, rejected… |
| step_role | Step role | approver, reviewer |
| subject_ref | Subject reference | ref |
| subject_type | Subject type | text |
| title | Title | text |
| updated | Last updated | datetime |
| valid_from | Valid from | date |
| valid_until | Valid until | date |
| validity | Days until expiry | number |
| validity_days | Validity (days) | number |

### 4.7 Topbar panels (Observed, briefly; these are global, not Approvals-specific)

- Notifications: header `Notifications` + `Mark all read`. Items seen: `Approval APR-004 fully approved`, `Approval APR-002 fully approved`, `Approval APR-001 fully approved`, each with a one-line body and a relative time. Unread items have a dot.
- Account menu: user name `Demo Admin`, the user's email (redacted here), role, `Settings`, `Change password`, `Sign out` (red). Not clicked.

---

## 5. Metrics and Data Visualizations

**Observed: the page has no KPI cards, charts, graphs, legends, axes or date-range controls.**

The only summary data are:

| Item | Value | Notes |
|---|---|---|
| Subtitle count | `4 requests · 1 pending` | Recomputed for the filtered set (see §4.1). Not clickable. |
| Per-row progress chips | 2 chips per row (one per step) | Micro-visualization. Colors: green ✓ = approved, white with teal ring = current turn, grey = waiting. The wrapper has `role="img"` with an aria-label, e.g. `Approval chain — Maizah Kaleem: Pending (their turn); Nimra Khan: Pending`. **No visible hover tooltip** (Observed: hovering shows nothing). Not clickable on its own (clicking opens the row detail). |
| `x/y approvers` | e.g. `1/1 approvers`, `0/1 approvers` | Counts **approver-role** steps only. Reviewers are excluded (Inferred from data: 2 steps, total = 1). |
| Search match counter | `N matches` | Inside the search bar. |

---

## 6. Approval Tables and Sample Records

### 6.1 Columns

| # | Header | Content | Sortable | Width (at 2560) |
|---|---|---|---|---|
| 1 | REF | `APR-00N`, monospace, muted | No | ~166 px |
| 2 | REQUEST | Title, description, subject + raised-by + created date | No | widest |
| 3 | PROGRESS | Step chips, `x/y approvers`, waiting on, due/overdue | No | |
| 4 | STATUS | Status badge (`status_display`) | No | |
| 5 | VALIDITY | until date (days) / `90d once approved` / `—` | No | |
| 6 | *(blank)* | `✕` delete button (stops row click) | — | |

`<th scope="col">` is present. No `aria-sort`. The cursor on headers is `auto`, so there is no sorting.

### 6.2 Records in the current production session (Observed)

| Ref | Title | Description | Subject | Raised by / created | Steps (aria) | Progress | Status | Validity | Due |
|---|---|---|---|---|---|---|---|---|---|
| APR-004 | rerweer | — | Policy `POL-004` Asset Management Policy v2 | Demo Admin · 11/22/2026 | Nimra Khan: Approved; Maizah Kaleem: Approved | ✓✓ `1/1 approvers` | Approved | `until 2027-02-20 (88d)` | 2026-11-19 (detail only) |
| APR-003 | Asset Managament policy approval v4 | gfdgf | Policy `POL-004` Asset Management Policy v2 | Demo Admin · 11/22/2026 | Maizah Kaleem: Pending (their turn); Nimra Khan: Pending | `0/1 approvers` · `waiting on Maizah Kaleem` · `due 2026-11-23 — overdue` | Pending | `90d once approved` | 2026-11-23 (overdue) |
| APR-002 | Asset Managament policy approval v3 | — | Policy `POL-002` Audit Control Policy | Demo Admin · 11/22/2026 | Nimra Khan: Approved; Maizah Kaleem: Approved | ✓✓ `1/1 approvers` | Approved | `until 2027-02-20 (88d)` | none |
| APR-001 | Asset Managament policy approval v2 | changes according to new company sturcture | Policy `POL-004` Asset Management Policy v2 | Demo Admin · 11/15/2026 | Compliance Manager (role): Approved; Demo Admin: Pending | ✓○ `1/1 approvers` | Approved | `until 2027-05-14 (171d)` | 2026-11-16 |

Typos ("Managament", "sturcture") are in the production data and are preserved here.

### 6.3 Table behaviors

| Feature | Result |
|---|---|
| Sorting | **None** (Observed) |
| Pagination / page size | **None** (Observed; 4 rows. Behavior with many rows is Not verified) |
| Row selection / checkboxes | **None** |
| Bulk actions | **None** |
| Row hover | Light background tint, pointer cursor (Observed) |
| Row click | Opens the **detail modal** (Observed) |
| Row keyboard access | **None**: `tabindex=-1`, no role (Observed) |
| Row action menu | None. Only `✕` (delete with confirm) |
| Loading state | 6 grey skeleton bars while the list loads after a tab change (Observed, screenshot 14) |
| Empty / filtered state | Same empty state for both (Observed) |
| Error state | An inline alert component shows the API error text (Observed (code); not triggered) |
| Deep link | `/approvals?open=<id>` opens the detail modal; the param is removed after load (Observed (code); not exercised) |

---

## 7. Filters and Search

### 7.1 Status filter pills

| Property | Finding |
|---|---|
| Label | No visible group label. Pills: `All` `Pending` `Approved` `Rejected` `Expired` |
| Control type | Plain `<button>`s styled as segmented pills. No `role="tab"` / `aria-pressed` (Observed) |
| Default | `All` |
| Options and values (code) | `""`, `pending`, `approved`, `rejected`, `expired` |
| Multi-select | No (single choice) |
| Combine with search | **Yes**, combined with AND (Observed: `status ="pending"` + `Approved` pill → 0 rows) |
| Apply behavior | Immediate. Triggers a server fetch `GET api.nvector.io/api/approvals/` with `status` (code) and shows a skeleton |
| Clear/reset | Click `All` |
| Persistence | **Not in the URL** (Observed: URL stays `/approvals`). Search `q` is in the URL. Tab state resets on reload (Inferred) |
| Results observed | All 4 · Pending 1 (APR-003) · Approved 3 · Rejected 0 · Expired 0 |
| Missing option | Status values `draft` and `cancelled` exist in search but have **no pill** (Observed) |

### 7.2 Search

| Property | Finding |
|---|---|
| Placeholder | `Search approvals — try approver = "Fatima" or due_date overdue` |
| Accessible name | combobox `Search` |
| On focus (empty) | Dropdown header `PICK A FIELD, OR TYPE A WORD TO SEARCH EVERYWHERE` listing all 18 fields (mono field name on the left, label on the right). Scrollable. |
| After a field | Dropdown `HOW TO COMPARE`: `:` contains · `=` equals exactly · `!=` is not · `in (` is any of these · `is empty` blank · `is set` not blank (operators shown for a text field) |
| After an enum field + operator | Dropdown `WHICH VALUE`: `draft`, `pending`, `approved`, `rejected`, `expired`, `cancelled` (for `status`) |
| Free-text fields | No value suggestions (e.g. `approver =`) |
| Incomplete query | Red border + message `'status =' needs a value after it.` |
| Live update | Yes, results update while typing (Observed). The URL updates to `?q=…` |
| Free word | Searches names/descriptions (help text). `approver` alone matched 4 (likely a free-text hit) |
| Match counter | `4 matches`, `1 match`, `0 matches` |
| Clear | `✕` inside the bar clears the query and restores all rows (Observed) |
| No results | `0 rows matched` + `Download these 0` (enabled) + generic empty state |
| Server-side | Query sent as `q` to the approvals API (code) |
| Results download | `Download this row` / `Download these N`: downloads the matched rows. **Not clicked** (file download) |
| Example chips | Clicking `status = "pending" and due_date overdue` in help fills the bar, closes the dialog and filters to APR-003 (Observed) |

---

## 8. Forms and Validation

### 8.1 New Approval Request (Observed)

Opened by `+ New Approval` (header) or the empty-state button. Modal title **`New Approval Request`**, `×` close, width 560 px (CSS), height ~900 px at default, `size: lg`. The form has `noValidate`; validation is in JS.

| # | Label (exact) | Control | Placeholder / default | Required | Options / behavior |
|---|---|---|---|---|---|
| 1 | `Title *` | text input, `maxlength=255` | empty | **Yes** | Error: `Title is required.` |
| 2 | `Description · optional` | textarea (resizable) | `Why this needs approval…` | No | — |
| 3 | `Subject type *` | native select | `Policy` | Yes | `Policy`, `Risk`, `Exception`, `Vendor`, `Control`, `Procedure`, `Finding`. Changing it **clears the chosen Subject** (Observed) |
| 4 | `Subject *` | button that opens a searchable popover | `Pick a record…` | **Yes** | Helper: `Pick the real record — no free typing, so the link is always valid.` Search placeholder: `Search policy by reference or name` / `Search risk by reference or name`. Lists `REF` + name, e.g. `POL-003 Access Control Policy`, `POL-001 Asset Management Policy`, `POL-004 Asset Management Policy v2`, `POL-002 Audit Control Policy`; for Risk: `R-001 Dummy - Ransomware disru…` … `R-004 Dummy - Data centre power …`. No match: `No policy matches "zzz".` Loaded from `GET /api/approvals/subjects/?type=policy`. Selected state shows a mono ref chip + name. Error: `Pick the record this approval is about.` |
| 5 | `Validity (auto-expire)` | native select | `3 months` | No | `3 months` (90), `6 months` (180), `12 months` (365), `No expiry` (0) |
| 6 | `Approvers due by` | native `type=date` + `Open calendar` button | `dd----yyyy` (locale mask) | No | Native date picker (Not opened). No min date enforced (`min` empty) |
| 7 | **ROUTING** → `Order` | radiogroup (segmented) | `Sequential` | — | `Sequential`, `Parallel`. In Parallel, step number badges become dots (Observed) |
| 8 | **ROUTING** → `Who must approve` | radiogroup (segmented) | `All` | — | `All`, `Any one`. Helper: `A rejection stops the request when "All" must approve; with "Any one", it continues until someone approves.` |
| 9 | **APPROVERS & REVIEWERS** → `Step N` rows | group: role select + assignee select + remove | Role `Approver`; assignee `Choose a role or a person` | ≥1 approver | Role: `Approver`, `Reviewer`. Assignee optgroups **Roles**: `Approver`, `CISO / Executive`, `Compliance Manager`, `Organisation Owner`; **People**: `Maizah Kaleem`, `Nimra Khan` (the current user is excluded). `Remove step N` (red ×). `+ Add approver / reviewer` adds a row |
| — | Info note | green info banner | `You can't approve your own request — segregation of duties is enforced.` | — | — |
| — | Footer | buttons | `Cancel`, `Create & Route` (submit, teal) | — | — |

**Validation order (Observed (code), confirmed in the UI):**

1. Missing title and/or subject → field errors (`Title is required.`, `Pick the record this approval is about.`), red field borders. **No request is sent** (network confirmed).
2. No step with an assignee → form-level alert (red ⓘ) `Add at least one approver.` (Observed, screenshot 26).
3. Steps exist but none has the `approver` role → `At least one approver is required.` (code).
4. Server step errors → `Check the approver rows marked below.` with per-row errors (code).

**Other behaviors**

- `Cancel` and `×` close immediately with **no unsaved-changes prompt**. Reopening shows a **reset** form (Observed).
- Escape closes the modal (Observed for other modals; Inferred here).
- On success the modal closes and the list refetches (code). **Not executed.**
- Payload fields (code): `title, description, subject_type, subject_id, routing_order, quorum, validity_days, due_date, steps[]`.
- A step model has a `backup` property in code, but no backup UI appeared when a role was chosen (**Not verified**).

### 8.2 Inline sign form (detail modal, Observed)

Shown after `Sign in-app` on the current user's pending step (APR-001, Demo Admin · Reviewer):

| Field | Control | Placeholder | Rule |
|---|---|---|---|
| Your full name | text | `Type your full name to sign` | Required for both buttons (they stay disabled until filled) |
| Comment | text | `Comment (required to reject)` | Required for Reject. Error `A comment is required when rejecting: say why.` |
| Buttons | `Cancel` (ghost), `Reject` (red outline, disabled), `Approve & sign` (green, disabled) | | **Not submitted** |

---

## 9. Buttons and Interactive Actions

| Label | Location | Icon | Enabled | Effect | Modifies data? | Tested |
|---|---|---|---|---|---|---|
| Sidebar links (29) | Sidebar | Line icons | Yes | Navigate | No | Inventoried only |
| `Open menu` / `Close menu` | Topbar / sidebar (mobile) | Hamburger / × | Hidden at desktop | Toggle off-canvas sidebar (Inferred) | No | Not verified |
| `Notifications (2 unread)` | Topbar | Bell + red badge | Yes | Opens dropdown panel | `Mark all read` would | Opened only |
| `Account menu` (DA) | Topbar | Avatar | Yes | Menu: Settings, Change password, Sign out | Sign out would | Opened only |
| `Export` | Header | Download | Yes | Dropdown: CSV / PDF / HTML | No (downloads file) | Menu + CSV dialog opened; no download |
| `+ New Approval` | Header and empty state | — | Yes (permission `approvals:create`) | Opens New Approval modal | Only on Create & Route | Opened, validation tested |
| Search input | Below header | Magnifier | Yes | Live query + suggestions | No | Yes |
| `How to search` | Search bar right | ? circle (tooltip) | Yes | Help modal | No | Yes |
| Search clear `✕` | Search bar | × | When query present | Clears query | No | Yes |
| `Download this row` / `Download these N` | Under search | Download | When query present | Downloads results | No (file) | Not clicked |
| `All`/`Pending`/`Approved`/`Rejected`/`Expired` | Filter row | — | Yes | Server-side status filter | No | Yes |
| Table row | Table | — | Yes | Detail modal | No | Yes (all 4) |
| `✕` (per row) | Last column | × glyph | Yes | Opens `Delete Approval` confirm | **Yes, permanent delete** if confirmed | Opened → **Cancel** |
| `Delete` (confirm) | Confirm dialog | — | Yes | Deletes request | **Yes** | **Not clicked** |
| `Close` (×) | Every modal | × | Yes | Close | No | Yes |
| `Sign in-app` | Detail, own pending step | — | Only if `can_sign` | Toggles inline sign form | No (until Approve/Reject) | Opened → Cancel |
| `Approve & sign` / `Reject` | Inline sign form | — | Disabled until name entered | Decide step | **Yes** | **Not clicked** |
| `Copy e-sign link` | Detail step (email/external signer) | — | If the step has a `sign_url` | Copies URL, label becomes `Copied!` for 1.5 s | No | Code only; not present in data |
| `Cancel request` | Detail footer (pending only) | — | Yes | Cancels request **immediately, no confirm** | **Yes** | **Not clicked** |
| `Create & Route` | New Approval | — | Always enabled | Validate → POST | **Yes** | Clicked only with invalid data (no POST) |
| `+ Add approver / reviewer`, `Remove step N` | New Approval | +, red × | Yes | Edit steps (local) | No | Yes |
| Example chips (3) | How to search | — | Yes | Fill query | No | Yes (1) |
| Export column chooser: `Select all`, `Clear`, checkboxes, `Cancel`, `Export` | Export dialog | — | Yes | Choose columns / download | No (file) | Select/Clear/Cancel tested; Export not clicked |

---

## 10. Modals, Drawers, and Dropdowns

| Component | Trigger | Size (CSS px) | Contents | Close behavior |
|---|---|---|---|---|
| **How to search** modal | `?` icon | ~560 wide, tall with internal scroll; Fields table has its own inner scroll | §4.6 | `×`, Escape (Observed) |
| **Search suggestions** listbox | Focus/typing in search | Full search width, ~8 rows visible, scrollable | Fields / operators / values | Blur, selection |
| **Approval detail** modal (`role=dialog`, `aria-modal=true`) | Row click | 560 × ~460 (varies), radius 16 px, white, MUI elevation shadow, dimmed backdrop | §4.3 | `×`, Escape (Escape did not close it after the inline form was cancelled; `×` worked) |
| **New Approval Request** modal | `+ New Approval` | 560 × ~900 | §8.1 | `×`, `Cancel` (no dirty check) |
| **Subject picker** popover | Subject field | ~ field width | Search box + record list | Click outside, selection |
| **Export** menu (`role=menu`) | `Export` | ~240 wide | `CSV` – `Opens in Excel, Sheets and data tools`; `PDF` – `For sharing and printing`; `HTML` – `Opens in a browser, rows expand` | Escape / outside click |
| **Columns to export — CSV** modal | Export → CSV | ~490 wide | Counter `15 of 15 columns`, `Select all` / `Clear`, checkboxes: `Ref` (disabled, `always included`), `Title`, `Status`, `Subject type`, `Subject ref`, `Due date`, `Waiting on`, `Approval chain` (`Every step in order, with what each approver decided.`), `Valid from`, `Valid until`, `Validity days`, `Description`, `Created by`, `Created at`, `Updated at`. Buttons `Cancel`, `Export` | `×`, Cancel. After Clear: `1 of 15 columns`, Export still enabled |
| **Delete Approval** confirm | Row `✕` | ~410 × 165 | §4.4 | `Cancel` |
| **Notifications** dropdown | Bell | ~300 wide | §4.7 | Escape / outside |
| **Account** menu | Avatar | ~150 wide | §4.7 | Escape / outside |

Export file name pattern (code): `approvals_<YYYY-MM-DD>.<csv|pdf|html>`. Column choice and format are remembered (`export_format`, `export_fields` keys, Inferred to be local storage).

No side drawers, accordions or context menus exist on this page.

---

## 11. Approval Workflow

| Aspect | Finding | Basis |
|---|---|---|
| Entry | Requests are created on this page via **New Approval Request**. Every current request was raised by Demo Admin about a Policy. Creation from other modules (e.g. a Policy page) is **Not verified**. | Observed / Not verified |
| Subject types | Policy, Risk, Exception, Vendor, Control, Procedure, Finding. The subject must be a real record (picker). | Observed |
| Statuses | `draft`, `pending`, `approved`, `rejected`, `expired`, `cancelled` (search values). Pills cover pending/approved/rejected/expired. | Observed |
| Step decisions | `pending`, `approved`, `rejected` | Observed (help) |
| Step roles | `Approver`, `Reviewer`. Only approvers count toward `x/y approvers`. | Observed / Inferred |
| Assignees | A **role** (`Compliance Manager (role)`, decided by any holder, recorded as `Decided by Nimra Khan as Compliance Manager`) or a **person** | Observed |
| Routing | Order `Sequential` / `Parallel`; quorum `All` / `Any one`. Detail shows `Sequential · All must approve`, `Sequential · Any one approves`. `Their turn` marks the active sequential step. | Observed |
| Rejection rule | "All" → a rejection stops the request; "Any one" → continues until someone approves | Observed (helper text) |
| Segregation of duties | Requester cannot approve own request; the requester is removed from the assignee list. Note: APR-001 still has Demo Admin (requester) as a **Reviewer** step with `Sign in-app` available, so SoD appears to apply to approver steps only. | Observed / Inferred |
| Signing | In-app: typed full name = e-signature (`✍ <name>`), optional comment (required on reject). External: `Copy e-sign link` for steps that have an email/sign URL. | Observed / code |
| Due date | Optional; `— overdue` flags in red while pending | Observed |
| Validity | On approval, `valid_until` = approval + validity days → `until … (Nd)`. Later moves to **Expired** (Inferred from the pill and help `valid_until expiring 30`). | Observed / Inferred |
| History | The detail chain shows who decided, the role used, timestamp, signature and comment. No separate history/audit tab. (The global **Audit Trail** module exists in the sidebar.) | Observed |
| Supporting documents / evidence | **None** on this page. No attachment fields or links. | Observed |
| Links to other modules | Subject ref (`POL-004`) is **plain text, not a link** (0 anchors in the detail modal). Notifications reference approvals. | Observed |
| Cancel | `Cancel request` on pending requests (no confirm) | Observed (code) |
| Delete | `✕` with confirm, any status | Observed |
| Notifications | `Approval APR-00N fully approved` sent to the requester | Observed |
| Reminders / escalation / re-route / edit after creation | **None found** in the UI | Observed (absence) |

---

## 12. Responsive Behavior

**Not verified visually.** The window is maximized (2560 px CSS), `resize_window` had no effect, and rendering the page in a fixed-width iframe was **blocked by the app's framing policy** (screenshot 35). The following is **Inferred from the shipped Tailwind classes** on the live DOM:

| Area | Classes | Inferred behavior |
|---|---|---|
| Sidebar | `fixed lg:static … w-64 -translate-x-full lg:translate-x-0 transition-transform` | ≥1024 px (lg): static 256 px column. <1024 px: hidden off-canvas, slid in by the topbar `Open menu` hamburger, closed by `Close menu`. Applies to **tablet (768) and mobile (390)**. Laptop 1280/desktop 1440 keep the sidebar. |
| Topbar | `h-16 px-4 sm:px-6` | 16 px gutters below 640 px |
| Main padding | `p-4 sm:p-6` | 16 px below 640, 24 px above |
| Page header | `flex flex-col sm:flex-row sm:justify-between gap-3` | <640: title/subtitle stack above the Export + New Approval buttons |
| Filter pills | `flex flex-wrap gap-2` | Wrap onto multiple lines |
| Table | wrapper `overflow-x-auto`, headers `whitespace-nowrap`, table `w-full` | Table does **not** reflow into cards. On narrow screens it scrolls horizontally inside the card. The `✕` column would be off-screen to the right on mobile. |
| Modals | Fixed 560 px max width (MUI) | Likely full-width with margins on mobile (Inferred) |

At 1280 px and 1440 px (sidebar 256 px + 24 px padding → ~976–1136 px content), all six columns should fit without scrolling (Inferred).

---

## 13. Accessibility Observations

| # | Observation | Basis |
|---|---|---|
| A1 | Table rows open the detail modal on click only. `tabindex=-1`, no `role="button"`/link, no key handler → **detail view and signing are not keyboard reachable**. Tab order goes from the filter pills straight to the first row's `✕`. | Observed |
| A2 | Row `✕` buttons have **no accessible name** (no `aria-label`/`title`); the visible glyph is `✕`. Column header is blank. | Observed |
| A3 | Export menu items are `menuitem`s with **no accessible name** in the tree. | Observed |
| A4 | Filter pills lack `aria-pressed`/`role=tab`, so the selected state is conveyed only visually. | Observed |
| A5 | Two `h1`s (topbar and page). | Observed |
| A6 | Progress chips have a good `role="img"` aria-label describing the chain. ✓ | Observed |
| A7 | Modals use `role=dialog` + `aria-modal=true`, focus moves to the dialog title, Escape closes. ✓ | Observed |
| A8 | Form fields have labels and aria-labels; Order/Quorum are proper `radiogroup`s; step rows are `group "Step N"` with `Remove step N`. ✓ | Observed |
| A9 | Status and overdue states use color plus text (`Pending`, `— overdue`). ✓ Small 12 px muted text (slate-400 on white) in meta lines and the validity column may fall below 4.5:1 contrast. | Observed / Inferred |
| A10 | Focus ring on the filter pills was not visibly distinct in screenshots. The focused `✕` button shows a grey background. | Observed (partial) |
| A11 | Search has `combobox` role and a listbox of options. ✓ | Observed |

---

## 14. Functional Issues and Limitations

**Functional issues (Observed)**

| # | Issue | Severity |
|---|---|---|
| F1 | `Cancel request` changes production state immediately with no confirmation, unlike Delete. | High |
| F2 | Rows are not keyboard-operable (A1), which blocks approvers who use the keyboard. | High |
| F3 | APR-001 is `Approved` while its Reviewer step (Demo Admin) is still `Pending` and signable. The list shows ✓○ with `1/1 approvers`. Status semantics for reviewers after approval are unclear. | Medium |
| F4 | Filtered/no-match results show the "no data yet" empty state and a `+ New Approval` CTA instead of a "no matches / clear filters" message. | Medium |
| F5 | Status pills omit `Draft` and `Cancelled`, even though those statuses are searchable. Cancelled requests are only findable via search under `All` (Inferred). | Medium |
| F6 | The status pill selection is not reflected in the URL (search is), so a filtered view cannot be shared or restored fully. | Low |
| F7 | Subject reference (`POL-004`) is not a link to the policy. | Low |
| F8 | New Approval `Cancel`/`×` discard input without warning. | Low |
| F9 | `Download these 0` is offered when 0 rows match. | Low |
| F10 | Export column chooser allows `Export` with only the mandatory `Ref` column. | Low |
| F11 | Escape did not close the APR-001 detail modal after the inline sign form was cancelled (`×` worked). | Low |
| F12 | No sorting or pagination. Scalability beyond small lists is unverified. | Low (current data) |

**Audit limitations / Not verified:** responsive rendering (§12); PDF/HTML/CSV file output; actual approve/reject/cancel/delete/create server behavior and post-action feedback (toasts, list refresh); the native date picker; rendering of rejected/expired/cancelled/draft rows (no data); `Copy e-sign link` (no email steps in data); the `?open=` deep link; error and permission-denied states; behavior of a user who lacks `approvals:create`.

---

## 15. UI/UX Improvement Opportunities (Recommendations)

1. Add a confirm step to **Cancel request** (reuse the Delete confirm pattern) and show a success toast after any decision.
2. Make rows keyboard-operable (render the title as a button/link, or give rows `tabindex=0` + Enter/Space). Add an explicit **View** affordance.
3. Give `✕` an accessible name (`Delete APR-004`) and a tooltip. Consider moving delete into the detail modal or a kebab menu, and restricting it by status.
4. Add a filtered empty state: "No requests match this search/filter" + `Clear filters`.
5. Add `Draft`/`Cancelled` pills (or a "More" menu), show counts on the pills (e.g. `Pending 1`), and sync the pill to the URL.
6. Add lightweight summary metrics (Pending, Overdue, Expiring in 30 days, Awaiting my signature). These map directly to existing query fields.
7. Add a **"Needs my action"** view/pill, since `can_sign` already exists per step.
8. Link the subject ref to its module record. Add attachments/evidence links if they are needed for audits.
9. Add a tooltip to the progress chips showing the step name and decision (the aria-label already has the text).
10. Clarify the semantics of reviewer steps vs the approved state (F3), e.g. show "Approved (1 review outstanding)".
11. Add sorting (Ref, Due, Status, Validity) and pagination for scale.
12. On small screens, use a card layout for rows instead of horizontal table scroll.
13. Warn before discarding a dirty New Approval form.
14. Use `aria-pressed` on the pills, give the export menuitems accessible names, and keep a single `h1`.

---

## 16. Screenshot References

All files are in `docs/audits/screenshots/approvals/` (captured from the live production UI on 2026-11-24). The account-menu screenshot was intentionally not saved because it shows an email address.

| File | Shows |
|---|---|
| 01-initial-view.jpg | Full page, All tab, 4 rows |
| 02-row-hover-progress.png | Row hover tint, progress chips (no tooltip) |
| 03-how-to-search-tooltip.png | `How to search` tooltip |
| 04-how-to-search-dialog-top.jpg | Help dialog: intro, try-one chips, symbols, dates, combining |
| 05-how-to-search-dialog-bottom.jpg | Help dialog: fields table |
| 06-example-query-applied.jpg | Example chip applied → 1 match, results strip |
| 07-search-field-suggestions.jpg | Field suggestion list |
| 08-search-operator-suggestions.jpg | Operator suggestions |
| 09-search-status-values-and-error.png | Status values + `'status =' needs a value after it.` |
| 10-search-no-results.jpg | 0 matches, empty state |
| 11-search-plus-approved-tab.jpg | Search AND pill → 0 rows |
| 12-tab-approved.jpg | Approved tab (3) |
| 13-tab-pending.jpg | Pending tab (1) |
| 14-tab-rejected-loading-skeleton.jpg | Skeleton while loading |
| 15-tab-expired-empty.jpg | Expired tab empty state |
| 16-detail-APR-003-pending.jpg | Pending detail, Their turn, overdue, Cancel request |
| 17-detail-APR-001-sign-in-app.jpg | Role-decided step, `Sign in-app` |
| 18-inline-sign-form.png | Inline sign form (disabled buttons) |
| 19-detail-APR-004.jpg | Approved detail, no description |
| 20-detail-APR-002-any-one.png | `Sequential · Any one approves`, no due |
| 21-new-approval-form.jpg | New Approval default state |
| 22-new-approval-validation.jpg | Title/Subject errors |
| 23-subject-picker-policy.jpg | Subject picker (Policy) |
| 24-subject-picker-no-match.png | `No policy matches "zzz".` |
| 25-parallel-two-steps.jpg | Parallel order, two step rows |
| 26-add-at-least-one-approver.jpg | `Add at least one approver.` |
| 27-subject-picker-risk.png | Subject picker (Risk) after type change |
| 28-step-role-selected.jpg | Step assigned to Compliance Manager role |
| 29-export-menu.jpg | Export format menu |
| 30-export-columns-csv.jpg | CSV column chooser (15/15) |
| 31-export-columns-cleared.png | After Clear (1/15) |
| 32-delete-confirmation.jpg | Delete Approval confirm |
| 33-notifications-panel.jpg | Notifications dropdown |
| 34-keyboard-focus-delete-button.jpg | Keyboard focus lands on `✕`, rows skipped |
| 35-iframe-framing-blocked.jpg | Evidence: responsive iframe blocked |

---

## 17. Complete Component and Interaction Inventory

| Component | Type | States observed |
|---|---|---|
| App sidebar | Nav (fixed / off-canvas) | Active item, bold items, scroll |
| Topbar | Header | Title, notifications badge, avatar |
| PageHeader | Title + dynamic subtitle + actions | Count changes with filter |
| ExportMenu | Button → menu → column chooser modal | Menu open, chooser, cleared |
| PrimaryButton `+ New Approval` | Button | Default, hover |
| QuerySearch | Combobox with suggestions, counter, clear, help, error | Empty, focused, field list, operators, values, error, results, no results |
| SearchResultsStrip | Text + download button | 1 row / 0 rows |
| HowToSearchDialog | Modal with tables and chips | Scrolled top/bottom |
| StatusPills | Button group | All/Pending/Approved/Rejected/Expired selected |
| ApprovalsTable | Data table | Loaded, hover, skeleton, empty |
| ProgressChips | role=img micro-chart | approved / current turn / waiting |
| StatusBadge | Pill | Approved, Pending |
| ValidityCell | Text | until (Nd), `Nd once approved` |
| RowDeleteButton | Ghost button | Default, focus |
| ConfirmDialog | Modal | Delete Approval |
| ApprovalDetailModal | Modal | Pending, approved, no-description, any-one, role step |
| ApprovalChainList | List | Their turn, decided (signature/comment), pending |
| InlineSignForm | Inputs + 3 buttons | Empty (disabled) |
| NewApprovalModal | Form modal | Default, field errors, form error, parallel, multi-step, role selected |
| SubjectPicker | Popover search list | Policy list, Risk list, no match, selected chip |
| RoutingSegmented ×2 | radiogroup | Sequential/Parallel, All/Any one |
| StepRow | group (role select, assignee select, remove) | 1 and 2 rows |
| InfoBanner (SoD) | Inline note | Static |
| EmptyState | Icon + title + description + CTA | Shown for empty and filtered results |
| NotificationsPanel, AccountMenu | Dropdowns | Opened |

---

## 18. Final Audit Checklist

| Check | Status |
|---|---|
| Authenticated session confirmed | ✅ Demo Admin, CISO role |
| Entire page inspected (single viewport; no below-fold content) | ✅ |
| All tabs/pills explored | ✅ 5/5 |
| Search explored (fields, operators, values, errors, no results, clear, URL sync, help, examples) | ✅ |
| All records' detail modals opened | ✅ 4/4 |
| New Approval form opened and every field documented | ✅ (date picker popup not opened) |
| Client-side validation tested with no network write | ✅ (network log showed no POST) |
| Export menu and CSV column chooser inspected; no file downloaded | ✅ |
| Delete confirm inspected and cancelled | ✅ |
| Sign-in-app form inspected and cancelled | ✅ |
| Cancel request / Approve / Reject / Delete / Create executed | ❌ Intentionally not executed |
| Responsive layouts rendered | ❌ Not possible (window locked; framing blocked). Documented from CSS classes. |
| Keyboard accessibility tested | ✅ Partial (tab order, focus) |
| Screenshots correspond to production | ✅ 35 files |
| **No production records modified** | ✅ Final list identical to start: APR-001…004 with the same statuses |
| **No local application code changed** | ✅ Only this report and screenshots were added under `docs/audits/` |
| Report saved | ✅ `docs/audits/APPROVALS_PRODUCTION_AUDIT.md` |
