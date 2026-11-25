# NVector — Production Risks Page Audit (Read-Only)

- **Page:** `https://app.nvector.io/risks`
- **Audit date:** 25 November 2026
- **Method:** Claude in Chrome, using the user's existing signed-in session (role badge "CISO", account "Demo Admin"). Read-only: visible text, DOM queries, the network and console logs, and screenshots.
- **Repository changes:** this report and `docs/audits/screenshots/risks/` only.

Labels: **Confirmed** (directly observed or tested) · **Inferred** (suggested by the evidence, not verified) · **Not verified** (not safely or technically inspectable).

---

## 1. Executive Summary

`/risks` is the **Risk Register** (Confirmed: tab title "Risk Register · NVector", `h1` "Risk Register"). It is the organisation's list of risks. Each risk carries:
- category, owner, likelihood (1–5) × impact (1–5), giving a total score with a severity label
- status and treatment
- a detail page with residual risk (reduced by mapped controls), the appetite threshold, controls, incidents, ownership, classification, monitoring, description, treatment, evidence, comments, an activity timeline and treatment procedures

It has two views: **Risk Register** (table) and **Priority Feed** (`?view=priority`, ranked by residual risk "for Audit and Compliance").

**Production data (Confirmed):** 4 risks, all labelled "Dummy …":

| ID | Risk |
|---|---|
| R-001 | Ransomware disrupts core banking |
| R-002 | Key supplier insolvency |
| R-003 | Regulatory reporting deadline missed |
| R-004 | Data centre power failure |

All owned by "Dummy Risk Owner". There are no reviews, controls, incidents, evidence or comments.

**Most important findings:**
1. **Breach logic contradicts itself (Confirmed; High).** R-001 has a residual of 15 against an appetite threshold of 12:
   - The detail page says "Within Appetite".
   - The Edit form's live summary says "Appetite (≤ 12) Exceeds by 3".
   - Searching `breach_state = "breached"` returns 0 risks.
   - The Risk Appetite dialog defines breach as "residual score exceeds this line".
2. **The Priority Feed lists an accepted risk (Confirmed; Medium).** Its own text says "Accepted risks are excluded", yet R-004 (ACCEPTED) is ranked #4. The STATE column is blank for every row.
3. **The activity timeline doesn't match the records (Confirmed; Medium).** R-001 and R-004 both show "Created 8/11/2026 … Breach detected 9/27/2026 9:26:40 PM by system … Created 11/3/2026". That is a breach on a 4 · Low risk, and creation entries that predate or repeat the record's stated creation date (11/3/2026).
4. **Destructive actions are one click from the table (Confirmed placement; effect not tested).** Every row has an icon-only Delete (✕) and Close (✓) or Reopen (↺).
5. **Accessibility (Confirmed):**
   - Rows open the detail page on mouse click only: rows are not focusable and names are not links, so **keyboard users cannot open a risk**.
   - Tabs are plain buttons.
   - The 8 appetite sliders all share the accessible name "Global (all categories)".
   - Risk IDs, likelihood "1" and the search placeholder fail contrast at 2.56:1.

## 2. Page Identity and Purpose

| Item | Value | Status |
|---|---|---|
| URL result | Loads `/risks` with no redirect. A full-page spinner shows first ([01](screenshots/risks/01-initial-load-spinner.jpg)) | Confirmed |
| Title and headings | "Risk Register · NVector". `h1` "Risk Register" appears twice (top bar and page) | Confirmed |
| Subtitle | "4 risks" (a live count) | Confirmed |
| Kind of module | A register (list plus a full-page record view), with a ranked "Priority Feed" view and appetite settings. No charts or summary cards on the page | Confirmed |
| Stated purpose of the Priority Feed | "Ranked by residual risk — breached risks first, then by score descending. Accepted risks are excluded. Consumed by Audit and Compliance to prioritise what to test and fix." | Confirmed |

## 3. Navigation and Module Context

