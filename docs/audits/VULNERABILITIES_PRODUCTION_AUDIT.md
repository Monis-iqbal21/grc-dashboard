# NVector Vulnerabilities: Production Audit (revision 2)

| | |
|---|---|
| **Target** | `https://app.nvector.io/vulnerabilities` and `/vulnerabilities/:id` |
| **Dates** | Rev 1 on 26 Nov 2026 (partial). Rev 2 on 26 Nov 2026 (re-verification, full responsive pass, completion gate). |
| **Mode** | Read-only. Existing signed-in Claude in Chrome session (demo CISO account). No credentials entered. No manual API calls. |
| **Write guard** | A page-level script replaced `fetch` and XHR, and blocked every non-GET/HEAD request before it left the browser. Before each risky click it was self-tested with a POST to a dummy path (`/__audit_guard_selftest`), and the test POST was blocked every time. |
| **Audit status** | **COMPLETE.** Every visible section, control and safe interaction is covered. All 9 viewports were tested. Actions excluded by the safety rules are listed in §13. |

**Evidence labels:**
- **C** = confirmed by direct observation
- **I** = inferred
- **U** = not tested
- **B** = blocked by the environment
- **FI** = requires further investigation

**Statuses:**
- **Pass**
- **Bug**: a confirmed production defect
- **Expected**: works as designed
- **Untested**: excluded by the safety rules

### Revision 2 corrections to revision 1

| Rev 1 claim | Rev 2 finding |
|---|---|
| "Live search leaves the table stuck on skeleton rows" (confirmed bug) | **Not reproduced.** It happened only while the rev 1 guard *rejected* the client's `POST /api/log` error log; the client then never cleared its loading state. With the guard answering `/api/log` locally (204), typing `severity = "high"` settled normally to 1 match. Reclassified as **FI / likely audit artefact**. Evidence: `05-…` (rev 1) vs `11-register-search-severity-high`. |
| "+Risk and +Task write immediately (inferred)" | **Wrong.** Both open dialogs (§9.6, §9.7). Only **+Exc / Raise exception** writes on the first click. |
| "Edit form says the asset is not in the inventory" (lasting inconsistency) | **Partly wrong.** The hint shows "Not in the asset inventory — …" only for the first moment after opening, then changes to "Matched AST-2026-0023 in the inventory." once the asset list loads. Reclassified as a **minor bug: a misleading transient message**. Evidence: `24-…`. |
| Bulk bar = Change status / Tag / Clear | It also has **Assign** and **Export**; rev 1's text diff hid them. |
| "Import column table has 27 columns" (from the brief) | **26 data columns** (27 rows including the header). |
| Register contrast: 26 failures | **24**: the disabled Previous/Next buttons are excluded. Detail: **53**. Programme: **24**. |
| Export downloads are unverified | Export opens a column picker and then sends **`POST /api/vulnerabilities/export/`**. The guard blocked it. A POST isn't demonstrably read-only, so the download stayed untested. |
| New-form validation unverified | **Tested safely:** native constraint validation blocked the submit; no request was made (§9.1). |
| Responsive unverified | **All 9 viewports tested** (§11). |

---

## 1. Executive summary

Vulnerabilities is NVector's **security findings register**. Each finding is tied to an Asset Inventory item. The page has two tabs:
- **Register**: two live search bars, 6 summary cards, Group by (21 options), a sortable 12-column table, a bulk bar and row quick actions.
- **Programme**: remediation metrics and the SLA window editor.

Production holds **3 dummy findings**: VUL-001, VUL-002 and VUL-003. All of them stayed unchanged throughout the audit (§14).

**Bugs confirmed in rev 2:**
1. The Critical and High cards don't filter by severity.
2. The cards have no selected state and don't toggle off.
3. Clear filters keeps the search text.
4. Sorting is wrong for CVSS, Priority, Severity, Status and Asset.
5. +Exc writes with no confirmation.
6. At exactly 1024px the menu buttons show but do nothing.
7. The mobile drawer ignores Esc and doesn't move focus into it.
8. The table needs horizontal scrolling at every width ≤1440, so Status and the row actions are off-screen.
9. Detail page actions overflow at ≤360 (Delete is hidden at 320).
10. Help dialog tables are clipped on phones.
11. Two `<h1>` elements on every page.
12. Rows can't be reached by keyboard.
13. **106 contrast failures**: 101 across the register, detail and Programme, plus the 5 bulk-bar buttons at 3.34:1.
14. The Edit form's required fields differ from New.

---

## 2. Page purpose, navigation and structure

| Item | Value | Status |
|---|---|---|
| Title | `Vulnerabilities · NVector`. Detail: `VUL-00N · <title> · NVector`. | C |
| Headings (register) | `H1 Vulnerabilities` (topbar) + `H1 Vulnerabilities` (page); Programme H3s with no H2 | C (bug) |
| Headings (detail) | `H1 NVector` (topbar) + `H1 <finding title>`, then H2 sections | C (bug) |
| Subtitle | "3 active · 1 SLA breached · 0 known exploited" | C |
| Breadcrumbs | None | C |
| Sidebar | RISK → **Vulnerabilities** active. Static at ≥1024 (`lg:static`), off-canvas below 1024. | C |
| Tabs | Register (default) / Programme (`?view=programme`) | C |
| Header actions | Export (menu) · Import (dialog) · + New (dialog) | C |
| Landmarks | `aside`, `nav`, `header`, `main` (one `main`) | C |

---

## 3. Component and interaction inventory: Register

Data effect key:
- **R/O** = read-only
- **NAV** = navigation
- **W** = write
- **D** = destructive

