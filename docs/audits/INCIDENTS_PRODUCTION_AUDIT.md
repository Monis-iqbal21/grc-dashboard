# NVector Incidents: Production Audit

| | |
|---|---|
| **Target** | `https://app.nvector.io/incidents` (and the detail route `/incidents/:id`) |
| **Date** | 27 Nov 2026 |
| **Mode** | Read-only. Existing signed-in Claude in Chrome session (demo CISO). No credentials entered; no manual API calls. |
| **Write guard** | A page script that blocks every non-GET/HEAD/OPTIONS `fetch` and XHR before it leaves the browser, and stubs `form.submit`. It was self-tested (a test POST was blocked) before each risky interaction. One exception is recorded in §14. |
| **Record state** | Production holds **0 incidents**. Every record-level feature is classed **NOT AVAILABLE TO AUDIT — NO PRODUCTION INCIDENT RECORDS** (§15). |
| **Audit status** | **COMPLETE** for everything that can be audited without creating data. Limits are listed in §14 and §15. |

**Evidence labels:**
- **C** = confirmed by direct observation
- **I** = inferred
- **U** = unverified
- **NA** = not available because no incident records exist

**Status values:** Pass · Bug · Expected · Untested · NA

---

## 1. Executive summary

Incidents is a **register of security incidents**. Production currently has none.

**The page has:**
- An H1 with a count subtitle.
- **Export** and **+ New Incident** header actions.
- A live field/symbol/value search with a How-to-search dialog: 21 fields; the same grammar as Risks and Vulnerabilities.
- A **Group by** select with 18 options.
- An **empty state**: "No incidents found / Log your first incident to start tracking your security events. / + New Incident".

**Not on the page:**
- Summary cards
- A table, sorting or pagination controls
- Filters or chips
- Import
- Bulk actions

**The New Incident form:**
- A single MUI dialog.
- **11 fields in 1 section**; only Title is required.
- One severity-dependent rule note:
  - **CRITICAL** starts a **3-day** regulatory reporting clock.
  - **HIGH** starts a **7-day** clock.
  - Both "automatically open a post-incident audit investigation".

The export column picker reveals **33 stored incident attributes**, many of them lifecycle fields (Detected, Contained, Recovered, Minutes to contain/recover, Regulator reference, Downtime, Estimated cost, Lessons learned…). The form doesn't capture these.

**Confirmed bugs:**
1. The no-results state is identical to the first-use empty state.
2. Group by with no search says "the current search matched no rows".
3. Two `<h1>` elements on the page.
4. The Linked Risk and Affected Asset selects have no accessible name.
5. The dialog opens with focus on its container, not on Title.
6. No unsaved-changes guard: Esc or Cancel discards input silently.
7. On phones the form's action buttons scroll out of view.
8. At 1024px the ☰ and × buttons show but do nothing (site-wide shell).
9. The detail route for an unknown id shows only "Failed to load incident." with no way back.
10. 7 text contrast failures (§11).

---

## 2. Page structure

| Item | Value | Status |
|---|---|---|
| Document title | `Incidents · NVector`. Detail route: `Incident · NVector`. | C |
| Headings | `H1 Incidents` (topbar) + `H1 Incidents` (page) + `H3 No incidents found` (no H2) | C, Bug (duplicate H1, skipped level) |
| Subtitle | "0 incidents" | C |
| Breadcrumbs | None | C |
| Sidebar | RISK → **Incidents** active. Static at ≥1024; off-canvas below. | C |
| Header actions | **Export** (`aria-haspopup="menu"`), **+ New Incident** | C |
| Search | `combobox`, accessible name "Search", placeholder `Search — try status = "OPEN", or just a word`, plus a **How to search** button (?) | C |
| Group by | Native `<select>` labelled "Group by", default "No grouping" | C |
| Summary cards / metrics | **Absent** | C |
| Table / column headers | **Absent** in the empty state (no `<table>` rendered) | C |
| Filters / chips / clear-filters | **Absent.** Search is the only filter. | C |
| Sorting / pagination / page size | **No controls rendered.** The list request uses `limit=25&offset=0`. | C (controls) / U (behaviour) |
| Import, refresh, column controls, bulk bar, row actions | **Absent** | C |