- **Sidebar:** RISK → **Risk Register** (`/risks`, active, warning-triangle icon), then Vulnerabilities, Incidents, Asset Inventory, Vendors, Vendor Campaigns, Exceptions. (Confirmed)
- **Breadcrumbs:** none. The detail page has a "Back" button. (Confirmed)
- **Detail route:** numeric, e.g. `/risks/34` (R-001) and `/risks/37` (R-004). The R-code is not in the URL. (Confirmed)
- **View and search state in the URL:** `?view=priority` and `?q=<query>`. (Confirmed)

## 4. Page Layout and Sections

| Section | Contents | Status |
|---|---|---|
| Header | "Risk Register", "4 risks". Actions: **Risk Appetite**, **Import CSV**, **Export** (menu), **+ New Risk** (primary) | Confirmed |
| Search bar | Query search (`role="combobox"`, placeholder "Search — try status = "OPEN", or just a word"), a "How to search" (?) button, and a "Clear search" button. When a query is active: "N matches", "N rows matched" and a **"Download these N"** button | Confirmed |
| View switch | "Risk Register" / "Priority Feed" (plain buttons; the active one has a dark fill) | Confirmed |
| Group by | Native select. Options: No grouping, Risk rating, Appetite, Category, Type, Linked asset criticality, Control effectiveness, Owner, Department, Business unit, Domain, Status, Treatment, Raised from incident | Confirmed (options); changing it **not tested** (it may save a preference) |
| Register table | See §6. Pager "1–4 of 4", Previous/Next (both disabled) | Confirmed |
| Empty search state | Warning icon, "No risks match this search", "Nothing in the register matches the query above. Widen it or clear it to see everything.", "Clear the search" ([16](screenshots/risks/16-search-breach-state-no-results.jpg)) | Confirmed |
| Loading | Grey skeleton rows. While the Priority Feed loads, the header briefly reads **"0 risks"** ([08](screenshots/risks/08-priority-feed-loading-zero-count.jpg)) | Confirmed |

## 5. Summary Metrics and Charts

- **On the page:** only the header count ("4 risks"). There are no summary cards, distributions or charts. (Confirmed)
- **API:** `GET /api/risks/summary/` loads, but nothing visible on this page uses it (Inferred: it may feed dashboards elsewhere).

## 6. Risk Register — Columns and Data Inventory

**Columns, in order (Confirmed):** RISK (name, with the R-ID underneath), CATEGORY, OWNER, LIKELIHOOD, IMPACT, TOTAL RISK, STATUS, REVIEW, plus an unlabelled actions column. None of the headers are sortable (no `aria-sort`, not clickable).

**Default order (Confirmed):** R-004, R-003, R-002, R-001, i.e. newest ID first (Inferred).

| ID | Risk | Category | Owner | L | I | Total risk | Status | Review | Treatment (detail) | Row actions |
|---|---|---|---|---|---|---|---|---|---|---|
| R-004 | Dummy - Data centre power failure | Operational | Dummy Risk Owner | 1 | 4 | 4 · Low | ACCEPTED | — | Accept | ↺ "Reopen (withdraws the acceptance)", ✕ "Delete" |
| R-003 | Dummy - Regulatory reporting deadline missed | Compliance | Dummy Risk Owner | 2 | 3 | 6 · Medium | OPEN | — | Not opened | ✓ "Close", ✕ "Delete" |
| R-002 | Dummy - Key supplier insolvency | Third Party | Dummy Risk Owner | 2 | 4 | 8 · Medium | MITIGATING | — | Not opened | ✓ "Close", ✕ "Delete" |
| R-001 | Dummy - Ransomware disrupts core banking | Cyber | Dummy Risk Owner | 3 | 5 | 15 · High | OPEN | — | Mitigate | ✓ "Close", ✕ "Delete" |

- **Description (R-001 and R-004):** "Dummy risk for demonstration. Not a real risk." (Confirmed)
- **Empty for both:** controls, incidents, evidence, comments, review date, target score, department, business unit, risk type, domain, asset, vendors, source. (Confirmed)
- **Priority Feed columns:** #, RISK (name, then "R-00x · category"), RESIDUAL (score, then "L× I"), CONTROLS ("0 mapped"), STATE (blank). Order: R-001 (15), R-002 (8), R-003 (6), R-004 (4). (Confirmed; [09](screenshots/risks/09-priority-feed-includes-accepted.jpg))