| Component | Default state | Interaction → result | URL | Data | Keyboard | Responsive | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| Export (header) | `aria-haspopup=menu` | Menu: **CSV** "Opens in Excel, Sheets and data tools" · **PDF** "For sharing and printing" · **HTML** "Opens in a browser, rows expand". An item opens **"Columns to export — CSV"** (36 columns, all checked, "Ref always included", Select all [disabled when all are checked] / Clear, Cancel / **Export**). The picker loads via `GET /api/vulnerabilities/export/fields/`. **Export** sends `POST /api/vulnerabilities/export/` (blocked); the button then stayed "Exporting…". | none | **W-class POST** | Focus goes to the first item; Esc closes | Wraps under the title at ≤430 | Menu/picker: Pass. Download: **Untested** | 19, 28 |
| Import (header) | — | Import findings dialog (§9.2) | none | dialog → W | Esc closes; focus returns to Import | Full-width at ≤430 | Pass | 20, 21, r390-import-* |
| + New | — | New vulnerability dialog (§9.1) | none | dialog → W | Esc/Cancel; focus returns to + New | Fits at 320–1920 | Pass | 22, 23, r768/r390/r320-new |
| Tabs | Register selected | Switch view | `view=programme` | R/O | `role=tab`, `aria-selected` | — | Pass | 17 |
| Findings search | Label "Vulnerabilities", placeholder `Filter the findings — e.g. severity = "high"` | Live suggestions; a GET per keystroke (§4) | `q` | R/O | Combobox ARIA; ↑/↓, Esc | Placeholder truncates at ≤390 | Pass | 03, 11 |
| Asset search | Label "Assets", placeholder `Narrow by asset — e.g. criticality = "critical"` | Live | `asset_q` | R/O | same | same | Pass | — |
| How to search ×2 | `aria-label="How to search"` | Help dialog (§9.4) | none | R/O | Focus trap, Esc, focus restore | Tables clipped at ≤390 | Pass / Bug (mobile) | 16, r360-help |
| Summary cards ×6 | 1 Critical · 1 High · 0 Known exploited · 1 SLA breached · 0 Due today · 0 Reopened | See §4.3 | yes | R/O | Buttons; no `aria-pressed` | 6 → 3×2 (768) → 2×3 (≤430) | **Bug** (Critical/High) | 10 |
| Group by | `<select>` "No grouping" | 21 options (§5.2) | `group_by` | R/O | native | — | Pass | 13, 14 |
| Save this view | Appears when filtered | **Not clicked** (saved views are server records) | — | W | — | — | Untested | 04 |
| Clear filters | Appears when filtered | Removes card params; **keeps `q`** | partial | R/O | — | — | **Bug** | 12 |
| Clear search (×) | Inside the search when there's text | Clears `q` | yes | R/O | button | — | Pass | — |
| Select all | `aria-label="Select all findings on this page"` | Selects every row; shows the bulk bar | none | local | checkbox; with 1 row selected `indeterminate=false` but a mixed icon is drawn | — | Pass (minor a11y) | 25 |
| Row checkbox | `aria-label="Select VUL-00N"` | Selects the row | none | local | checkbox | — | Pass | — |
| Column headers | REF, VULNERABILITY, SEV, EXPLOIT (not sortable), ASSET, IP, CVSS, PRIORITY ▴ (default), SLA, STATUS | Toggle asc ↔ desc (§5.1) | `sort` | R/O | Buttons; `aria-sort` on `th` | Hit area 16px tall | **Bug** (some sorts) | — |
| Row | Hover `bg-slate-50`; critical rows have a red left border | Click → `/vulnerabilities/:id` | NAV | R/O | **`tabindex=-1`; not focusable; title isn't a link** | — | **Bug (a11y)** | — |
| Asset link | e.g. "Treasury Management System" | → `/assets/23` | NAV | R/O | link | — | Pass | — |
| IP cell | "10.0.0.2:3389"; `title="Reported by the scanner for this finding"` | tooltip only | — | R/O | title-only tooltip | — | Pass (minor a11y) | — |
| **+Task** (rows without a task: VUL-003) | `title="Raise remediation task"` | **Opens a dialog** (§9.7) | none | dialog → W | — | Off-screen ≤1440 | Pass | 30 |
| **+Exc** | `title="Raise exception"`, `type=submit` | **`POST /api/vulnerabilities/:id/raise-exception/` on the first click, with no dialog or confirmation.** Reproduced on VUL-002 (rev 1) and VUL-001 (rev 2); both blocked. | none | **W** | — | — | **Bug (UX/safety)** | — |
| **+Risk** | `title="Add to the risk register"` | **Opens a dialog** (§9.6) | none | dialog → W | — | — | Pass | 29 |
| Edit | "Edit" | Edit VUL-00N dialog (§9.3) | none | dialog → W | Name lacks the record | Off-screen ≤1440 | Pass | 24 |
| ✕ | Accessible name "✕" | Delete. **Not clicked.** | — | **D** | Name is "✕" | — | Untested / a11y bug | — |
| Bulk bar | "N selected" · **Assign** · **Change status** · **Tag** · **Export** (menu) · **Clear** | §9.8 | none | dialogs → W | Buttons 3.34:1 contrast | Wraps to 2 rows at 390 | Pass / contrast bug | 25–27, r390-bulk |
| Pagination | "1–3 of 3", Previous / Next (disabled) | 25 per page (`limit=25`); no page-size control | — | R/O | — | — | Pass | — |
| Empty state | "No vulnerabilities" / "Import scanner findings (Tenable/Qualys/Rapid7 or CSV) or add one manually." / **Import findings** | Opens Import | — | — | — | — | Bug (wording when filtered) | 04, 10 |
| Loading | 8 grey skeleton bars | — | — | — | — | — | Pass | 01 |

---

## 4. Search and filter behaviour

### 4.1 Findings search (`q`)

**Fields (30).** The value list is shown where a field has one; the type is shown in brackets otherwise.

| Field | Label | Values / type |
|---|---|---|
| `asset` | Asset | |
| `asset_criticality` | Asset criticality | critical, high, medium, low |
| `assigned_to` | Assigned to | |
| `business_unit` | Business unit | |
| `created` | Created | (datetime) |
| `cve` | CVE | |
| `cvss_score` | CVSS | (number) |
| `cvss_vector` | CVSS vector | |
| `description` | Description | |
| `due_date` | Remediation due | (date) |
| `epss` | EPSS | (number) |
| `exposure` | Exposure | internet-facing, internal, isolated, unknown |
| `finding_id` | Finding id | |
| `first_seen` | First seen | |
| `ip` | IP address | |
| `kev` | Known exploited | true, false |
| `last_seen` | Last seen | |
| `port` | Port | |
| `priority_score` | Priority score | (number) |
| `ref` | Reference | |
| `remediated_at` | Remediated | |
| `remediation_notes` | Remediation notes | |
| `scanner_id` | Scanner id | |
| `service` | Service | |
| `severity` | Severity | critical, high, medium, low, info, unspecified |
| `source` | Scanner | manual, csv, tenable, qualys, rapid7 |
| `status` | Status | open, in_progress, pending_retest, remediated, risk_accepted, false_positive, reopened |
| `tags` | Tags | (list) |
| `title` | Title | |
| `updated` | Last updated | |

**Operators by field type:**
- **Text:** `:` contains · `=` · `!=` · `in (` · `is empty` · `is set`.
- **Number:** `=` · `!=` · `in (` · `>=` · `>` · `<=` · `<` · `between a..b` · `is empty` · `is set`.
- **Date:** the number operators plus `overdue`, `today`, `yesterday`, `last 30d`, `last 3m`, `next 7d`, `next 30d`, `expiring 30`, `this_week`, `this_month`, `this_quarter`, `this_year`.
- **Connectors:** `and` · `or` · `not`.

**Suggestion headings:**
- "PICK A FIELD, OR TYPE A WORD TO SEARCH EVERYWHERE"
- "HOW TO COMPARE"
- "WHICH VALUE"
- "ADD ANOTHER CONDITION WITH AND / OR"

**Matching and behaviour:**

