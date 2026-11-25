# NVector — Production Structure Page Audit (Read-Only)

- **Page:** `https://app.nvector.io/admin/structure`
- **Audit date:** 25 November 2026
- **Method:** Claude in Chrome, using the user's existing signed-in session (role badge "CISO", account "Demo Admin"). Read-only inspection: DOM queries, visible text, the network and console logs, and screenshots.
- **Repository changes:** this report and the screenshots in `docs/audits/screenshots/structure/` only.

Finding labels: **Confirmed** (directly observed or tested) · **Inferred** (strongly suggested by evidence, not verified) · **Not verified** (could not be inspected safely or technically).

---

## 1. Executive Summary

`/admin/structure` is the **"Org structure"** page (Confirmed). It is not a third org chart and not a technical or system inventory. It is a **one-time migration tool**:

- **Today:** access in NVector follows the legacy *departments, business units and teams*.
- **The plan:** to make access follow the **Organisation Hierarchy (org chart)** instead.
- **This page:** lists every legacy department, business unit and team. The admin **pairs each one with a matching org-chart box** (Department → Department box, business unit → Division box, Team → Team box), saves the pairs, and then runs **"Switch over…"** to move access onto the org chart.

The page's own wording (Confirmed): "The org chart is the one structure access follows: departments, divisions, teams and posts." and "Until you switch over, access keeps following departments and teams exactly as now."

**Production state (Confirmed):**
- **4 legacy teams to pair:** GRC Core, Infrastructure, Security Operations, Third-Party Risk. There are no departments or business units.
- **0 paired:** "4 still to pair".
- **"Switch over…" is disabled.**
- **Every team's "Chart box" dropdown offers only "Not paired",** because the production org chart contains no Team boxes; all 34 boxes are Positions. Each row therefore shows **"Needs a team box"**.

The switch-over cannot progress until Team boxes are added on the Organisation Hierarchy page.

**Most important findings:**
1. **The workflow is blocked with no in-page way forward (Confirmed).** All four dropdowns are empty, and the only guidance is the small line "Add any missing boxes on the org chart first".
2. **"Save pairs" is enabled with nothing paired (Confirmed).** Its effect when there are no pairs is not known; it was not clicked.
3. **"Switch over…" is an irreversible-sounding, organisation-wide access change** behind one button (Inferred: the dialog it opens was not visible because the button is disabled).
4. **Naming is inconsistent across the three related pages (Confirmed).** The sidebar says "Org Structure", the page title "Org structure", Access Governance links to it as "Org structure and grants →" (the page has no grants), and Org Hierarchy links to it as "Switch-over".
5. **Accessibility:**
   - "Save pairs" text measures **3.20:1**, below the 4.5:1 minimum (Confirmed).
   - The pairing table has an unlabelled fourth column (Confirmed).
   - There are two `h1` elements (Confirmed).
   - No focus style could be seen; this is a possible concern, not verified.

## 2. Page Identity and Purpose

| Item | Value | Status |
|---|---|---|
| URL result | Loads `/admin/structure` with no redirect. A full-page spinner shows first ([01](screenshots/structure/01-initial-load-spinner.jpg)) | Confirmed |
| Browser tab title | "Org structure · NVector" | Confirmed |
| Headings | `h1` "NVector" (top bar), `h1` "Org structure" (page) | Confirmed |
| Page subtitle | "The org chart is the one structure access follows: departments, divisions, teams and posts." | Confirmed |
| Section heading | "Switch access over to the org chart" | Confirmed |
| Section description | "Pair every department with a Department box, every business unit with a Division box and every team with a Team box. Until you switch over, access keeps following departments and teams exactly as now. Add any missing boxes on the org chart first." ("org chart" links to `/admin/org-chart`) | Confirmed |
| Primary entities | Legacy access groups (Type + Name) and org-chart boxes (the "Chart box") | Confirmed |
| Kind of structure | Organisational structure used for **access control**, not technical or system structure | Confirmed (from the copy) |

## 3. Navigation and Module Context

- **Sidebar:** ADMINISTRATION → Users, Teams, Org Hierarchy, Roles & Permissions, Access Governance, **Org Structure** (`/admin/structure`, marked as current). (Confirmed)
- **Breadcrumbs:** none. (Confirmed)
- **Pages that link here (Confirmed):**
  - Organisation Hierarchy (`/admin/org-chart`): the banner reads "Access still follows departments and teams. Pair them with boxes on this chart to switch over." and the link "Switch-over" points to `/admin/structure` ([05](screenshots/structure/05-related-org-hierarchy-switch-over-banner.jpg)).
  - Access Governance (`/admin/governance`): the header link "Org structure and grants →" points to `/admin/structure` ([06](screenshots/structure/06-related-access-governance-link.jpg)).