---

## 3. Empty-state inventory

| Element | Exact content | Status |
|---|---|---|
| Icon | Bell icon in a pale rounded square (decorative) | C |
| Heading | **"No incidents found"** (`H3`) | C |
| Description | "Log your first incident to start tracking your security events." | C |
| Primary action | **+ New Incident**: opens the same dialog as the header button | C, Pass |
| Secondary actions / docs links / onboarding | None | C |
| With a search applied (`?q=status = "OPEN"`) | **Identical** heading, text and button. Adds "This query · **Download results**" above Group by. | C, **Bug** (a no-results state should differ from first use) |
| With Group by set (no search) | Replaced by "**0 groups · 0 rows**" next to the select and "**Nothing to group — the current search matched no rows.**". The empty state and its button disappear. | C, **Bug** (wording mentions a search that doesn't exist; no create action) |
| Live region | Not a live region; nothing is announced when results change | C |
| Responsive | Centred block at every size; the description wraps at ≤390 (§12) | C, Pass |

---

## 4. Control inventory

| Component | Default | Interaction → result | URL | Data | Keyboard | Responsive | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| Export | outline button | Menu: **CSV** "Opens in Excel, Sheets and data tools" · **PDF** "For sharing and printing" · **HTML** "Opens in a browser, rows expand". An item opens **"Columns to export — CSV"** (33 of 33 columns, §9.2). Its **Export** button was not pressed: on Vulnerabilities it is a POST. | none | read (menu) / W-class POST (export) | menu items focusable; Esc closes | wraps under the title at ≤430 | Menu: Pass. File: **Untested** | 04 |
| + New Incident (header) | filled green | Opens the New Incident dialog (§7) | none | dialog → W | focus moves into the dialog; restored on close | always visible | Pass | 05 |
| + New Incident (empty state) | filled green | Same dialog | none | dialog → W | — | — | Pass | 01 |
| Search | empty | Live suggestions (§5); a GET on each change. Keeps `q` in the URL and restores it on reload. | `q` | R/O | combobox ARIA (`aria-expanded`, listbox) | placeholder truncates at ≤390 | Pass | 02, 03 |
| Clear search (×) | appears with text | Clears `q` | yes | R/O | button "Clear search" | — | Pass | — |
| How to search (?) | icon button | Help dialog (§9.1) | none | R/O | focus inside, Esc closes, focus restored | — | Pass | — |
| "This query · Download results" | appears when `q` is set | `aria-haspopup="menu"`: the same CSV/PDF/HTML menu as Export, scoped to the query | none | as Export | — | — | Menu: Pass; file: Untested | 03 |
| Group by | "No grouping" | 18 options (§6). Sets `group_by` in the URL; shows "0 groups · 0 rows". | `group_by` | R/O | native select | — | Options: C; grouping result **U** (no data) | 09 |

---

## 5. Search

**Suggestion headings:**
- "PICK A FIELD, OR TYPE A WORD TO SEARCH EVERYWHERE"
- "HOW TO COMPARE"
- "WHICH VALUE"
- "ADD ANOTHER CONDITION WITH AND / OR"

**Fields (21, from the dropdown and the help dialog):**

| Key | Label | Type / values |
|---|---|---|
| `affected_system` | Affected system | text |
| `closed` | Closed | datetime |
| `created` | Created | datetime |
| `description` | Description | text |
| `domain` | Domain | text |
| `is_reportable` | Regulator-reportable | true, false |
| `linked_asset` | Affected asset | ref |
| `linked_control` | Failed control | ref |
| `linked_risk` | Linked risk | ref |
| `linked_vendor` | Linked vendor | text |
| `logged` | Logged | datetime |
| `owner` | Owner | text |
| `ref` | Reference | ref |
| `reported` | Reported | datetime |
| `reporting_breached` | Missed reporting deadline | true, false |
| `reporting_deadline` | Reporting deadline | date |
| `resolved` | Resolved | datetime |
| `severity` | Severity | CRITICAL, HIGH, MEDIUM, LOW |
| `status` | Status | OPEN, IN_PROGRESS, RESOLVED, CLOSED |
| `title` | Title | text |
| `updated` | Last updated | datetime |

**Operators:**
- **Text:** `:` contains · `=` equals exactly · `!=` is not · `in (` is any of these · `is empty` · `is set`.
- **Date:** `=` · `!=` · `>=` at least · `>` more than · `<=` at most · `<` less than · `between` (a..b) · `is empty` · `is set` · `overdue` · `today` · `yesterday` · `last 30d` · `last 3m` · `next 7d` · `next 30d` · `expiring 30` · `this_week` · `this_month` · `this_quarter` · `this_year`.
- **Connectors:** `and` · `or` · `not`.

**Behaviour (C):**
- `status = "OPEN"` returns 0 results and shows the same empty state.
- The URL is `?q=status+%3D+%22OPEN%22`.
- Matching correctness, combined searches and keyboard picking in suggestions are **U**: there are no records to match against.

---

## 6. Sorting and grouping

- **Sorting:** no sort controls rendered; no table. **U / NA.**
- **Group by options (18, in order):**
  1. No grouping
  2. Affected asset (`linked_asset`)
  3. Affected system
  4. Closed
  5. Created
  6. Domain
  7. Failed control (`linked_control`)
  8. Last updated
  9. Linked risk
  10. Logged
  11. Missed reporting deadline (`reporting_breached`)
  12. Owner
  13. Reference
  14. Regulator-reportable (`is_reportable`)
  15. Reported
  16. Reporting deadline
  17. Resolved
  18. Severity
  19. Status

  (18 options plus "No grouping".)
- **Grouping results:** **U**. No rows, so only the empty message was observed (§3).

---

## 7. New Incident form specification

**Container:**
- MUI dialog (`role="dialog"`, `aria-modal`, labelled by its title "New Incident").
- 560px wide on desktop; full-width sheet with 16px margins on phones.
- Close (×) top-right.
- Buttons: **Cancel** / **Log Incident** (`type=submit`).
- Native constraint validation (`noValidate=false`).
- The background gets `#root[aria-hidden=true]`.

**Section count:** **1** (no headings or grouping).

**Field count:** **11.**

| # | Label (exact) | Type | Placeholder | Default | Required | Options / limits | Notes |
|---|---|---|---|---|---|---|---|
| 1 | Title * | text | "Incident title" | empty | **Yes** (native `required`) | maxlength 255 | Error: "Please fill out this field." |
| 2 | Severity | select | — | **MEDIUM** | No | CRITICAL · HIGH · MEDIUM · LOW | Drives the rule note (below) |
| 3 | Status | select | — | **OPEN** | No | OPEN · IN PROGRESS (`IN_PROGRESS`) · RESOLVED · CLOSED | No conditional fields for any status |
| 4 | Domain | text | "e.g. Network" | empty | No | maxlength 100 | |
| 5 | Affected System | text | "e.g. Core Banking" | empty | No | maxlength 255 | |
| 6 | Owner | text | "Incident owner" | empty | No | maxlength 255 | Free text (not a user picker) |
| 7 | Linked Risk | select | — | "— None —" | No | — None — · R-004 · Dummy - Data centre power failure (score 4) · R-003 · Dummy - Regulatory reporting deadline missed (score 6) · R-002 · Dummy - Key supplier insolvency (score 8) · R-001 · Dummy - Ransomware disrupts core banking (score 15) | The visible label isn't associated (accessible name "— None —") |
| 8 | Affected Asset *(gives the incident its blast radius)* | select | — | "— None —" | No | — None — + 24 assets formatted "AST-2026-00NN · Name (criticality)", newest first, see below | Same label issue |
| 9 | Vendors involved | MUI multi-select (checkbox list) | — | "None" | No | Dummy Vendor - Managed SOC Partners · Dummy Vendor - Office Supplies Inc · Dummy Vendor - Payroll Services Co · Dummy Vendor - Cloud Hosting Ltd | `aria-multiselectable` |
| 10 | Description | textarea (autosize) | "Describe the incident..." | empty | No | — | |
| 11 | Tags | combobox (free entry) | "Add a tag…" | empty | No | No organisation tags offered | Hint: "Pick from your organisation's tags, or type a new one." Input is 20px tall. |

**Affected Asset options (24, as shown):**

| Ref | Name | Criticality |
|---|---|---|
| AST-2026-0024 | Loan Origination System | medium |
| AST-2026-0023 | Treasury Management System | high |
| AST-2026-0022 | DR Site — Islamabad | critical |
| AST-2026-0021 | Karachi Data Centre | critical |
| AST-2026-0020 | Backup Vault | high |
| AST-2026-0019 | Statement Archive (S3) | high |
| AST-2026-0018 | Executive Laptop Fleet | medium |
| AST-2026-0017 | Teller Workstations | medium |
| AST-2026-0016 | Hardware Security Module | critical |
| AST-2026-0015 | Web Application Firewall | high |
| AST-2026-0014 | Edge Router — HQ | medium |
| AST-2026-0013 | Core Switch | high |
| AST-2026-0012 | SIEM Platform | high |
| AST-2026-0011 | Active Directory Server | high |
| AST-2026-0010 | AML Monitoring System | high |
| AST-2026-0009 | SWIFT Interface Server | critical |
| AST-2026-0008 | Card Management System | high |
| AST-2026-0007 | ATM Switch | critical |
| AST-2026-0006 | Mobile Banking App Backend | critical |
| AST-2026-0005 | Internet Banking Portal | critical |
| AST-2026-0004 | Core Banking Database | critical |
| AST-2026-0003 | Branch Firewall | medium |
| AST-2026-0002 | Customer CRM | high |
| AST-2026-0001 | Core Banking Server | critical |

**Conditional content (C):** a warning note appears between Description and Tags.

| Severity | Note |
|---|---|
| CRITICAL | "CRITICAL incidents automatically open a post-incident audit investigation and start a regulatory reporting deadline clock (3 days) — missing it becomes a compliance breach." |
| HIGH | Same text with **"HIGH"** and **"(7 days)"** |
| MEDIUM / LOW | No note |

Changing Status, Linked Risk or Affected Asset adds no fields.

**Not present in the form:** dates and times (detected, occurred, logged), reporter, CIA impact, containment, root cause, remediation, attachments or file upload, regulator fields, cost, downtime, lessons learned, linked control. Several exist in export (§9.2) but have no entry point here: **U** where they are set.

**Unsaved-changes warning:** none. Esc, ×, Cancel and a backdrop click close immediately and discard input (C; tested with Severity changed to CRITICAL).

---

## 8. Form validation

Tested with the write guard active (self-test blocked).

| Test | Result | Status |
|---|---|---|
| Log Incident with an empty Title | The browser blocks the submit. Title gets `aria-invalid=true`, a red outline and the helper "Please fill out this field." | C, Pass |
| Focus after a failed submit | **Stays on Log Incident**; not moved to Title | C, Bug (minor) |
| Requests sent | None (no POST attempted) | C |
| Error summary | None (only one required field) | C |
| Max lengths | Title 255, Domain 100, Affected System 255, Owner 255 (attributes) | C |
| Whitespace-only Title, server-side errors, success message, loading state | **Untested**: a whitespace title passes native `required`, so trying it could be a real submit | U |

---

## 9. Dialogs and menus

### 9.1 How to search

**Accessibility:** focus moves into the dialog, Esc closes it, and focus returns to "?" (C).

**Content:**
- **Intro** (shared text): "A search is a field, a symbol and a value — `criticality = "critical"`…"
- **INCIDENTS — TRY ONE:**
  - `severity in ("CRITICAL", "HIGH") and status != "CLOSED"`
  - `is_reportable = true and reported is empty`
  - `reporting_deadline next 3d`
- **SYMBOLS, DATES, COMBINING:** same tables as the other registers.
- **FIELDS IN INCIDENTS:** the 21 rows in §5.

### 9.2 Export menu → Columns to export

**Menu:** CSV / PDF / HTML (with the descriptions in §4).

**Picker:** "Columns to export — CSV", "33 of 33 columns", **Select all** (disabled when all are checked) / **Clear**.

**Columns (33):**
1. Incident ID (always included)
2. Title
3. Description
4. Severity
5. Domain
6. Affected system
7. Owner
8. Status
9. Logged at
10. Resolved at
11. Closed at
12. Detected
13. Contained
14. Recovered
15. Minutes to contain
16. Minutes to recover
17. Is reportable
18. Reporting deadline
19. Reported at
20. Reporting breached
21. Regulator reference
22. Records affected
23. Downtime (minutes)
24. Estimated cost
25. Lessons learned
26. Linked risk
27. Linked control
28. Linked asset
29. Linked vendors
30. Likelihood before incident
31. Created by
32. Created at
33. Updated at

**Buttons:** Cancel (tested) / **Export** (not pressed: write-class POST on the sibling module).

### 9.3 Download results

Visible only when `q` is set. It shows the same three-item menu (C).

---

## 10. Navigation map

| From | Control | To | Status |
|---|---|---|---|
| Sidebar | Incidents | `/incidents` | C |
| Register | + New Incident (both) | dialog | C |
| Register | Search / Group by | `?q=…`, `?group_by=…` | C |
| Direct URL | `/incidents/1` | Page shows a red banner "**Failed to load incident.**"; topbar "NVector"; no back link or not-found copy | C, Bug |
| Register rows → detail | — | NA (no rows) | NA |

---

## 11. Accessibility

**Method:** DOM, ARIA and keyboard inspection plus scripted WCAG 2.x contrast. Light theme only (production has no dark theme). No screen reader.

| # | Location | Finding | Severity | Status |
|---|---|---|---|---|
| A1 | Page | Two H1s; empty-state heading is H3 (no H2) | Moderate | C |
| A2 | Form | Linked Risk and Affected Asset selects have no programmatic label (named "— None —") | Serious | C |
| A3 | Form | Focus goes to the dialog container on open, not to Title; stays on the submit button after an error | Minor | C |
| A4 | Form | No unsaved-changes guard | Minor (UX) | C |
| A5 | Empty/no-results | Result changes aren't announced (no live region) | Minor | C |
| A6 | Form (phones) | Tag input hit area 20px tall | Minor | C |
| A7 | 1024px | ☰ and × visible but inert (site-wide shell) | Moderate | C |
| A8 | Dialogs | Help and New Incident: focus trap, Esc, restore | — | C, Pass |

**Contrast failures** (AA 4.5:1):

| Element | Foreground / background | Ratio |
|---|---|---|
| Export (outline button) | `#10a37f` / `#f8fafc` | 3.06 |
| + New Incident (header and empty state) | `#ffffff` / `#10a37f` | 3.20 |
| Empty-state description | `#94a3b8` / `#f8fafc` | 2.45 |
| Search placeholder | `#94a3b8` on a transparent input over `#f8fafc` | ≈2.45 |
| Form "(gives the incident its blast radius)" | `#94a3b8` / `#ffffff` | 2.56 |
| Form Tags hint | `#94a3b8` / `#ffffff` | 2.56 |
| Form Cancel | `#64748b` / `#f5f5f5` | 4.36 |
| Form Log Incident | `#ffffff` / `#10a37f` | 3.20 |

The CRITICAL/HIGH note (amber text on amber tint) passed. The severity note isn't only colour: it's full text.

---

## 12. Responsive (nine viewports)

**Method:**
- **≥768px:** the Chrome window was resized at 100% zoom; the CSS viewport was confirmed from `innerWidth × innerHeight`.
- **Phones:** Chrome's minimum window gives a 500px viewport, and Chrome DevTools device emulation isn't scriptable from the extension. So **page zoom** was used: 150% for 360/390/430, 175% for 320. That gives exact CSS widths, but heights were limited by the monitor (766 / 656) and there's no touch or user-agent emulation.

| Viewport | Measured | Register / empty state | New Incident dialog | Status | Evidence |
|---|---|---|---|---|---|
| 1920×1080 | 1920×1080 | Fits; sidebar static | 560×844, no scroll | Pass | r1920-* |
| 1440×900 | 1440×900 | Fits | 560×844, no scroll | Pass | r1440-* |
| 1280×800 | 1280×800 | Fits | 560×768, body scrolls (781/705) | Pass | r1280-* |
| 1024×768 | 1024×768 | Fits; **☰/× visible but inert** | 560×736, scrolls | Bug (shell) | r1024-* |
| 768×1024 | 768×1024 | Sidebar off-canvas; fits | 560×844; validation shown | Pass | r768-* |
| 430×932 | 430×766 | Header buttons wrap under the title; fits | 398×734, scrolls; **actions below the fold** | Bug (minor) | r430-* |
| 390×844 | 390×766 | Placeholder truncated; fits | 358×734; **Cancel/Log Incident reachable only by scrolling** | Bug (minor) | r390-* |
| 360×800 | 360×766 | Fits | 328×734, scrolls | Bug (minor, as 390) | r360-* |
| 320×740 | 320×656 | Fits | 288×625; validation shown | Bug (minor, as 390) | r320-* |

No document-level horizontal overflow at any size.

---

## 13. Confirmed bugs

| # | Bug | Evidence |
|---|---|---|
| B1 | No-results state reuses the first-use empty state ("Log your first incident…") | 03 |
| B2 | Group by without a search says "the current search matched no rows" and drops the create action | 09 |
| B3 | Duplicate H1; skipped heading level | §2 |
| B4 | Linked Risk and Affected Asset selects have no accessible label | §7 |
| B5 | Dialog focus doesn't start on Title; doesn't move to the invalid field | §8 |
| B6 | No unsaved-changes warning | §7 |
| B7 | Form actions scroll out of view on phones | r390 |
| B8 | 1024px inert ☰/× (shell, also on other pages) | r1024 |
| B9 | `/incidents/:id` for a missing id: bare "Failed to load incident." with no navigation | 10 |
| B10 | 8 contrast failures | §11 |

---

## 14. Unverified behaviour and safety notes

| Item | Reason |
|---|---|
| Successful creation, server validation, loading, success/error toasts | Would create a production incident |
| Export / Download results file | Export is a POST on the sibling module; not demonstrably read-only |
| Search matching, grouping output, sorting, pagination | No records to operate on |
| Whitespace-only Title | Could be a valid submit |

**Safety note:** at the 320px size the page had just been reloaded, and **Log Incident was pressed with an empty Title before the guard was reinstalled**. Native `required` validation stopped the submit in the browser (same as every other size). A reload immediately afterwards showed "**0 incidents**" and the list request returned no records. No incident was created.

---

## 15. Not available to audit: no production incident records

The following are classed **NOT AVAILABLE TO AUDIT — NO PRODUCTION INCIDENT RECORDS**. They are not bugs.

- Register table layout, columns, row click, row actions, bulk actions
- Detail page layout, sections and actions (only the error banner was seen)
- Activity history, comments, evidence/attachments
- Status transitions (OPEN → IN_PROGRESS → RESOLVED → CLOSED), assignment changes, escalation
- Containment, eradication, recovery, closure, reopening (timestamps exist in export, but the UI is unseen)
- Regulator reporting workflow: Reported at, Regulator reference, reporting breach handling
- Post-incident audit investigation (named in the CRITICAL/HIGH note; not observable)
- Delete
- Populated grouping, sorting and search results

---

## 16. Production safety verification

**Final reload of `/incidents`:**
- "0 incidents" and the empty state are unchanged.
- The list GET `…/api/incidents/?limit=25&offset=0` returned 200.

**Other confirmations:**
- No incident created, no record changed, no file uploaded or downloaded, no destructive action, no settings changed.
- **Guard-blocked requests:** only the guard self-tests plus client `POST /api/log` telemetry (answered locally). No POST to `/api/incidents` was ever attempted.

**Note for the user:** the Chrome tab was left at 175% zoom for the phone tests. Press **Ctrl+0** to reset it.

---

## 17. Screenshot index (`docs/audits/screenshots/incidents/`, 28 files)

| Group | Files |
|---|---|
| States and dialogs | 01-incidents-empty-initial-wide · 02-search-field-suggestions · 03-search-no-results-same-empty-state · 04-export-columns-dialog · 05-new-incident-initial · 06-new-incident-vendors-dropdown · 07-new-incident-critical-reporting-note · 08-new-incident-validation · 09-group-by-status-empty · 10-detail-route-failed-to-load |
| Responsive | r1920-incidents-empty · r1920-new-incident · r1440-incidents-empty · r1440-new-incident · r1280-incidents-empty · r1280-new-incident · r1024-incidents-empty-menu-inert · r1024-new-incident · r768-incidents-empty · r768-new-incident-validation · r430-incidents-empty · r430-new-incident · r390-incidents-empty · r390-new-incident-footer-scrolled · r360-incidents-empty · r360-new-incident · r320-incidents-empty · r320-new-incident-validation |

---

## 18. Coverage checklist

- [x] Every visible section documented (header, search, group by, empty state, dialogs)
- [x] Every visible control inventoried; absent controls stated as absent
- [x] Every safe interaction tested
- [x] Empty state fully documented, including its search and group variants
- [x] New Incident form: all 11 fields, options, defaults, limits and the conditional note
- [x] Client-side validation tested (empty Title) with no request sent
- [x] Dialogs and menus inspected (Help, Export, column picker, Download results)
- [x] Search tested as far as an empty register allows; limits stated
- [x] Accessibility checked on the page and the form
- [x] All nine viewports tested (phone method stated)
- [x] Screenshots saved
- [x] Production safety verified
- [x] Unavailable record-level functionality listed (§15)

**Phase 1 status: COMPLETE.**

---

## Production Fidelity Checklist for the Local Redesign

**Page**
- [ ] Route `/incidents` (and a detail route `/incidents/:id`).
- [ ] H1 "Incidents" and the subtitle "N incidents".
- [ ] Header actions: Export (CSV / PDF / HTML with exact descriptions, then the 33-column picker) and + New Incident.

**Register**
- [ ] Search with the placeholder `Search — try status = "OPEN", or just a word`.
- [ ] The 21 fields, operators and suggestion headings in §5.
- [ ] A How-to-search dialog with the three Incidents examples.
- [ ] Group by with the 18 options in §6.
- [ ] "This query · Download results" when a search is active.

**Empty state**
- [ ] Bell icon, "No incidents found", "Log your first incident to start tracking your security events.", + New Incident.

**New Incident form**
- [ ] The 11 fields exactly as in §7 (labels, placeholders, defaults, options, max lengths, required Title).
- [ ] Severity-driven notes with CRITICAL = 3 days and HIGH = 7 days, with exact wording.
- [ ] Cancel / Log Incident.

**Domain rules to keep**
- [ ] Severities CRITICAL/HIGH/MEDIUM/LOW.
- [ ] Statuses OPEN/IN_PROGRESS/RESOLVED/CLOSED.
- [ ] Reporting deadline clock of 3 days (CRITICAL) and 7 days (HIGH).
- [ ] "Missed reporting deadline" and "Regulator-reportable" concepts (search fields).
- [ ] Linked risk, asset and vendors.

**Fix in the redesign**
- [ ] B1–B10: a distinct no-results state, accurate group wording, one H1, labelled selects, focus on Title and the first error, an unsaved-changes guard, sticky form actions, a working not-found page, AA contrast.