## 7. Risk Categories, Ratings and Statuses

| Item | Values | Status |
|---|---|---|
| Category (form) | Cyber, Operational, Compliance, Strategic, Financial, Reputational, Third party (the table shows "Third Party") | Confirmed |
| Status (form) | Open, Reopened, Mitigating, Accepted, Closed. Table chips: OPEN (red), MITIGATING (amber), ACCEPTED (blue) | Confirmed |
| Treatment (form) | Accept, Mitigate, Transfer, Avoid. Descriptions seen: Mitigate "Reduce the risk by applying controls and treatment actions."; Accept "Consciously carry the risk within a governance decision." | Confirmed |
| Severity labels | Low (green), Medium (amber), High (orange). "Critical" appears only as a slider mark | Confirmed |
| Control effectiveness | Not assessed, Effective, Partially effective, Ineffective | Confirmed |
| Likelihood and impact number colours | 1 = light grey, 2 = slate, 3 = amber, 4 = orange, 5 = red | Confirmed (measured colours) |

## 8. Risk Scoring Model

| Rule | Evidence | Status |
|---|---|---|
| Likelihood 1–5 and impact 1–5 (range sliders, "Likelihood (1–5) *") | Edit form; the CSV text says "whole number from 1 to 5" | Confirmed |
| Score = Likelihood × Impact | 1×4=4, 2×3=6, 2×4=8, 3×5=15, default 3×3=9; displayed as "L3 × I5" | Confirmed |
| Score range 1–25 | Appetite sliders have min 1 and max 25 | Confirmed |
| Severity bands | Observed: 4 → Low; 6, 8, 9 and 12 → Medium; 15 → High. Slider marks read "1 Low · 8 Medium · 15 High · 20 Critical" | Partially verified. Exact cut-offs are not stated; Low ≤ 5, Medium 6–14, High 15–19, Critical ≥ 20 is Inferred |
| Residual risk | "Inherent risk reduced by mapped control effectiveness — recalculated automatically, never stored." With no controls, residual = inherent ("Residual equals inherent until controls are mapped."). The Edit form says "Residual as last saved…", which contradicts "never stored" | Confirmed (text); formula not verified |
| Appetite | Global threshold **12**. All 7 categories also **12** ("12 · Medium"). Per risk: "Appetite threshold" (blank = "use the category's threshold") | Confirmed |
| Breach | "When a risk's residual score exceeds this line it is marked BREACHED and requires an Accept or Treat decision." | Confirmed text; behaviour contradicts it (see §1) |
| Target | Target likelihood (—, 1–5), Target impact (—, 1–5), Target score (computed); "Target Score — Not set" | Confirmed |

## 9. Filters, Search and Table Behaviour

| Control | Expected | Observed | Result |
|---|---|---|---|
| Search `status = "OPEN"` | Filter | 2 rows (R-003, R-001); "2 matches"; "Download these 2" offered; `?q=` set | Confirmed |
| Search `breach_state = "breached"` | Filter | 0 rows plus the empty state | Confirmed |
| "How to search" | Help | Dialog listing the field, symbol and value grammar, examples, symbols (`:` `=` `!=` `in(…)` `> >= < <=` `between a..b` `has` `is empty/is set`), date keywords (overdue, today, last 30d, next 7d, this_quarter, expiring 30…) and combining rules ([15](screenshots/risks/15-how-to-search-dialog.jpg)) | Confirmed |
| Typing then pressing Enter with the suggestion list open | Run the search | First attempt: the text was not entered (focus issue). Second attempt worked after Escape then Enter | Partially verified |
| Priority Feed | Ranked view | Works, but includes an ACCEPTED risk | Confirmed (defect) |
| Group by | Group rows | Options read from the DOM; not changed | Not verified |
| Sorting | — | No sortable headers | Confirmed absent |
| Pagination | Pages | "1–4 of 4"; Previous/Next disabled | Confirmed |
| Row click | Open the risk | Navigates to `/risks/{id}` | Confirmed |
| Row ✓ / ↺ / ✕ | Close, Reopen, Delete | **Not clicked** (they change data) | Not verified |
| "Download these N" / Export CSV, PDF, HTML | Export | Menu opened: "CSV — Opens in Excel, Sheets and data tools", "PDF — For sharing and printing", "HTML — Opens in a browser, rows expand". No export run ([12](screenshots/risks/12-export-menu.jpg)) | Partially verified |