- **Links out from this page:** only "org chart" → `/admin/org-chart`. (Confirmed)
- **Source of the 4 teams:** they match the Teams module (`/admin/teams`, "4 teams"): GRC Core (8 members), Infrastructure (9), Security Operations (7), Third-Party Risk (8), each with "Lead: Demo Admin". (Confirmed)

## 4. Page Structure and Sections

There is one card below the page header ([02](screenshots/structure/02-org-structure-full-page-1440plus.jpg), [03](screenshots/structure/03-pairing-table-detail.png)):

| Part | Contents | Status |
|---|---|---|
| Card heading and description | As in §2 | Confirmed |
| Pairing table | `<table>` with column headers TYPE, NAME, CHART BOX and an **empty 4th header** (all `scope="col"`). 4 body rows. No caption | Confirmed |
| Row | Type ("Team"), Name (bold), a "Chart box" dropdown (native `<select>` styled by MUI, about 617×37 px), and a status ("Needs a team box", amber text) | Confirmed |
| Action row | "Save pairs" (outlined button, enabled), "Switch over…" (filled button, **disabled**, tooltip "4 still to pair"), and the counter "4 still to pair" (amber) | Confirmed |
| Search, filters, sorting, pagination, tabs | None | Confirmed |
| Empty, loading and error states | A full-page spinner while loading. No empty state for "nothing to pair" or "already switched over" was observable | Confirmed / Not verified |

## 5. Production Data Inventory

| Type | Name | Chart box (current) | Options available | Status |
|---|---|---|---|---|
| Team | GRC Core | Not paired | "Not paired" only | Needs a team box |
| Team | Infrastructure | Not paired | "Not paired" only | Needs a team box |
| Team | Security Operations | Not paired | "Not paired" only | Needs a team box |
| Team | Third-Party Risk | Not paired | "Not paired" only | Needs a team box |

- **Totals:** 4 rows, 0 paired, counter "4 still to pair". (Confirmed)
- **Department and business-unit rows:** none present. (Confirmed)
- **Why the dropdowns are empty:** the production org chart has 34 boxes, all of type Position, and the dropdown appears to offer only boxes of the matching type (Team). This matches the observation, and the earlier org-chart audit recorded 34 Position boxes. (Inferred)
- **Mismatch:** Org Hierarchy's subtitle says "34 teams and positions" while every box is a Position. (Confirmed)

## 6. Controls and Interaction Behaviour

| Control | Expected purpose | Observed behaviour | Result |
|---|---|---|---|
| "Chart box for GRC Core" dropdown | Choose the org-chart box to pair with | Opened with a click: a native list with a single option, "Not paired". Closed with Escape/an outside click; the value stayed `""` | Confirmed (tested, no change) |
| The other three dropdowns | Same | Options read from the DOM: each has only "Not paired". Not opened visually | Confirmed (DOM) |
| "Save pairs" | Save the chosen pairings | Enabled while nothing is paired. Its click handler calls code that could not be inspected. **Not clicked** (it would write) | Not verified |
| "Switch over…" | Move access from departments and teams to the org chart | Disabled; tooltip "4 still to pair". The "…" suggests a confirmation dialog | Inferred; not verified |
| "org chart" link | Go to Org Hierarchy to add boxes | `href="/admin/org-chart"` | Confirmed (href) |
| "Needs a team box" | Per-row status | Static text | Confirmed |

**Keyboard (Confirmed):** Tab order is the "org chart" link → the four dropdowns → "Save pairs". The disabled "Switch over…" is skipped.

## 7. Forms and Available Workflows

**The pairing workflow (Confirmed copy; steps 3–5 Inferred):**
1. Add the missing Department, Division or Team boxes on the Organisation Hierarchy page.
2. Return here; each legacy group's dropdown then offers the boxes of the matching type.
3. Choose a box for every row, then "Save pairs".
4. When nothing is "still to pair", "Switch over…" becomes enabled.
5. Switch over, after which access follows the org chart.

**What happens to existing role grants, and whether it can be undone:** Not verified; nothing on the page explains this.

**Not present:** creating, editing or deleting legacy teams here; adding org-chart boxes from here; import or export; history. (Confirmed absent)

**Not verified (not executed):** the "Save pairs" request and its result; the "Switch over…" confirmation, its wording and its effect.

## 8. Relationship to Organisation Hierarchy