| Scenario | Result | Status |
|---|---|---|
| Typing | A server GET on every keystroke; partial queries return **400** (console `✗ 400`) | C, Bug (noisy) |
| Final query | Settles normally (rev 2) | Pass |
| `severity = "high"` | 1 match (VUL-001) | C |
| `severity in ("high","critical")` | 2 matches | C |
| `kev = true and cvss_score >= 7` | 0 | C |
| `sev` (bare word) | 0 matches | C |
| Empty query | All findings | C |
| Clear (×) | Restores all | C |
| URL / reload | `q` is kept and restored after a reload | C |
| Combined with cards | AND (`q=severity="high"` + `breached` → 0) | C |
| Combined with sort / group | Both apply (`group_by=status&q=…` → "1 group · 2 rows") | C |
| Help example click | Replaces the query and closes the dialog | C |

### 4.2 Asset search (`asset_q`)

**Fields (16):**

| Field | Label | Values / type |
|---|---|---|
| `asset_type` | Type | server, endpoint, network, storage, facility, appliance, mobile, peripheral, application, operating_system, database, middleware, saas, library, data_asset, business_process, service, document, cloud, other |
| `business_unit` | Business unit | |
| `created` | Created | |
| `criticality` | Criticality | unclassified, low, medium, high, critical |
| `department` | Department | |
| `description` | Description | |
| `ip` | IP address | |
| `lifecycle_state` | Lifecycle | active, commissioning, maintenance, deprecated, retired, disposed |
| `location` | Location | |
| `name` | Name | |
| `owner` | Owner | |
| `ref` | Reference | |
| `retired` | Retired | (date) |
| `scope_framework` | In scope for | no values offered |
| `source` | Source | manual, discovered |
| `updated` | Last updated | |

It combines with `q` (C).

### 4.3 Summary cards

Each card was tested individually and in combination (C):

| Card | URL | Rows | Count matches result | Status |
|---|---|---|---|---|
| 1 Critical | `?open=` | **all 3** (critical, high, medium) | No | **Bug** |
| 1 High | `?open=` | **all 3** | No | **Bug** |
| 0 Known exploited | `?kev=&open=` | empty state | Yes | Pass |
| 1 SLA breached | `?breached=` | VUL-002 | Yes | Pass |
| 0 Due today | `?due_today=` | empty state | Yes | Pass |
| 0 Reopened | `?q=status = "reopened"` (writes into the search) | empty state | Yes | Pass (inconsistent mechanism) |

- **Combining cards:** a second card *replaces* the first (SLA → High gives `?open=` and 3 rows). **Bug / Expected?** → FI.
- **Toggling:** clicking the same card again doesn't clear it. **Bug.**
- **Selected state:** none (`aria-pressed` null, no style change beyond the focus ring). **Bug.**
- **Counts:** global; they don't change with search or filters. **Expected.**
- **Clearing:** Clear filters restores the list unless a `q` is present. **Bug.**

---

## 5. Sorting and grouping

### 5.1 Sorting

Verified through the page's header buttons, reading the displayed values (C):

| Column | Asc (URL `sort=`) | Desc (`sort=-`) | Verdict |
|---|---|---|---|
| REF | 001, 002, 003 | 003, 002, 001 | Pass |
| VULNERABILITY (`title`) | Default…, Missing…, Outdated… | reversed | Pass |
| IP | .1, .2, .3 | .3, .2, .1 | Pass |
| SLA (`due`) | 15d overdue, 8d left, 38d left | reversed | Pass |
| SEV | critical, high, medium | **critical, high, medium** | **Bug**: desc doesn't reverse |
| STATUS | In Progress, In Progress, Open | **same** | **Bug** |
| ASSET | Loan, Old, Treasury | **Treasury, Loan, Old** | **Bug**: not the reverse |
| CVSS | **9.1, 7.5, 5.3** (labelled ascending) | 5.3, 7.5, 9.1 | **Bug**: inverted |
| PRIORITY (default) | **125, 112, 32** (`aria-sort=ascending`, no `sort` param) | 32, 112, 125 | **Bug**: inverted |

**Behaviour:**
- Header clicks toggle asc ↔ desc (2 states).
- Clicking Priority while another sort is active removes `sort` (the default).
- Sorting survives a reload (URL).

### 5.2 Group by (all 21 options, C)