## 10. Risk Detail Views

Full-page view (`/risks/{id}`); R-001 and R-004 inspected ([03](screenshots/risks/03-detail-R-001-top-appetite-mismatch.jpg), [04](screenshots/risks/04-detail-R-001-ownership-classification-treatment.jpg), [05](screenshots/risks/05-detail-R-001-evidence-comments-timeline.jpg), [18](screenshots/risks/18-detail-R-004-accepted.jpg)).

1. **Header:** Back; Edit; **Close Risk** (orange) or **Reopen Risk** for accepted risks; **Delete** (red outline). Then the R-ID, title, "Created by Demo Admin on 11/3/2026", status chip, treatment chip, category, and Likelihood "3/5" and Impact "5/5" bars.
2. **Residual Risk (Computed):** Inherent "15 · High" with "L3 × I5" → "no controls mapped" → Residual "15 · High". Target Score "Not set"; Appetite "Within Appetite"; a "Risk Appetite Threshold" bar with marker 12 and the text "Residual: 15 · Within appetite" (the contradiction in §1).
3. **Mitigating Controls:** "+ Map Control" (not clicked) and "No controls mapped yet."
4. **Linked Incidents:** "View all incidents →" (a button) and "No incidents linked to this risk yet."
5. **Ownership:** Owner, Owner account, Handler, Department, Business Unit.
6. **Classification:** Category, Risk Type, Domain, Asset, Linked asset, Linked vendors, Source.
7. **Monitoring:** Status, Review Date, Last Updated ("11/3/2026, 3:54:19 AM"), Created By, Created, Appetite Threshold (12).
8. **Description**, then **Treatment** (chip plus description, "No mitigation plan recorded yet.").
9. **Evidence:** an upload area. "+ Upload" stays disabled until the fields are filled:
   - Evidence type: Policy / Procedure, Screenshot, Report, Log / System Extract, Approval / Sign-off, Certificate, Record / Register, Contract / Agreement
   - Sensitivity: Public / Internal (default) / Confidential / Restricted
   - As-of date *, Review / expiry date (optional)
   - Reviewer *: Maizah Kaleem, Nimra Khan
   - A checkbox: "I have removed or masked personal or secret data not needed as evidence."
   - Nothing was uploaded.
10. **Comments:** text box, "Post Comment" (disabled when empty), "No comments yet."
11. **Activity Timeline:** "Immutable audit trail of every change to this risk." Shows Created / Breach detected (by system) / Created (by nvector_demo). This is the same sequence on both risks (§1, item 3).
12. **Treatment procedures:** "No procedure links to this record yet."

## 11. Forms and Available Workflows

### New Risk and Edit Risk (the same 4-step dialog)
The dialog has steps **Identify → Assess → Treat → Monitor** and a **Live Risk Summary** panel on the right showing score, band, residual, appetite, treatment and owner. Footer note: "Only Title, Category, Owner, Likelihood, Impact, Treatment, Status are required…" ([06](screenshots/risks/06-edit-risk-step1-identify.jpg), [07](screenshots/risks/07-edit-risk-step3-treat-exceeds-appetite.jpg), [13](screenshots/risks/13-new-risk-form-defaults.jpg), [14](screenshots/risks/14-new-risk-validation-errors.jpg))