| Aspect | Organisation Hierarchy (`/admin/org-chart`) | Org Structure (`/admin/structure`) |
|---|---|---|
| Purpose | Build and maintain the reporting chart (boxes of type Unit, Division, Department, Team, Position) | Map legacy access groups onto chart boxes, then switch access onto the chart |
| Data owned | Chart boxes and their parent links | Pairings: legacy group → chart box. Possibly the switch-over status (`/api/rbac/structure/status/`) (Inferred) |
| Data read | — | Chart boxes of the matching type (fills the dropdowns) (Inferred) |
| Link between them | Banner and "Switch-over" link to Structure | "org chart" link back |

The two pages are **complementary, not duplicates** (Confirmed by the copy on both). The org chart holds the structure; this page connects legacy access groups to it.

## 9. Relationship to Access Governance

| Aspect | Access Governance (`/admin/governance`) | Org Structure (`/admin/structure`) |
|---|---|---|
| Purpose | Organisation units (scopes), Segregation of Duties rules, access reviews, access audit trail | A one-time move of access from departments and teams onto the org chart |
| Shared concepts | "Organisation units: departments, business units and asset groups" that roles are scoped to (0 in production) | The same nouns (departments, business units, teams) are the legacy groups being paired |
| Link between them | "Org structure and grants →" | None back |

**Overlap and ambiguity:**
- **Unclear relationship (Inferred).** Access Governance's "Organisation units" and the "departments, business units and teams" here both describe access scoping. Whether Access Governance units are among the legacy groups listed here, or will be replaced after switch-over, is not explained anywhere. Production has 0 units and the Structure page lists only teams, so this could not be checked.
- **Link label promises content that isn't there (Confirmed).** "Org structure and grants" suggests role grants are managed on this page; none are.

### Responsibility comparison

| Responsibility | Org Hierarchy | Access Governance | Org Structure |
|---|---|---|---|
| Define who reports to whom | ✔ | — | — |
| Define access scopes (units) | — | ✔ | — |
| SoD rules, reviews, audit trail | — | ✔ | — |
| Map legacy departments and teams to chart boxes | — | — | ✔ |
| Switch access to follow the org chart | — | — | ✔ (gated) |
| Manage the legacy teams themselves | — | — | — (Teams page) |

## 10. Accessibility Findings

### Confirmed
| # | Issue | Evidence |
|---|---|---|
| A1 | "Save pairs" button text is teal `rgb(16,163,127)` on white, **3.20:1** at 14 px, below the 4.5:1 minimum | Measured in the DOM |
| A2 | The pairing table's 4th column header is empty and has no accessible name; there is no `<caption>` | DOM |
| A3 | Two `h1` elements: "NVector" in the top bar and "Org structure" | DOM |
| A4 | The reason a row is blocked ("Needs a team box") is not linked to its dropdown (no `aria-describedby`) | DOM |
| A5 | Small 12 px secondary text sits right at the minimum: subtitle 4.55:1, card description 4.76:1, table headers 4.55:1; amber status and counter 5.02:1 | Measured (passes AA) |

### Passing (Confirmed)
- Each dropdown has an accessible name ("Chart box for <team>").
- The disabled "Switch over…" is excluded from the Tab order and its tooltip explains why.
- Status is given in words, not colour alone.

### Possible concerns (Not verified)
- **Focus indicator:**
  - With focus set by script: the dropdowns showed no outline or box-shadow (a focus border on the MUI wrapper may exist), and "Save pairs" showed none either (MUI applies its focus style only for keyboard focus).
  - With real Tab presses: the screenshot tool timed out while a native dropdown was focused, so the focus appearance could not be captured.
- **Screen-reader output:** not tested.

## 11. Responsive Findings

**Not verified at 1440, 1280, 768 or 390.** The Chrome window is maximised. `resize_window` reported success, but the viewport stayed 2560 px wide; this is the same limitation as the Governance audit.

**Inferred from the page's CSS classes and measurements:**
- **Responsive rules:** the page uses only `sm:` utilities (`sm:flex-row`, `sm:items-center`, `sm:justify-between`, `sm:text-2xl`). Below the `lg` breakpoint the sidebar becomes an off-canvas drawer.
- **Table:** sits inside an `overflow-x-auto` wrapper. At 390 px it would scroll sideways rather than turn into cards. The dropdown column takes about 29% of the width.
- **Action row:** uses `flex-wrap`, so the buttons and the counter would wrap rather than overflow.

## 12. Technical Findings