| Option | Result |
|---|---|
| Asset | 3 groups: **AST-2026-0023 / -0024 / -0026 (refs, not names)** |
| Asset criticality | **1 group "Not set 100% 3"**, though the inventory criticality is high/medium/low (FI: groups by the finding's own unset field) |
| Assigned to | Not set 2 · one named user 1 |
| Business unit | Not set 3 |
| Created / First seen / Last seen / Last updated | November 2026 3 |
| CVSS vector | Not set 3 |
| Exposure | Internal 2 · Internet-facing 1 |
| Finding id | Not set 3 |
| IP address | 10.0.0.1 · 10.0.0.2 · 10.0.0.3 |
| Known exploited | No 3 |
| Port | 3389 · 443 · 8080 (string order) |
| Remediated | Not set 3 |
| Remediation due | January 2027 · December 2026 · November 2026 |
| Scanner | Manual entry 3 |
| Scanner id | Not set 3 |
| Service | http · https · rdp |
| Severity | Critical · High · Medium |
| Status | In Progress 2 · Open 1 |

**Grouped view (C):**
- Collapsed accordions (`aria-expanded`) showing label · bar · share % · count, plus a meta line "N groups · N rows".
- Empty groups are omitted.
- The search filter applies.
- **Inside a group: no checkboxes, headers not sortable, rows ordered by priority.**
- `group_by` is kept in the URL and survives reload and Back; the expanded state doesn't.

### 5.3 Pagination

- Server pagination, 25 per page.
- Footer "1–3 of 3".
- No page-size control.
- Single page.

---

## 6. Finding detail (all three findings)

### Layout

The section order is identical for all three (C):

1. Back
2. Header: ref · severity chip · status chip · Internet-facing chip (VUL-001 only) · H1 title · **Raise exception** · **Add to risk register** · **Delete**
3. KPI strip: Priority score · SLA · Due · Affected asset
4. **Identification:** CVE (NVD ↗) · CVSS score · EPSS · Known exploited · Source · Finding ID · Scanner ID · CVSS vector
5. **Affected asset:** Asset · Criticality "from the inventory" · Reported as · Exposure · IP address · Port / service · Business unit
6. **Why this priority:** score + "severity x exposure x asset criticality x exploit signal", then 4 steps, each with a hint:
   1. "The starting weight; everything after this scales it."
   2. "How reachable the affected thing is."
   3. "What the business loses if this asset is affected."
   4. "Whether anybody is exploiting this, not whether they could."
7. **Ownership and remediation:** Assigned to · Email · Remediation notes
8. **Linked records:** Remediation task · Exception · Risk
9. **Timeline:** First seen · Last seen · Due date · SLA · Created · Last updated
10. **Description**
11. **Other open findings on this asset:** "Nothing else open on <asset>."
12. **Tabs** (manual activation; arrows move focus without selecting; no `aria-controls`):

| Tab | Content |
|---|---|
| History (count) | "Demo Admin added this finding" / "Added by hand." / "Nov 3, 2026, 03:54 AM" |
| Comments (count) | Textarea "Add a comment", placeholder "What you found, what you tried, what it needs."; **Comment** is disabled while empty. Empty state: "No comments yet." |
| Retests (count) | **Retest result** select with hints: Passed — no longer present → "Moves the finding to Remediated." · Failed — still present → "Reopens the finding." · Inconclusive → "Recorded without changing the status." Notes ("How it was checked."), **Record retest**. Empty state: "Never retested. Remediated is a claim until somebody checks." |

### Data for each finding

| Field | VUL-001 `/28` | VUL-002 `/29` | VUL-003 `/30` |
|---|---|---|---|
| Title | Dummy - Outdated TLS configuration on loan portal | Dummy - Missing security patches on treasury host | Dummy - Default credentials on reporting server |
| Severity / Status | High / In Progress | Critical / In Progress | Medium / Open |
| CVE / CVSS | CVE-2023-0001 / 7.5 | CVE-2023-0002 / 9.1 | — / 5.3 |
| EPSS / KEV / Source | — / Not listed / Manual entry | same | same |
| Asset (criticality) | Loan Origination System, AST-2026-0024 (medium) | Treasury Management System, AST-2026-0023 (high) | Old Reporting Server, AST-2026-0026 (low) |
| Exposure | **Internet-facing** | Internal | Internal |
| IP / Port · service | 10.0.0.1 / 443 · https | 10.0.0.2 / 3389 · rdp | 10.0.0.3 / 8080 · http |
| Priority | **112** | **125** | **32** |
| SLA / Due | 8d left / 12/3/2026 | 15d overdue / 11/10/2026 | 38d left / 1/2/2027 |
| Assigned to | a named user (not reproduced) | — | — |
| Remediation task | TASK-008 | TASK-007 | — |
| Exception / Risk | — / — | — / — | — / — |
| First / last seen | 11/3/2026 | 11/3/2026 | 11/3/2026 |
| Created / Updated | 11/3 / 11/22/2026 | 11/3 / 11/22/2026 | 11/3 / 11/3/2026 |
| History / Comments / Retests | 1 / 0 / 0 | 1 / 0 / 0 | 1 / 0 / 0 |
| Description | "Dummy finding for demonstration. Not a real vulnerability." | same | same |

**Detail actions:**
- **Raise exception:** the same direct POST as the row +Exc (rev 1; blocked).
- **Add to risk register:** the same dialog as row +Risk (I).
- **Delete:** untested.

**Navigation (C):**
- **Back** returns to the register with `q` and `group_by` kept.
- **TASK-007** → `/tasks?q=ref = "TASK-007"`.
- The CVE opens NVD (external).
- The asset name on the detail page is **plain text, not a link**.

### Priority and SLA verification

The priority formula is stated in the UI. The factors observed:

| Factor | Values seen | Not observed |
|---|---|---|
| Severity base | Critical 100 · High 70 · Medium 40 | Low / Info: U |
| Exposure | Internal ×1 · Internet-facing ×1.6 | Isolated / Unknown: U |
| Asset criticality | High ×1.25 · Medium ×1 · Low ×0.8 | Critical: U; unset is "neutral" (text) |
| Exploit signal | No exploit data ×1 | KEV/EPSS multipliers: U |

**Calculations:**

| Finding | Calculation | Displayed |
|---|---|---|
| VUL-002 | 100 × 1 × 1.25 × 1 = **125** | 125 ✓ |
| VUL-001 | 70 × 1.6 × 1 × 1 = **112** | 112 ✓ |
| VUL-003 | 40 × 1 × 0.8 × 1 = **32** | 32 ✓ |

> The brief listed VUL-001 = 125 and VUL-002 = 112. Production shows the reverse: **VUL-002 = 125, VUL-001 = 112**.

**SLA windows (Programme):** Critical 7d · High 30d · Medium 60d · Low 90d · Informational 180d. Calendar days from first seen; the house defaults.

| Finding | First seen + window | Due date | Check |
|---|---|---|---|
| VUL-002 | 11/3 + 7 | 11/10/2026 | ✓ |
| VUL-001 | 11/3 + 30 | 12/3/2026 | ✓ |
| VUL-003 | 11/3 + 60 | 1/2/2027 | ✓ |

---

## 7. Programme tab

| Element | Content and behaviour | Status |
|---|---|---|
| Range line | "2026-05-29 to 2026-11-25" | C |
| Period | `<select>` Last 90 days / **Last 6 months** (default) / Last year / Last 2 years. The range updates after about 3–6 s (90 days → 2026-08-27 to 2026-11-25). **Not kept in the URL.** | C, Bug (URL) |
| KPI: Mean time to remediate | "—", "Remediated findings only" | C |
| KPI: SLA compliance | "—", "of 0 closed with a deadline" | C |
| KPI: Reopen rate | "—", "0 of 0 came back" | C |
| KPI: Overdue now | "1", "3 open". A button → Register `?breached=` (VUL-002). | C Pass |
| Time to remediate, by severity | Explanatory paragraph, then a table: Severity / Remediated / Mean days × Critical, High, Medium, Low, Informational | C |
| SLA compliance, by severity | Paragraph, then Severity / Closed / On time / % | C |
| How long the open findings have been open | 0-30 days: 3 ("2 critical/high"); 31-60, 61-90, Over 90: 0; "Oldest open finding first seen 2026-11-03." Bars. | C |
| Opened and closed, by month | 2026-11: opened 3 / closed 0; legend opened / closed. The bar tooltip is a native `title` ("3 opened", "0 closed"); SVGs have no role or label. | C (a11y minor) |
| Remediation windows (SLA) | 7 / 30 / 60 / 90 / 180 d; "Calendar days · the house defaults, not set for this organisation"; **Edit windows** | C |
| Edit windows | 5 number inputs (1–3650) with default placeholders, "Leave a field blank to use the default shown in it.", "Count business days (weekends skipped)", the warning "Saving recalculates every finding's deadline, including ones people are already working to. Dates typed by hand are left alone.", Cancel / **Save policy**. Cancel tested; Save not clicked. | C / Untested |

---

## 8. Navigation map

| From | Control | To |
|---|---|---|
| Register row | click | `/vulnerabilities/:id` |
| Register asset name | link | `/assets/:id` |
| Detail | Back | the previous register URL (state kept) |
| Detail | TASK-00N | `/tasks?q=ref = "TASK-00N"` |
| Detail | CVE ↗ | `https://nvd.nist.gov/vuln/detail/<CVE>` |
| Programme | Overdue now | `/vulnerabilities?breached=` |
| Tabs | Register / Programme | `?view=programme` |

---

## 9. Forms and dialogs

### 9.1 New vulnerability (+ New)

- 5 sections, 26 inputs (25 fields plus the conditional reason).
- MUI dialog; Cancel / **Create**.
- Focus goes to the dialog container; Cancel/Esc returns focus to + New.

**WHAT WAS FOUND**

| Field | Type | Placeholder | Required | Options / hint |
|---|---|---|---|---|
| Title* | text | "Apache Log4j remote code execution" | req | |
| Severity* | select | — Choose — | req | Critical / High / Medium / Low / Informational; "Sets the remediation deadline and the priority score." |
| CVSS | number 0–10, step 0.1 | "0.0 – 10.0" | | |
| CVE | text | "CVE-2021-44228; CVE-2021-45046" | | "Separate several with semicolons." |
| CVSS vector | text | "CVSS:3.1/AV:N/AC:L/…" | | "The score says how bad; the vector says why." |
| Description | textarea | | | |

**IS ANYBODY EXPLOITING IT**

Section intro: "Different from how bad it would be — and the strongest prioritisation signal there is: it lifts a finding above theoretical criticals."

| Field | Type | Placeholder | Required | Options / hint |
|---|---|---|---|---|
| On CISA's Known Exploited Vulnerabilities list (KEV) | checkbox | | | |
| EPSS | number 0–1, step 0.01 | "0.00 – 1.00" | | "Probability of exploitation in the next 30 days. 97% is 0.97." |

**WHERE IT IS**

| Field | Type | Placeholder | Required | Options / hint |
|---|---|---|---|---|
| Asset* | text + native datalist (26 inventory assets) | "host / asset name" | req | "Start typing to match the asset inventory." |
| Exposure | select, default Unknown | | | Hint changes with the value: Internet-facing "Reachable from outside the network" · Internal "Reachable from inside the network" · Isolated "Segmented or air-gapped — materially harder to reach" · Unknown "Nobody has established this yet" |
| Asset criticality | select, default — Not set — | | | Critical / High / Medium / Low; "Unset scores as unclassified, which is neutral rather than low." |
| IP address | text | "203.0.113.42" | | "The address this finding was seen on." |
| Port | text | "443" | | "Part of the deduplication key." |
| Service | text | "https" | | |
| Business unit | text | "E-Commerce" | | |

**WHO OWNS IT, AND BY WHEN**

| Field | Type | Placeholder | Required | Options / hint |
|---|---|---|---|---|
| Status | select, default Open | | | Open / In Progress / Pending Retest / Remediated / Risk Accepted / False Positive / Reopened |
| Why this is not a real finding* | conditional | | req | Only shown for False Positive; "Without it the finding leaves every count with nothing behind it." |
| Assigned to | text | | | "Pick a colleague to fill the address in." |
| Assignee email | email | | | |
| First seen | date | | | "The SLA clock starts here." |
| Last seen | date | | | |
| Due date | date | | | "Left blank, the SLA policy sets it." |
| Remediation notes | textarea | | | |
| Tags | combobox | "Add a tag…" | | "Pick from your organisation's tags, or type a new one." |

**SCANNER REFERENCES**

Section intro: "Optional, and what keeps a re-import from duplicating this finding."

| Field | Type | Placeholder | Hint |
|---|---|---|---|
| Finding ID | text | "FND-10231" | "Your own unique id for this finding. The upsert key." |
| Scanner ID | text | "PLUGIN-155999" | "The plugin or QID — it names the check, not this finding." |

**Empty Create** (guard self-test passed first; C):
- Native constraint validation blocked the submit, and **no request was made**.
- Errors shown under the fields (`aria-invalid=true`, `aria-describedby` helper):

| Field | Error |
|---|---|
| Title | "Please fill out this field." |
| Severity | "Please select an item in the list." |
| Asset | "Please fill out this field." |

- Focus **stays on Create**; it isn't moved to the first invalid field (a11y minor).

### 9.2 Import findings

**Intro text (verbatim):**
- "Upload a scanner export (Tenable, Qualys, Rapid7) or a generic CSV. The file needs a Title, Severity and Asset column — the same three the Add Vulnerability form asks for. Columns are matched by name in any order, and any others the file carries are read where we have a field for them and ignored where we do not."
- "Give each row a Finding ID and re-importing the same scan updates those findings instead of duplicating them. Every row needs the answers the form needs: a title, an asset, and a severity — a blank severity is derived from CVSS when the row has a score, and a row with neither is skipped. A false positive needs its False-positive reason. Skipped rows are listed in the preview with the reason."

**Controls:**
- **Source**: Generic CSV / Tenable / Qualys / Rapid7. Changing it doesn't change the text or `accept`.
- File input: `.csv,text/csv`, "Choose File / No file chosen", **no label**.
- **Download template**: `GET /api/vulnerabilities/import-template/` (read-only); a client blob download of `nvector-vulnerability-import-template.xlsx`, 11,120 bytes (C). One copy was saved to the user's Chrome Downloads folder.
- **All columns** ↔ **Hide columns**.
- Cancel / **Check file**.

**Validation:** Check file with no file shows "Choose a file first." in a `role=alert` box; no request is made (C).

**Column table: 26 columns**

| Column | Required | Accepts |
|---|---|---|
| Finding ID | No | Free text / your scanner's unique ID |
| Title | **Yes** | Free text |
| Severity | **Yes** | critical \| high \| medium \| low \| info |
| Asset | **Yes** | Host / asset name |
| Asset criticality | No | critical \| high \| medium \| low |
| Status | No | open \| in_progress \| pending_retest \| remediated \| risk_accepted \| false_positive \| reopened |
| Exposure | No | internet-facing \| internal \| isolated \| unknown |
| CVE | No | CVE-YYYY-NNNN (semicolon-separate multiples) |
| CVSS | No | Number 0.0 - 10.0 |
| CVSS vector | No | CVSS vector string |
| KEV | No | yes \| no |
| EPSS | No | Number 0.0 - 1.0 |
| IP address | No | IPv4 or IPv6 address |
| Port | No | Number or text |
| Service | No | Free text |
| Scanner ID | No | Free text (plugin / QID) |
| Assigned to | No | Full name |
| Assignee email | No | valid email |
| First seen | No | YYYY-MM-DD |
| Last seen | No | YYYY-MM-DD |
| Due date | No | YYYY-MM-DD |
| Tags | No | tag1;tag2;tag3 |
| Business unit | No | Free text |
| Description | No | Free text |
| Remediation notes | No | Free text |
| False-positive reason | No | Free text |

**Keyboard:** Esc closes; focus returns to Import.

**Mobile:** fits at 390; the column table scrolls inside the dialog.

### 9.3 Edit VUL-00N

- Same fields as New, pre-filled; **Save changes**.
- **Status** has 6 options in alphabetical order: False Positive, In Progress, Open, Pending Retest, Remediated, Risk Accepted. No "Reopened". FI: possibly state-machine filtering.
- **Required:** only Title. **Severity and Asset lose `*`/required in Edit** (inconsistent with New: Bug/FI).
- **Asset hint:** "Not in the asset inventory — set the criticality below…" for the first moment, then "Matched AST-2026-0023 in the inventory." **Minor bug: a misleading transient message.**
- **Asset criticality hint:** "Scoring as high, from the asset AST-2026-0023."
- **Due date hint:** "From the SLA policy. Editing it makes it yours."
- Save not clicked.

### 9.4 How to search

**Accessibility:** MUI dialog, `aria-modal`, labelled by its title. Background `#root[aria-hidden=true]`, focus-trap sentinels; Tab stays inside the dialog; Esc closes; focus returns to the trigger (C).

**Content:**
- Intro paragraph.
- **VULNERABILITIES — TRY ONE:** 4 example buttons. Clicking one fills the search and closes the dialog.
- **SYMBOLS:** `:` contains (partial text) · `=` equals exactly · `!=` is not · `in ( … )` is any of these (an OR) · `> >= < <=` greater / less than · `between a..b` in a range · `has` list contains · `is empty / is set` blank / not blank.
- **DATES:** overdue · today / yesterday · last 30d / last 3m · next 7d · this_week / this_month / this_quarter / this_year · expiring 30.
- **COMBINING:** and · or · not · brackets.
- **FIELDS IN VULNERABILITIES:** the 30 fields with their types.

**Layout:** content scrolls inside the dialog. **At ≤390 the tables are wider than the dialog (e.g. 440px in 272px) and the Example column is clipped.** Bug.

### 9.5 Columns to export (Export → CSV/PDF/HTML)

**Columns (36):**
1. Ref (always included)
2. Title
3. Severity
4. Status
5. Exposure
6. Tags
7. CVE
8. CVSS score
9. CVSS vector
10. Kev
11. Epss
12. Priority score
13. Asset
14. Asset label
15. Asset criticality
16. IP address
17. Port
18. Service
19. Business unit
20. Assigned to
21. Assigned to email
22. First seen
23. Last seen
24. Due date
25. Remediated at
26. Source
27. External ID
28. Scanner ID
29. Linked task
30. Linked exception
31. Linked risk
32. False positive reason
33. Description
34. Remediation notes
35. Created at
36. Updated at

**Controls:**
- "36 of 36 columns"
- Select all / Clear
- Cancel / **Export**: `POST /export/` (blocked)

### 9.6 Add VUL-00N to the risk register (+Risk)

**Fields:**
- **Intro:** "Raises a risk linked back to this finding. Use it where the finding is something the business will carry and review rather than something anyone is going to patch."
- **Risk title:** pre-filled with the finding title; "Defaults to the finding's own title."
- **Likelihood:** 1 — Very low … 5 — Very high. Default for VUL-002: 2 — Low, hint "Internal exposure".
- **Impact:** same scale. Default for VUL-002: 5 — Very high, hint "Critical severity".

**Score line:**
- "Opens at an inherent score of 10 (likelihood × impact). How these were arrived at is recorded on the risk, and both can be changed there. Treasury Management System is linked, so once it is classified the asset's criticality sets the impact."
- Live: Likelihood 4 → "inherent score of 20".

**Carried across (verbatim):** "Carried across: the description, the affected asset, the finding's own reference, when it was first seen and its remediation deadline as the review date. Its classification is taken from what the finding is and what it affects, and the assignee becomes the handler where they hold an account here. Anything the finding does not know is left blank rather than guessed."

**Buttons:** Cancel / **Add to risk register** (not clicked).

### 9.7 Raise remediation task for VUL-003 (+Task)

- Finding title shown at the top.
- **Assign to (team / individual).**
- **Email:** "The task is emailed to this address as soon as it is raised."
- **Due date:** default 2027-01-02, the finding's SLA due date; calendar button.
- **Priority:** Critical / High / **Medium** (default) / Low.
- **Notes (optional):** "Added to the task description, below the finding's own."
- Cancel / **Raise task** (not clicked).

### 9.8 Bulk dialogs

| Action | Dialog |
|---|---|
| **Assign** | "Assign N finding(s)": Assign to (team / individual), Email, Cancel / Assign |
| **Change status** | "Change status of N findings": Move to (7 statuses), "Findings the state machine will not move are listed afterwards rather than skipped.", Cancel / Change status |
| **Tag** | "Tag N findings": Tags combobox, "Pick from your organisation's tags, or type a new one.", "Added to whatever each finding already carries, not replacing it.", Cancel / Tag |
| **Export** | Menu: CSV / PDF / HTML |
| **Clear** | Deselects all |

All were closed without applying anything.

---

## 10. Accessibility findings

**Method:** DOM, ARIA and keyboard inspection plus scripted WCAG 2.x contrast measurement on the register, detail (VUL-003) and Programme, in light theme only (production has no dark theme). **No screen reader was used.**

| # | Location | Expected | Actual | Severity |
|---|---|---|---|---|
| A1 | All pages | One H1 | Two (topbar + page) | Moderate |
| A2 | Register rows | Keyboard-operable | `tabindex=-1` row onClick; title not a link | Serious |
| A3 | Row ✕ | A descriptive name | "✕" | Serious |
| A4 | Row Edit / sort buttons | Record-specific names; ≥24px targets | "Edit"; sort buttons and row actions are 16px tall | Moderate |
| A5 | Summary cards | `aria-pressed` | none | Moderate |
| A6 | Programme | H2 before H3 | H1 → H3 | Minor |
| A7 | Detail tabs | `aria-controls` | missing | Minor |
| A8 | Comments textarea, Import file input | Labels | Placeholder only / no label | Moderate |
| A9 | New form | Focus moves to the first error | Stays on Create | Minor |
| A10 | Mobile drawer (<1024) | Esc closes it; focus moves into it | Esc ignored; focus stays on the menu button; no `aria-expanded` | Moderate |
| A11 | 1024px | Menu buttons work or are hidden | Visible but inert | Moderate |
| A12 | Tooltips | Keyboard-accessible | IP and chart tooltips are `title`-only | Minor |
| A13 | Dialogs (Help, New, Import, Edit) | Trap, Esc, restore | Pass | — |
| A14 | Bulk-select "Select all" | A mixed state exposed | Mixed icon drawn, `indeterminate=false` | Minor |

**Contrast failures** (foreground on background = ratio; AA needs 4.5, or 3 for large text):

| Page | Count | Colour pairs |
|---|---|---|
| Register | 24 | `#94a3b8` on `#ffffff` = 2.56 (card labels; CVE/asset sub-lines; the 24px "0" values need 3); `#cbd5e1` on `#ffffff` = 1.48 ("—", port suffixes); `#10a37f` on `#f8fafc` = 3.06 (Export, Import, Register tab); `#ffffff` on `#10a37f` = 3.20 (+ New); `#10a37f` on `#ffffff` = 3.20 (+Task) |
| Detail (VUL-003) | 53 | `#94a3b8`/`#ffffff` 2.56 ×45 (all field labels, ref, hints); `#cbd5e1`/`#ffffff` 1.48 ×5 (step numbers, "—"); `#10a37f`/`#ffffff` 3.20 ×3 (Raise exception, Add to risk register, History tab) |
| Programme | 24 | 2.56 ×15; 1.48 ×4 (KPI sub-labels); 3.06 ×3; 3.20 ×2 (+ New, Edit windows) |
| Bulk bar | 5 | `#64748b` on `#0f2240` = 3.34 (Assign, Change status, Tag, Export, Clear) |

**Total: 106.**

**Colour-only information:** the overdue SLA is red *and* worded ✓; the critical row's left border is decorative.

---

## 11. Responsive results (all nine viewports)

**Method:**
- **≥768px:** the Chrome window was resized at 100% zoom; the inner viewport was confirmed with `innerWidth × innerHeight`.
- **Phones:** Chrome's minimum window gives a 500px viewport, so **page zoom** was used (150% for 360/390/430, 175% for 320). This produces the exact CSS viewport widths (media queries and layout are identical). It doesn't emulate touch or a mobile user agent.
- **Phone heights** were limited by the monitor: 766 at 360/390/430, 656 at 320, instead of 800/844/932/740. Width-driven layout is unaffected; vertical overflow was checked by scrolling.

| Viewport | Measured | Sidebar | Register | Detail | Programme / dialogs | Status | Evidence |
|---|---|---|---|---|---|---|---|
| 1920×1080 | 1920×1080 | static 256px | Fits: table 1614px, no horizontal scroll | — | — | **Pass** | r1920-register |
| 1440×900 | 1440×900 | static | **Table scrolls (1287/1124)**; titles wrap to 4 lines; Status / row actions off-screen | 2-column, fits | Dialogs: Pass (desktop evidence 16–30) | **Bug** | r1440-* |
| 1280×800 | 1280×800 | static | Table scrolls (1287/964); Status / actions hidden | 2-column, fits | — | **Bug** | r1280-* |
| 1024×768 | 1024×768 | static, **but ☰ and × are visible and inert** | Table scrolls (1218/708); "Known expl…" truncated; asset placeholder clipped | — | — | **Bug** | r1024-register-menu-buttons-inert |
| 768×1024 | 768×1024 | off-canvas; ☰ opens an overlay; × closes it; Esc doesn't | Cards 3×2; EXPLOIT column hidden; table scrolls (1149/708) | 1-column, fits | Programme stacks, fits; New form 560px, scrolls | **Bug** (table, drawer) | r768-* |
| 430×932 | 430×766 | off-canvas | Header buttons wrap under the title; cards 2×3; table scrolls (1147/390) | — | — | **Bug** (table) | r430-* |
| 390×844 | 390×766 | off-canvas | Table scrolls (1147/350); Edit is at x=1015 (needs a horizontal scroll); 18 targets <24px | Fits | Programme fits; Import/New/Edit fit (358px); bulk bar wraps to 2 rows | **Bug** (table) | r390-* |
| 360×800 | 360×766 | off-canvas | Table scrolls (1147/320) | **Action row overflows; "Delete" clipped** | **Help tables clipped** | **Bug** | r360-* |
| 320×740 | 320×656 | off-canvas | Table scrolls (1147/281) | **Delete hidden; Retests tab off-screen** | Programme fits ("Mean time to re…" truncated); New form fits (288px) | **Bug** | r320-* |

**Across all sizes:**
- No document-level horizontal overflow at any size (`scrollWidth − clientWidth = 0`); the overflow is contained.
- The topbar isn't sticky (it scrolls with `main`'s inner scroller).
- No dark theme exists.