| Step | Fields (★ = required) |
|---|---|
| Identify | Title★ (placeholder "e.g. End-of-life PHP version"); Category★ (default Cyber); Linked asset (25 assets, "AST-2026-00xx · name (criticality)"; "Linking one sets this risk's impact from its criticality."); Owner★ (free text, "Accountable person or team"); Handler (Unassigned / Demo Admin · CISO / Maizah Kaleem · VIEWER / Nimra Khan · VIEWER; "Works the risk day to day."); Description. **More identification details:** Risk type, Domain, Source, Date identified, Department, Business unit (free text, no option list), Owner account (users) |
| Assess | Likelihood (1–5)★ and Impact (1–5)★ as range sliders (default 3 and 3). Hint: "Score the risk before controls. The inherent score updates live on the right." **More:** Control effectiveness, Assessment rationale |
| Treat | Treatment★ (Accept / Mitigate / Transfer / Avoid; default Mitigate); Status★ (Open / Reopened / Mitigating / Accepted / Closed); Mitigation plan ("Recommended. On an accepted risk, why nothing is being done is the plan."). **More:** Target likelihood, Target impact, Appetite threshold ("Leave blank to use the category's threshold."), Target score |
| Monitor | Review date, Next review, Target completion (date pickers), Key risk indicator, Tags |

**Validation (Confirmed):** pressing "Next →" with empty fields shows inline red errors "Title is required." and "Owner is required.", linked to their fields with `aria-describedby`. The step badge shows "!", focus moves to Title, and the form doesn't advance.

**Closing without saving (Confirmed):** the form closes on Cancel, Close (×) and Escape; nothing was saved.

**Not tested:** "Save Changes", and the create button on the last step.

### Other dialogs
- **Risk Appetite Settings** ([10](screenshots/risks/10-risk-appetite-settings-dialog.jpg)): 8 sliders (Global plus 7 categories), all at 12. "Save Thresholds" is disabled until something changes. Closed with Close.
- **Import Risks from CSV** ([11](screenshots/risks/11-import-csv-dialog.jpg)): the description lists the required columns (title, category, owner, likelihood, impact, treatment, status), says likelihood and impact must be whole numbers 1–5, and says "Nothing is written until you have seen what was read." Buttons: "Choose CSV file", "Download template". Nothing was uploaded. Escape closes it.
- **Row and detail actions** (Close, Reopen, Delete, Map Control, Upload, Post Comment): **not executed**. Whether they ask for confirmation is not verified; dialogs were stubbed to cancel and none appeared.

## 12. Relationships with Other NVector Modules

| Module | Relationship observed | Status |
|---|---|---|
| Asset Inventory | "Linked asset" picker (25 assets with criticality). It sets impact from criticality. "Linked asset criticality" is a Group by option | Confirmed (picker); effect Inferred |
| Controls Library | "Mitigating Controls" with "+ Map Control". Control effectiveness lowers the residual | Confirmed (UI); mapping not tested |
| Incidents | "Linked Incidents" with "View all incidents →"; "Raised from incident" grouping; incidents "may have raised the likelihood or triggered a residual recompute" | Confirmed (UI) |
| Vendors | "Linked vendors" field on the detail page; `GET /api/vendors/` loaded by the form | Confirmed |
| Users | Handler, Owner account, evidence Reviewer (Demo Admin, Maizah Kaleem, Nimra Khan) | Confirmed |
| Procedures | "Treatment procedures" section | Confirmed |
| Approvals | The Approvals module can choose Risk as a subject (R-001 … R-004 in its picker, per `APPROVALS_PRODUCTION_AUDIT.md`). The risk page shows no approvals section | Confirmed (one-way) |
| Audit and Compliance | The Priority Feed is "consumed by Audit and Compliance" | Confirmed (text) |
| Org Hierarchy, Org Structure, Access Governance | No links. Department and Business unit are free-text fields, not tied to org units or chart boxes | Confirmed (no link); free text Inferred from the missing option lists |
| Tasks | No task links or creation seen | Confirmed absent |

**Unique to Risks:** the risk register, likelihood × impact scoring, appetite thresholds and breach state, treatment decisions, the computed residual, and the Priority Feed.

## 13. Accessibility Findings