| Observation | Status |
|---|---|
| API calls on load: `GET /api/rbac/structure/status/` → 200 and `GET /api/rbac/structure/mapping/` → 200 | Confirmed |
| Shared app calls: `GET /api/entitlements/` → **401**, then `POST /api/token/refresh/` → 200 (the app refreshing its own sign-in, not a data write), then `GET /api/entitlements/` → 200, plus `auth/me`, `auth/onboarding` and `notifications` → 200 | Confirmed |
| Console: `[nvector:api] ✗ 401 GET …/api/entitlements/` (error) and `[nvector:boot] Diagnostics ready…` (info) | Confirmed |
| Load timing: DOMContentLoaded at about 79 ms, then a spinner until data arrives | Confirmed |
| Response bodies of `structure/status` and `structure/mapping` | Not verified (not inspected, to avoid handling the session's credentials) |
| No requests after load other than these GETs; no failed requests apart from the first 401 | Confirmed |

## 13. Confirmed Issues and Recommendations

| # | Issue | Severity | Evidence | Impact | Recommendation |
|---|---|---|---|---|---|
| 1 | Workflow is blocked: every dropdown offers only "Not paired", and the only guidance is one line of small text | High | §5, [03](screenshots/structure/03-pairing-table-detail.png) | Admins can't complete the migration and aren't told what to do | Show a blocking-state message per row and overall ("No Team boxes exist on the org chart yet"), with a direct "Add a Team box for GRC Core" action that opens the chart's Add form pre-filled |
| 2 | "Save pairs" is enabled with nothing to save | Medium | §6 | Unclear result; risk of saving an empty mapping | Disable it until something changes, or show "Nothing to save" |
| 3 | The Switch-over consequences are undocumented on the page | High | §7 | An organisation-wide access change with no explanation of its effect on existing grants or whether it can be undone | Before enabling, show a summary: groups → boxes, affected users and grants, whether it can be undone, and an explicit confirmation |
| 4 | Inconsistent names: "Org Structure" (sidebar), "Org structure", "Org structure and grants", "Switch-over" | Medium | §3 | Users can't tell it's the same page, or what "grants" refers to | One name, e.g. "Access switch-over", used in all links |
| 5 | The relationship between Access Governance "Organisation units" and these legacy groups is unexplained | Medium | §9 | Admins may scope roles to units that will be superseded | State the relationship on both pages |
| 6 | "Save pairs" contrast 3.20:1 | Medium | A1 | Hard to read for low-vision users | Darken the teal for text (or use the filled style) |
| 7 | Empty 4th table header; no caption | Low | A2 | Screen readers announce an unnamed column | Name the column "Status" and add a caption |
| 8 | Two `h1` elements | Low | A3 | Confusing heading outline | One `h1` per page |
| 9 | Org Hierarchy subtitle says "34 teams and positions" when all boxes are Positions | Low | §5 | Misleading count | Count by type |

## 14. Not Verified / Inspection Limitations

- **Not clicked**, because they would modify production or their effect is unknown:
  - "Save pairs" (its request, payload and result)
  - "Switch over…" (disabled; the confirmation flow was not observable)
- **States not observable** with the production data:
  - the dropdown options once Team, Department or Division boxes exist
  - Department and business-unit rows
  - the after-switch-over state
- **API response bodies** were not inspected.
- **Responsive layouts** at the four requested widths: the window would not resize.
- **Focus appearance:** the screenshot tool timed out while a native dropdown was focused or open; the browser recovered after clicking an empty area.
- **Screen-reader behaviour** was not tested.

## 15. Evidence and Screenshot Index

All in `docs/audits/screenshots/structure/`:

| File | Shows |
|---|---|
| `01-initial-load-spinner.jpg` | Full-page loading spinner on first load |
| `02-org-structure-full-page-1440plus.jpg` | Full page at the maximised 2560 px viewport |
| `03-pairing-table-detail.png` | Close-up of the pairing table, the actions and the counter |
| `04-state-after-dropdown-inspection-unchanged.jpg` | The page after the dropdown inspection; every value still "Not paired" |
| `05-related-org-hierarchy-switch-over-banner.jpg` | Org Hierarchy banner and "Switch-over" link (34 Position boxes) |
| `06-related-access-governance-link.jpg` | Access Governance with the "Org structure and grants →" link |

No responsive screenshots exist, because the viewport could not be resized.

## 16. Production Safety Confirmation

- **No data or configuration changed.** No pairing was saved, "Switch over…" was not clicked, and no team, box, unit, rule or setting was changed.
- **The one dropdown opened was closed without a selection.** All four values were re-read as `""` ("Not paired") afterwards.
- **No form submitted; no import, export or upload.**
- **Requests:** apart from the app's own automatic sign-in refresh (`POST /api/token/refresh/`, part of loading any page), only GET requests were made. The final network check on the Structure page showed just `GET structure/status` and `GET structure/mapping`.
- **Before interacting,** `window.prompt`, `confirm` and `alert` were replaced in the inspected tab with stubs that always cancel; no dialog was triggered.
- **The audit tab was closed** afterwards.
- **Local repository:** only this report and the `docs/audits/screenshots/structure/` folder were added. No application source changed during this audit, and nothing was committed, pushed or deployed.