---

## 12. Confirmed bugs (revision 2)

| # | Bug | Evidence |
|---|---|---|
| B1 | Critical / High cards don't filter by severity (`?open=` only) | §4.3 |
| B2 | Cards have no selected state, don't toggle off, and replace each other | §4.3 |
| B3 | Clear filters keeps `q` | 12 |
| B4 | CVSS and Priority sorts inverted vs arrow and `aria-sort` | §5.1 |
| B5 | Severity and Status descending don't reverse; Asset descending isn't the reverse | §5.1 |
| B6 | +Exc / Raise exception write on one click with no confirmation | §3 |
| B7 | Table needs horizontal scrolling at ≤1440; Status and actions off-screen | r1440, r1280, r768, r390 |
| B8 | At 1024, ☰ and × are visible but inert | r1024 |
| B9 | Mobile drawer: no Esc, no focus management, no `aria-expanded` | r768-sidebar-overlay |
| B10 | Detail action row overflows at ≤360 (Delete hidden at 320; Retests tab off-screen) | r360, r320 |
| B11 | Help dialog tables clipped on phones | r360-help |
| B12 | Two H1s; rows not keyboard-operable; "✕" name; 106 contrast failures | §10 |
| B13 | Edit form: transient "Not in the asset inventory" hint; Severity and Asset not required | 24, §9.3 |
| B14 | Group by Asset shows refs; Group by Asset criticality shows "Not set" for inventory-classified assets | §5.2 |
| B15 | The empty state says "No vulnerabilities … Import" when a filter matches nothing | 04, 10 |
| B16 | Programme period not kept in the URL; it updates slowly (3–6 s) | §7 |
| B17 | Partial queries spam 400 errors while typing | §4.1 |
| B18 | `GET /api/entitlements/` returns 401 on every load | console |