### Confirmed
| # | Issue |
|---|---|
| A1 | Rows open on mouse click only (`tabindex=-1`, no link or button), so a keyboard user can't open a risk. The row's Delete button *is* reachable |
| A2 | View tabs are plain `<button>` elements with no `tablist`, `tab` or `aria-selected` |
| A3 | The 8 Risk Appetite sliders all have `aria-label="Global (all categories)"` |
| A4 | Contrast failures: risk IDs `#94a3b8` 2.56:1 (12 px); likelihood "1" 2.56:1; search placeholder `#94a3b8` (about 2.6:1). Borderline passes: Medium and High badges 4.51–4.52:1, MITIGATING 4.51:1 |
| A5 | Row actions are glyph buttons (✓ ↺ ✕) labelled only by `title`. The accessibility tree reads them as "Close", "Reopen (withdraws the acceptance)" and "Delete", but the destructive ✕ is visually tiny and sits next to ✓ |
| A6 | Two `h1` elements; the actions column has an empty header |
| A7 | No skip link: keyboard focus goes through every sidebar item before reaching the page |
| A8 | Severity and status are given in text as well as colour (passes) |
| A9 | New Risk validation is accessible: `aria-invalid`, `aria-describedby` to the helper text, focus on the first error (passes) |

### Not verified or inferred
- **Focus visibility on row action buttons:** with real Tab presses there was no outline or box-shadow, only MUI's `focusVisible` class. A zoomed screenshot showed no clear ring. Recorded as a possible issue, not confirmed absent.
- **Focus return after the Edit dialog closes:** it was opened by script, so this is inconclusive.
- **Screen-reader output:** not tested.

## 14. Responsive Findings

**Not verified at 1440, 1280, 768 or 390.** The Chrome window is maximised. `resize_window` reported success, but the viewport stayed 2560 px wide.

**Inferred from the page's CSS:**
- **Columns:** Category is hidden below `sm`, Owner below `md` and Review below `lg`. Risk, L, I, Total, Status and actions always show.
- **Table:** sits in an `overflow-x-auto` wrapper (horizontal scroll, no card layout).
- **Header:** uses `sm:flex-row` (stacks on phones).
- **Detail page:** a single narrow centred column (about 540 px at desktop), so it likely adapts well.

## 15. Technical Findings