**Requires further investigation:**
- The stuck-loading report from rev 1
- Card replacement semantics
- No "Reopened" option in Edit
- The status state-machine rules

---

## 13. Untested actions and reasons

| Action | Class | Reason |
|---|---|---|
| Delete (row ✕, detail Delete) | DESTRUCTIVE | Prohibited; the safety check refused the click in rev 1 |
| Create / Save changes / Add to risk register / Raise task / Assign / Change status / Tag / Save policy / Record retest / Comment / Save this view | WRITE | Would create or modify production data |
| Export file (CSV/PDF/HTML) | WRITE-class POST | `POST /api/vulnerabilities/export/` isn't demonstrably read-only (the server may log or record it), so the guard blocked it and it was left untested |
| Import preview | WRITE path | Needs a file upload to production |
| Notifications, account menu items | out of scope | Not part of this page |
| Screen-reader output | — | No screen reader was available; semantics were inspected instead |
| Touch-specific behaviour on real devices | B | Zoom-based phone widths don't emulate touch or a mobile user agent |

---

## 14. Production safety verification (end of rev 2)

**Register after reload:**
- "3 active · 1 SLA breached · 0 known exploited", "1–3 of 3".
- Rows identical to the start: VUL-002 125 / 15d overdue / In Progress; VUL-001 112 / 8d left / In Progress; VUL-003 32 / 38d left / Open.

**Each finding:**

| Finding | Exception | Remediation task | Risk | History | Last updated |
|---|---|---|---|---|---|
| VUL-001 | — | TASK-008 | — | 1 | 11/22/2026 |
| VUL-002 | — | TASK-007 | — | 1 | 11/22/2026 |
| VUL-003 | — | — | — | 1 | 11/3/2026 |

**Other confirmations:**
- No new findings; no form saved; no destructive action.
- **Blocked write attempts** (none reached the server):
  - `POST /raise-exception/` on findings 29 and 28
  - `POST /export/`
  - guard self-tests
- **One read-only file was downloaded:** the import template, to the user's Chrome Downloads.
- **Nothing in the local project's implementation was changed** by the audit. Only this report and screenshots were added. Nothing committed.

---

## 15. Screenshot index (`docs/audits/screenshots/vulnerabilities/`, 63 files)

| Group | Files |
|---|---|
| Rev 1 (desktop) | 01-register-desktop-loading · 02-register-desktop-initial · 03-register-search-field-suggestions · 04-register-search-bare-word-empty · 05-register-search-typing-stuck-loading (see the correction) · 06-register-search-severity-critical · 07-register-clear-filters-keeps-query · 08-detail-VUL-002-desktop · 09-detail-VUL-001-desktop |
| Rev 2 states | 10-register-card-known-exploited-empty · 11-register-search-severity-high · 12-register-clear-filters-keeps-search · 13-register-groupby-status-with-search · 14-register-groupby-expanded · 15-detail-VUL-002-lower-sections · 16-help-dialog-desktop · 17-programme-desktop · 18-programme-edit-windows · 19-export-menu · 20-import-dialog-desktop · 21-import-all-columns-validation · 22-new-finding-form-desktop · 23-new-finding-empty-validation · 24-edit-form-VUL-002-transient-hint · 25-bulk-bar-desktop · 26-bulk-assign-dialog · 27-bulk-export-menu · 28-export-columns-dialog · 29-add-to-risk-register-dialog · 30-raise-remediation-task-dialog · 31-detail-VUL-003-desktop · 32-detail-comments-tab · 33-detail-retests-tab |
| Responsive | r1920-register · r1440-register-table-overflow · r1440-detail-VUL-002 · r1280-register · r1280-detail-VUL-002 · r1024-register-menu-buttons-inert · r768-register · r768-sidebar-overlay · r768-detail-VUL-002 · r768-programme · r768-new-finding-form · r430-register-top · r430-register-table · r390-register · r390-detail-top · r390-detail-priority · r390-programme · r390-programme-aging · r390-import-dialog · r390-import-columns · r390-new-finding-form · r390-edit-form · r390-bulk-bar · r360-register · r360-help-dialog-tables-clipped · r360-detail-actions-clipped · r320-register · r320-new-finding-form · r320-detail-delete-hidden · r320-programme |