| Observation | Status |
|---|---|
| Register load: `GET /api/search/schema/`, `/api/risks/groups/`, `/api/risks/people/`, `/api/risks/`, `/api/risks/summary/` → 200 | Confirmed |
| Dialogs: `GET /api/risks/appetite/`, `/api/assets/`, `/api/vendors/`, `/api/tags/` → 200 | Confirmed |
| Shared: `GET /api/entitlements/` → **401** (console `[nvector:api] ✗ 401`), then `POST /api/token/refresh/` (the app's own sign-in refresh) → 200 | Confirmed |
| Header count shows "0 risks" during Priority Feed loading | Confirmed |
| Request methods during the audit: only GET, apart from the app's automatic token refresh | Confirmed |
| Response bodies | Not inspected |

## 16. Confirmed Issues and Recommendations

| # | Issue | Severity | Evidence | Recommendation |
|---|---|---|---|---|
| 1 | Breach and appetite contradict each other: 15 > 12 shown as "Within Appetite"; the Edit form says "Exceeds by 3"; breach search finds 0 | High | §1, [03](screenshots/risks/03-detail-R-001-top-appetite-mismatch.jpg), [07](screenshots/risks/07-edit-risk-step3-treat-exceeds-appetite.jpg), [16](screenshots/risks/16-search-breach-state-no-results.jpg) | Compute breach from one rule; show "Breached by 3" consistently on the detail page, the table and the Priority Feed |
| 2 | Priority Feed includes an ACCEPTED risk despite saying they're excluded; STATE blank | Medium | [09](screenshots/risks/09-priority-feed-includes-accepted.jpg) | Apply the exclusion; show breach state |
| 3 | Activity timelines show events that don't belong to the record (a breach on a Low risk, duplicate "Created" entries) | Medium | §10, [05](screenshots/risks/05-detail-R-001-evidence-comments-timeline.jpg) | Key the timeline to the record's identity; check for reused IDs |
| 4 | Keyboard users can't open a risk | High (accessibility) | A1 | Make the risk name a link to its detail page |
| 5 | Icon-only Delete and Close on every row | Medium | A5 | Move them into a labelled overflow menu and confirm deletion |
| 6 | Appetite sliders share one label | Medium | A3 | Label each with its category |
| 7 | Contrast failures (IDs, likelihood 1, placeholder) | Medium | A4 | Darken to at least 4.5:1 |
| 8 | "Residual … never stored" versus "Residual as last saved" | Low | §8 | Use one wording |
| 9 | No sorting; tabs lack tab semantics; two `h1`; no skip link | Low | A2, A6, A7 | Sortable headers, a real tablist, one `h1`, a skip link |
| 10 | "0 risks" flashes while loading | Low | [08](screenshots/risks/08-priority-feed-loading-zero-count.jpg) | Show a placeholder until loaded |
| 11 | No summary of the register (counts by band, breaches, overdue reviews) | Low (UX) | §5 | Add a compact overview |

## 17. Not Verified / Inspection Limitations

- **Not executed:** Close, Reopen, Delete, Save Changes, create, Map Control, evidence Upload, Post Comment, Save Thresholds, and file exports or "Download these N". All write data or download files.
- **Group by:** not changed, in case it saves a preference.
- **Detail pages:** only R-001 and R-004 were opened.
- **Exact severity band boundaries** and the residual formula with controls are not verified.
- **Responsive layouts:** the window would not resize.
- **Screen readers:** not tested.
- **Screenshot timeouts:** capture timed out a few times after typing or with popups open; it recovered after clicking an empty area.

## 18. Evidence and Screenshot Index

All in `docs/audits/screenshots/risks/`:

| File | Shows |
|---|---|
| `01-initial-load-spinner.jpg` | Full-page loading spinner |
| `02-risk-register-full-page.jpg` | Register: header actions, search, tabs, Group by, 4 rows |
| `03-detail-R-001-top-appetite-mismatch.jpg` | R-001 header and residual card: 15 versus 12 shown as "Within Appetite" |
| `04-detail-R-001-ownership-classification-treatment.jpg` | Ownership, classification, monitoring, description, treatment |
| `05-detail-R-001-evidence-comments-timeline.jpg` | Evidence form, comments, activity timeline, treatment procedures |
| `06-edit-risk-step1-identify.jpg` | Edit Risk, step 1, with the live summary |
| `07-edit-risk-step3-treat-exceeds-appetite.jpg` | Edit Risk, Treat step: "Appetite (≤ 12) Exceeds by 3" |
| `08-priority-feed-loading-zero-count.jpg` | Priority Feed loading with the header showing "0 risks" |
| `09-priority-feed-includes-accepted.jpg` | Priority Feed ranking that includes R-004 (accepted) |
| `10-risk-appetite-settings-dialog.jpg` | Risk Appetite Settings: 8 sliders at 12 |
| `11-import-csv-dialog.jpg` | Import Risks from CSV dialog |
| `12-export-menu.jpg` | Export menu: CSV, PDF, HTML |
| `13-new-risk-form-defaults.jpg` | New Risk defaults (Cyber, 3×3 = 9 Medium) |
| `14-new-risk-validation-errors.jpg` | Inline validation for Title and Owner |
| `15-how-to-search-dialog.jpg` | Search grammar help |
| `16-search-breach-state-no-results.jpg` | `breach_state = "breached"` → 0 results, empty state |
| `17-search-status-open-two-results.jpg` | `status = "OPEN"` → 2 results with "Download these 2" |
| `18-detail-R-004-accepted.jpg` | R-004 detail (ACCEPTED, Reopen Risk) |

No responsive screenshots exist, because the viewport could not be resized.

## 19. Production Safety Confirmation

- **Nothing created, edited, closed, reopened, deleted, imported or uploaded.** No comment posted, no threshold saved, no control mapped.
- **Forms closed without saving:** New Risk, Edit Risk, Risk Appetite and Import CSV were each closed with Cancel, Close or Escape.
- **Only client-side validation triggered:** the New Risk "Next →" step button shows validation and changes step only.
- **No exports or downloads** were run.
- **Requests:** apart from the app's automatic `POST /api/token/refresh/` (session refresh), every request observed was a GET.
- **Dialog stubs:** `window.prompt`, `confirm` and `alert` were replaced in the inspected tab with stubs that always cancel; no dialog was triggered.
- **The audit tab was closed** afterwards.
- **Local repository:** only this report and the screenshot folder were added. No source code was changed, and nothing was committed, pushed or deployed.