---

## 16. Final coverage checklist

- [x] Every visible section documented (register, cards, search ×2, group, table, bulk bar, pagination, empty/loading states, detail ×3, Programme)
- [x] Every visible control inventoried (§3, §6, §7, §9)
- [x] Every safe interaction tested; unsafe ones listed with reasons (§13)
- [x] Every detail tab inspected (History, Comments, Retests for all three findings)
- [x] All three dummy findings documented (§6)
- [x] All forms and dialogs recorded: New, Edit, Import, Help, Export columns, +Risk, +Task, Assign, Change status, Tag, Edit windows (§9)
- [x] Search, filter, sort and all 21 group-by options tested (§4, §5)
- [x] Navigation destinations recorded (§8)
- [x] Accessibility across the register, detail and Programme (§10)
- [x] All 9 viewports tested (§11; phone method stated)
- [x] Screenshots captured (§15)
- [x] Production safety verified (§14)

**Audit status: COMPLETE.** Remaining limits: the actions excluded by the safety rules in §13, and phone widths reached through page zoom with shorter heights.

---

## Production Fidelity Checklist for Local Redesign

**Page**
- [ ] Vulnerabilities is in Risk navigation, with routes `/vulnerabilities` and `/vulnerabilities/:id`.
- [ ] H1 "Vulnerabilities" and the subtitle "N active · N SLA breached · N known exploited".
- [ ] Header: Export (CSV / PDF / HTML with exact descriptions, then the 36-column picker), Import, + New.
- [ ] Tabs: Register and Programme.

**Register**
- [ ] Two live searches (q and asset_q) with exact placeholders, help buttons, match count and clear.
- [ ] Suggestions grouped by field → operator → value → connector.
- [ ] The 30 finding fields, 16 asset fields, operators and date keywords.
- [ ] Six cards: Critical, High, Known exploited, SLA breached, Due today, Reopened.
- [ ] "Save this view" and "Clear filters" appear when a filter is active.
- [ ] Group by: 21 options, accordion groups (label, bar, share %, count) and the meta line.
- [ ] Table columns: checkbox, REF, VULNERABILITY (+ CVE), SEV, EXPLOIT, ASSET (link + "AST-… · criticality"), IP (ip:port + tooltip), CVSS, PRIORITY, SLA, STATUS, actions.
- [ ] Sorting on every column except EXPLOIT; default Priority, highest first.
- [ ] Row actions: +Task (when there's no task), +Exc, +Risk, Edit, ✕.
- [ ] Bulk bar: N selected · Assign · Change status · Tag · Export · Clear, with their dialogs.
- [ ] Pagination: 25 per page.
- [ ] Empty and loading states.

**Detail**
- [ ] Every section in the §6 order, with exact labels and hint texts.
- [ ] Tabs: History, Comments and Retests, with their empty states and retest hints.
- [ ] TASK link to Tasks; CVE to NVD; Back keeps register state.

**Forms**
- [ ] New and Edit with every field, placeholder, hint and option (§9.1, §9.3), including the conditional false-positive reason and the dynamic exposure hint.
- [ ] Import (§9.2), including the 26-column table, "Choose a file first." and Download template.
- [ ] +Risk dialog (§9.6) with its live inherent score.
- [ ] +Task dialog (§9.7).
- [ ] Help dialog with clickable examples.
- [ ] Edit windows (§7).

**Programme**
- [ ] Range line and Period (4 options; default Last 6 months).
- [ ] 4 KPIs; Overdue now links to breached.
- [ ] Time to remediate table, SLA compliance table, aging buckets, opened/closed by month, and SLA windows 7/30/60/90/180.

**Logic**
- [ ] Priority uses the verified factors only; unverified factors are marked as such.
- [ ] SLA due = first seen + window.
- [ ] Retest hints describe the status outcomes.

**Must improve on production (B1–B17)**
- [ ] Severity-filtering cards with a pressed state that toggles.
- [ ] Clear filters clears everything.
- [ ] Correct sort directions.
- [ ] Confirm or undo for +Exc.
- [ ] Keyboard-reachable rows.
- [ ] One H1.
- [ ] AA contrast.
- [ ] No horizontal table scrolling on laptops; cards on phones.
- [ ] Drawer with Esc and focus handling.
- [ ] Detail actions wrap.
- [ ] Help tables usable on phones.
- [ ] Stable asset hint.
- [ ] Group by Asset uses names.
- [ ] A filtered empty state that says a filter matched nothing.
- [ ] Period kept in the URL.
