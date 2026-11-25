# NVector — Production Governance Page Audit (Read-Only)

- **Page audited:** `https://app.nvector.io/admin/governance`
- **Audit date:** 25 November 2026
- **Method:** Claude in Chrome, driving the user's existing signed-in Chrome session
- **Repository changes:** this report and the screenshots in `docs/audits/screenshots/governance/`. No application source was touched, and nothing was committed, pushed or deployed.

Evidence labels used throughout:

| Label | Meaning |
|---|---|
| **Verified** | Directly observed in the browser |
| **Partially verified** | Only some aspects could be inspected |
| **Inferred** | Suggested by the visible UI, DOM classes or request patterns, but not confirmed |
| **Not tested** | Unsafe or unavailable to inspect |

---

## 1. Executive Summary

The route `/admin/governance` is not a general "governance" module. It is **Access governance** (Verified): the place where an administrator controls *who can do what*. It is organised as four tabs:

| Tab | What it does | Production state |
|---|---|---|
| **Organisation units** | Defines departments, business units and asset groups that role grants can be *scoped* to. | Empty. Create dialog available. |
| **Segregation of Duties** | A catalogue of 8 permission-conflict rules (SOD-01 to SOD-08). Each has a Block or Warn severity and an on/off switch. | 8 rules, all enabled, all "Shipped". |
| **Access reviews** | Recertification campaigns in which managers confirm each person still needs their access. | Empty. "+ Launch campaign" available. |
| **Access audit trail** | A history of access changes (role assigned or revoked, password reset forced, user created, deactivated or reactivated), each with a "Why" reason. | 17 rows. Has a filter and a "Verify tamper-evidence" action. |

The page works and loads quickly, but it is visually and structurally thin:

- **There is no summary.** The page gives no overview of active rules, open reviews or recent changes.
- **The tabs are not real tabs.** They have no tab semantics, and the selected tab is lost on reload or when sharing a link.
- **The highest-impact workflow uses a native browser `prompt()`.** "+ Launch campaign" asks only "Campaign name:", with no scope, reviewers, due date or confirmation. During this audit, that native dialog froze the browser automation (see §14).
- **The SoD rule switches are unsafe as designed.** Each is a one-click switch with no confirmation, and it does not tell screen readers whether it is on or off.
- **The audit trail is a plain, unsortable, unpaginated list** capped at 200 records. Its filtered empty state wrongly says no changes were ever recorded.
- **Timestamps and rule codes fail text contrast** at 2.56:1.

## 2. Audit Scope and Safety

| Action | Done? | Notes |
|---|---|---|
| Navigated to the page and its 4 tabs | Yes | |
| Opened the "New organisation unit" dialog | Yes | Typed a temporary name to observe validation, cleared it, then **Cancelled**. Nothing was created. |
| "+ Launch campaign" | Clicked twice — see note below | Neither click launched anything. |
| Toggled the "Blocked self-elevation attempts only" filter | Yes | A client-side view filter. Turned back off. |
| SoD rule switches ("Disable SOD-0x") | **No** | They would change production enforcement. |
| "Export rules" | **No** | Would download a file. Its output format is not verified. |
| "Verify tamper-evidence" | **No** | Its handler calls code that could not be inspected, and it may write a verification event. Not tested. |
| "Org structure and grants →" link | Not followed | Points to `/admin/structure`, which is outside scope. |

**What happened with "+ Launch campaign":**

1. **First click.** Its React click handler was inspected first: 66 characters, with no visible API call. Clicking it opened a native browser `prompt()`, which blocked the tab and stopped automation. The user closed the tab. Nothing was submitted.
2. **Confirming no write occurred.** After reopening the page, the Access reviews tab still showed "No access reviews yet". The newest audit-trail row was dated 22/11/2026, before this audit.
3. **Second click.** Before clicking again, `window.prompt`, `confirm` and `alert` were replaced *in that tab only* with stubs that record the message and always answer **Cancel**. The second click recorded `prompt("Campaign name:", "Access review 2026")`, the stub cancelled, and nothing was launched.

**Network traffic:** every request observed after tracking started was a `GET`. No POST, PUT, PATCH or DELETE was issued.

**Privacy:**
- Target usernames in the audit trail are blurred in screenshot 07 using CSS injected into the inspected tab only.
- The report does not reproduce usernames or reasons beyond generic examples.
- The acting account shown is "Demo Admin".

## 3. Production Environment and User Role

| Item | Observation | Status |
|---|---|---|
| Browser tab title | "Access Governance · NVector" | Verified |
| Signed-in user | Avatar "DA" (Demo Admin); the audit-trail actor is "Demo Admin" | Verified |
| Role | The sidebar footer badge reads "CISO" | Verified |
| Entitlements | `GET /api/entitlements/` returns **401** on every load, yet the page renders fully | Verified (the impact is unknown) |
| Window | Maximised Chrome window, 2560 × 1305 CSS px, DPR 1 | Verified |

## 4. Page Overview

| Element | Content | Status |
|---|---|---|
| Top bar | "NVector" (marked up as an `h1`), notifications bell "Notifications (2 unread)", account avatar | Verified |
| Heading | `h1` "Access governance" | Verified |
| Subtitle | "Scope targets, duty conflicts, recertification and the change history" | Verified |
| Page-level link | "Org structure and grants →", pointing to `/admin/structure`, at the top right | Verified |
| Tabs | Organisation units (default), Segregation of Duties, Access reviews, Access audit trail | Verified |
| Loading state | Four grey skeleton bars, then the content. A thin teal progress bar at the top runs on tab change. | Verified — [01](screenshots/governance/01-initial-load-skeleton.jpg) |
| Banners and alerts | None | Verified |
| Summary statistics | None | Verified |

The URL never changes with the selected tab (it stays `/admin/governance` with no query string). A reload always returns to "Organisation units" (Verified).

## 5. Navigation and Information Architecture

- **Sidebar location:** under **ADMINISTRATION**, as "Access Governance". It sits between "Roles & Permissions" and "Org Structure", and is highlighted when active (Verified).
- **Naming mismatch:** the route is `/admin/governance`, but the sidebar *also* has a separate **GOVERNANCE** group (Policies, Policy Library, Procedures, Tasks, Approvals, Reports, Audit Trail). "Governance" in the URL is therefore ambiguous with that group. The page itself is about access control, not policy governance.
- **Related pages:** access is split across Users, Teams, Org Hierarchy, Roles & Permissions, Access Governance and Org Structure. The page links only to Org Structure. It does not link to Roles & Permissions or Users, even though SoD rules reference permissions and the audit trail references users (Verified: no such links).
- **Breadcrumbs:** none (Verified).
- **Two org-unit concepts:** "Organisation units" here (Kind: Department, Business Unit or Asset Group) overlaps with Org Hierarchy boxes and Org Structure. The Org Hierarchy page's banner says "Access still follows departments and teams", so users have three places that describe the organisation (Inferred from earlier audits and this page).

## 6. Complete Page Structure

### 6.1 Tab bar (Verified)
- Four `<button>` elements in a `div` with a bottom border. The active tab has a teal underline and teal text; inactive tabs are slate-500.
- There is no `role="tablist"`, `role="tab"`, `aria-selected` or `aria-controls`.
- The tab row is 595 CSS px wide and its buttons can shrink and wrap.

### 6.2 Organisation units tab (Verified) — [02](screenshots/governance/02-org-units-tab-empty-state.jpg)
- **Displays:** a toolbar with **"+ New unit"** (primary, teal, right-aligned) and an empty state: building emoji 🏢, "No organisation units", "Departments, business units and asset groups are what roles get scoped to."
- **Actions:** "+ New unit" opens a modal (§9.1).
- **Not observable:** the list, card or table layout for populated units, and per-unit actions such as edit, delete or scope. There is no data, and creating a unit to find out was out of bounds.
- **Problems:**
  - The empty state does not explain *why* you would create a unit or what happens next.
  - The emoji icon is inconsistent with the line icons used elsewhere.

### 6.3 Segregation of Duties tab (Verified) — [05](screenshots/governance/05-sod-rules-tab.jpg)
- **Toolbar:** "Export rules" (ghost button with a download icon, right-aligned). Not clicked.
- **Rule cards:** 8 full-width cards stacked vertically. Each contains:
  - the code (`SOD-01` … `SOD-08`, small grey text)
  - the rule name (bold)
  - a severity badge: **Block** (red) or **Warn** (amber)
  - a status badge: **Shipped** (grey)
  - a one-line description
  - two permission chips in monospace (e.g. `risk.approve_treatment` and `risk.create`)
  - a switch on the right, labelled "Disable SOD-0x"

The rules as observed:

| Code | Rule | Severity | Conflicting permissions |
|---|---|---|---|
| SOD-01 | Create and approve the same risk | Block | risk.approve_treatment + risk.create |
| SOD-02 | Author and publish the same policy | Block | policies.create + policies.publish |
| SOD-03 | Edit and approve the same live policy | Block | policies.approve + policies.edit_published |
| SOD-04 | Create users and grant admin roles | Block | users.assign_role_admin_level + users.create |
| SOD-05 | Audit visibility combined with control over access itself | Warn | admin.roles.edit + audit.export |
| SOD-06 | Vulnerability risk acceptance at operational level | Warn | vuln.accept_risk + vuln.edit |
| SOD-07 | Handle and delete the same incident | Warn | incidents.delete + incidents.edit |
| SOD-08 | Score and accept the same risk | Block | risk.accept_risk + risk.assess |

- **Interaction:** the cards themselves are not clickable (cursor `auto`), and there is no detail view.
- **The switch is the only control on each card.** Its effect on production enforcement is immediate as far as the UI shows, with no confirmation affordance visible. Not tested.
- **Data source:** switching to this tab issued **no network request**, so the catalogue is probably bundled in the client. The switch state may still come from or post to the API (Inferred).
- **Problems:**
  - **No overview.** There is no count of Block versus Warn rules, nothing showing how many are disabled, and no violation counts showing which users currently hold both conflicting permissions.
  - **"Shipped" is unexplained.** It appears on every rule, which suggests a built-in versus custom distinction, but its meaning is never stated.
  - **SOD-03's description restates its title.** "Editing and approving the same live policy." adds nothing.
  - **No create, edit or custom-rule workflow** is visible.
  - **Raw permission keys only.** The chips show developer keys with no human-readable names.

### 6.4 Access reviews tab (Verified) — [06](screenshots/governance/06-access-reviews-tab-empty-state.jpg)
- **Displays:** **"+ Launch campaign"** (primary) and an empty state: "No access reviews yet" / "Launch a campaign so managers confirm each person still needs their access."
- **"+ Launch campaign"** opens a **native browser prompt**, "Campaign name:", defaulting to "Access review 2026" (Verified via stub). It has no other fields.
- **Not observable:** the campaign list, campaign detail, the reviewer decision UI, progress and due dates. There is no data.

### 6.5 Access audit trail tab (Verified) — [07](screenshots/governance/07-access-audit-trail-table-redacted.jpg), [08](screenshots/governance/08-audit-trail-blocked-filter-misleading-empty.jpg)
- **Toolbar:**
  - a checkbox, "Blocked self-elevation attempts only"
  - a text button, "Verify tamper-evidence" (right-aligned, not tested)
- **Table:**
  - Columns: **WHEN** (dd/mm/yyyy, hh:mm:ss), **WHO**, **ACTION**, **TARGET** (username), **WHY**, plus an empty, unlabelled sixth header.
  - 17 rows, newest first. Each row is 45 px tall.
- **Action values seen:** Role assigned, Assignment revoked, Password reset forced, User created, User deactivated, User reactivated.
- **Filter behaviour:**
  - Checking the filter shows an empty state: "No access changes recorded yet". That message is **misleading**: changes *are* recorded, none match the filter.
  - There is no "clear filter" action in the empty state.
- **Not available:** sorting, search, date range, pagination or export. Rows are not clickable and there is no row detail. The table sits in an `overflow-x-auto` wrapper.
- **Data quality:** many "Why" reasons are one or two meaningless characters ("gf", "rt", "t", "s"). This suggests the reason field is required but has no minimum quality (Inferred).

## 7. Data Model and Visible Fields

| Record | Field | Where shown | Editable here? | Required? | Visual treatment |
|---|---|---|---|---|---|
| **Organisation unit** | Kind (Department / Business Unit / Asset Group; default Department) | Create dialog | Yes (create) | Has default | Select |
| | Name | Create dialog | Yes | **Yes** (`required`, asterisk) | Text, placeholder "e.g. IT Security" |
| | Parent | Create dialog | Yes | No ("Parent (optional)") | Select; only "None" while no units exist |
| | Hierarchy semantics | Helper text | — | — | "A scope on a parent covers everything beneath it." |
| **SoD rule** | Code, name, description | Card | No | — | Grey code, bold name, muted text |
| | Severity (Block / Warn) | Card | No (not seen) | — | Colour badge **plus text** |
| | Status ("Shipped") | Card | No | — | Grey badge |
| | Conflicting permissions (2) | Card | No | — | Monospace chips |
| | Enabled | Card | Yes, by switch | — | Teal switch; state only implied by the "Disable …" label |
| **Access review campaign** | Name | Native prompt | Yes (create) | Unclear | Default "Access review 2026" |
| | Anything else | — | — | — | Not observable (no data) |
| **Access audit event** | When, Who, Action, Target, Why | Table | No | — | Plain text; no badges or icons |
| | Blocked self-elevation flag | Filter only | — | — | No visual marker in rows (Inferred) |
| | Tamper-evidence (hash chain) | "Verify" action | — | — | Not tested |

API endpoints observed (all `GET 200` unless noted):
- `api.nvector.io/api/rbac/org-units/`
- `/api/rbac/access-reviews/`
- `/api/rbac/audit/?limit=200`
- `/api/entitlements/` returns **401**

## 8. Available Actions and Workflows

| Workflow | Entry point | Status | Notes |
|---|---|---|---|
| Create organisation unit | "+ New unit" | Partially verified (form only) | MUI modal; not submitted |
| View, edit or delete org units | — | Not observable | No data |
| Enable or disable an SoD rule | Switch on each card | **Not tested** (write) | Labelled "Disable SOD-0x" |
| Export SoD rules | "Export rules" | **Not tested** (download) | Format unknown |
| Create or edit custom SoD rules | — | Not present | — |
| Launch access review campaign | "+ Launch campaign" | Verified (prompt text only) | Native `prompt()` for the name only |
| Review decisions (certify or revoke) | — | Not observable | No campaigns |
| Filter audit trail to blocked self-elevation | Checkbox | Verified | Client-side |
| Verify audit tamper-evidence | "Verify tamper-evidence" | **Not tested** | Effect unknown |
| Navigate to org structure and grants | Header link | Verified (href only) | `/admin/structure` |
| Bulk actions, import, search | — | Not present | — |

## 9. Forms and Dialogs

### 9.1 New organisation unit (Verified) — [03](screenshots/governance/03-new-unit-dialog-empty.jpg), [04](screenshots/governance/04-new-unit-dialog-name-cleared-no-validation.png)

**Structure:**
- A MUI dialog: `role="dialog"`, `aria-modal="true"`, labelled by its title "New organisation unit", with a Close (×) button that has `aria-label="Close"`.
- Fields:
  1. **Kind:** a native select with Department, Business Unit and Asset Group. It uses an outlined *floating* label.
  2. **Name \*:** a text input, `required`, placeholder "e.g. IT Security", with a floating label.
  3. **Parent (optional):** a select containing only "None". It uses a *static label above the field*, a different label style from the two fields above. Helper text: "A scope on a parent covers everything beneath it."
- Buttons: **Cancel** and **Create**. Create is **disabled until Name has text**.

**Validation:**
- After typing then clearing Name and tabbing away, no error message appears, `aria-invalid` stays `false`, and Create silently disables again.
- There is no explanation of why Create is unavailable.

**Keyboard and focus:**
- On open, focus moves to the dialog container.
- Tab cycles Close → Kind → Name → Parent → Cancel → Close, so focus is trapped. The disabled Create button is skipped.
- Escape closes the dialog, and focus returns to "+ New unit". Cancel closes it without saving.

### 9.2 Launch campaign (Verified)
- A native `window.prompt("Campaign name:", "Access review 2026")`. There is no in-app form, so there is no:
  - scope (which users, roles or units)
  - reviewer assignment
  - due date or reminders
  - preview of how many people or grants are affected
  - confirmation step or validation feedback
- Native prompts are unstyled, cannot be themed or translated, block the whole tab, and are disabled or suppressed in some browsers and embedded contexts.

## 10. Search, Filters and Table Behavior

| Capability | Org units | SoD rules | Access reviews | Audit trail |
|---|---|---|---|---|
| Search | — | — | — | — |
| Filters | — | — | — | One checkbox: blocked self-elevation |
| Sorting | — | — | — | None (no `aria-sort`, not clickable) |
| Pagination | — | — | — | None; the API is called with `limit=200`, so older events are silently cut off (Inferred) |
| Row click or detail | n/a | No | n/a | No |
| Export | — | "Export rules" (not tested) | — | None |
| Table semantics | — | Cards | — | Real `<table>` with `th scope="col"`; no caption; one empty header cell |

## 11. Interaction and Usability Findings

| # | Issue | Severity | Evidence | User impact | Recommendation |
|---|---|---|---|---|---|
| U1 | Launching an access review uses a native `prompt()` with name only | **High** | §9.2; it froze automation during the audit | A compliance-critical campaign starts with no scope, reviewers, deadline or confirmation; it is easy to launch by accident | A proper multi-step dialog: scope, reviewers, due date, preview count, explicit confirm |
| U2 | SoD switches disable enforcement in one click with no confirmation, and their state is implied only by the "Disable …" label | **High** | §6.3, [05](screenshots/governance/05-sod-rules-tab.jpg) | Accidentally weakening a Block control; no reason or audit note captured at the point of change | A confirmation with a required reason; show an "Enabled/Disabled" label; log to the audit trail |
| U3 | Filtered empty state says "No access changes recorded yet" | Medium | [08](screenshots/governance/08-audit-trail-blocked-filter-misleading-empty.jpg) | Users conclude no history exists | "No blocked self-elevation attempts" plus a "Show all changes" action |
| U4 | No overview or summary across the four areas | Medium | [02](screenshots/governance/02-org-units-tab-empty-state.jpg) | Users cannot tell posture at a glance (rules off, reviews overdue, recent blocks) | A stat strip: rules enforced, Block/Warn, open reviews, changes in the last 30 days, blocked attempts |
| U5 | Selected tab is not in the URL | Medium | §4 | Cannot deep-link or share "the audit trail"; a reload loses context | `?tab=` or sub-routes |
| U6 | Audit trail has no search, sort, date range, pagination or export, and is capped at 200 | Medium | §10 | Unusable as evidence for auditors once history grows | Searchable, filterable, paginated table with CSV export |
| U7 | Create-unit validation is silent | Medium | [04](screenshots/governance/04-new-unit-dialog-name-cleared-no-validation.png) | Users don't know why Create is unavailable | Keep Create enabled; show an inline "Enter a name" message |
| U8 | Raw permission keys with no human labels; "Shipped" unexplained | Low | [05](screenshots/governance/05-sod-rules-tab.jpg) | Non-technical reviewers cannot interpret the rules | Human-readable permission names with the key as secondary text; explain or rename "Shipped" (e.g. "Built-in") |
| U9 | Rows are flat text, with no actor/target links and no action badges | Low | [07](screenshots/governance/07-access-audit-trail-table-redacted.jpg) | Hard to scan for risky actions | Action-type badges with icons; link the target to the user |
| U10 | Low-quality "Why" reasons accepted ("gf", "t") | Low | §6.5 | Audit evidence is weak | Enforce a minimum reason length at the point of change (other pages) |
| U11 | Inconsistent field label styles in one dialog; emoji empty-state icons | Low | [03](screenshots/governance/03-new-unit-dialog-empty.jpg) | Looks unfinished | One label style; line icons |
| U12 | Ambiguous "Governance" naming against the sidebar's GOVERNANCE group | Low | §5 | Users look for policy governance here | Call the route and page "Access governance" consistently |

## 12. Accessibility Findings

**Observed:**

| # | Issue | Severity | Evidence |
|---|---|---|---|
| A1 | Tabs are plain buttons: no `tablist`/`tab`/`aria-selected`. The selected state is conveyed by colour and underline only. Each tab is a separate Tab stop, and arrow keys do nothing. | Medium | §6.1, [09](screenshots/governance/09-tabs-keyboard-focus-default-ring.png) |
| A2 | SoD switches: `<button aria-label="Disable SOD-01">` with no `role="switch"` and no `aria-pressed`/`aria-checked`. The state is only inferable from the verb in the label. | Medium | §6.3 |
| A3 | Rule codes and audit timestamps: `#94a3b8` on white at 12 px is **2.56:1**, failing the WCAG 1.4.3 minimum of 4.5:1 | Medium | Measured in the DOM |
| A4 | Two `h1`s per page ("NVector" in the top bar and "Access governance") | Low | DOM |
| A5 | Audit table has an empty, unlabelled 6th header cell and no `<caption>` | Low | DOM |
| A6 | Native `prompt()` for Launch campaign cannot be styled, has no labels beyond a single string, and blocks assistive context | Medium | §9.2 |
| A7 | No skip link | Low | DOM |
| A8 | Filter checkbox is 13 × 13 px, a small target (the label is clickable, which mitigates it) | Low | DOM |

**Passing (measured or verified):**
- Subtitle and inactive tab text: 4.55:1
- Rule descriptions and "Why" text: 4.76:1
- Badges: Block 5.30:1, Warn 4.51:1 (borderline), Shipped 6.92:1
- Checkbox label: 7.24:1
- Keyboard focus shows the browser default ring on tabs and buttons
- The New-unit dialog traps focus, closes on Escape, restores focus and has a labelled Close button
- Severity badges carry text, not colour alone
- The page has `lang="en"`
- Landmarks: aside, nav, header, main

**Potential (not verified):**
- Screen-reader announcement of tab changes and of switch state changes.
- Whether "Verify tamper-evidence" results are announced.

## 13. Responsive Findings

**Not verified at any breakpoint other than 2560 px.** The Chrome window is maximised. `resize_window` reported success, but the viewport stayed at 2560 × 1305. A same-origin iframe at 390 px was blocked as cross-origin (framing is presumably restricted), so it was removed.

**Inferred from DOM classes and measurements:**
- Only four responsive utilities exist in `main`: `sm:flex-row`, `sm:items-center`, `sm:justify-between` and `sm:text-2xl`. The sidebar becomes an off-canvas drawer below `lg` ("Open menu" button present).
- **Tab row:** 595 px of content in a non-scrolling flex row that does not wrap. At 390 px (358 px available) the buttons will shrink and their labels wrap onto two lines. Possible, but not confirmed.
- **SoD cards:** use `flex-wrap`, so the switch probably drops below the text on narrow screens.
- **Audit table:** wrapped in `overflow-x-auto`, so it will scroll horizontally rather than reflow. There is no card layout for mobile.
- **New-unit dialog:** a MUI dialog, which normally fits mobile widths with margins. Not observed.

## 14. Technical Observations

| Observation | Status |
|---|---|
| Page load is fast: DOMContentLoaded at about 99 ms; content after a brief skeleton | Verified |
| `GET /api/entitlements/` returns **401** on every load, logged by the app's own logger as `[nvector:api] ✗ 401` | Verified; its impact on the page is unclear |
| The app logs `[nvector:boot] Diagnostics ready — nvector.diagnose()…` to the console in production | Verified |
| Each tab's data is fetched on page load (org-units, access-reviews, audit) and none is fetched on tab switch; SoD triggers no request | Verified |
| Audit fetched with `limit=200` and no paging UI | Verified (truncation inferred) |
| Native `prompt()` blocks the tab: automation (the CDP input dispatch) timed out and the renderer stopped responding until the tab was closed | Verified |
| UI mixes Tailwind (page) and MUI (dialog) components | Verified (class names) |
| No failed assets or redirects observed | Verified |

## 15. Screenshots and Evidence

All in `docs/audits/screenshots/governance/`:

| File | Shows |
|---|---|
| `01-initial-load-skeleton.jpg` | Initial load with skeleton bars, sidebar location, header and tabs |
| `02-org-units-tab-empty-state.jpg` | Organisation units tab: empty state and "+ New unit" |
| `03-new-unit-dialog-empty.jpg` | New organisation unit dialog, default state, Create disabled |
| `04-new-unit-dialog-name-cleared-no-validation.png` | Name cleared: no error message, Create silently disabled |
| `05-sod-rules-tab.jpg` | All 8 SoD rules with severity badges, permission chips and switches |
| `06-access-reviews-tab-empty-state.jpg` | Access reviews empty state and "+ Launch campaign" |
| `07-access-audit-trail-table-redacted.jpg` | Audit trail table (Target column blurred) |
| `08-audit-trail-blocked-filter-misleading-empty.jpg` | Blocked-only filter showing the misleading "No access changes recorded yet" |
| `09-tabs-keyboard-focus-default-ring.png` | Keyboard focus on a tab: default browser ring, no tab semantics |

No screenshot exists of the native prompt itself: it froze the tab and, when stubbed, has no visual.

## 16. Confirmed Problems and Limitations

**Confirmed problems:** U1–U3, U5–U7, A1–A3 and A6 above, the 401 on entitlements, and the audit list capped at 200 with no paging.

**Audit limitations:**
- Org units and access reviews have no production data, so list, detail, edit and delete views and the reviewer decision workflow could not be observed.
- Not tested, by design: SoD switches, "Export rules" and "Verify tamper-evidence".
- Responsive behaviour is not verified (§13).
- Screen-reader output is not verified.

## 17. Prioritized Improvement Opportunities

1. **High:** replace the `prompt()` campaign launch with a guided launch flow (name, scope, reviewers, due date, preview, confirm).
2. **High:** make SoD rule changes deliberate:
   - add a confirmation with a required reason
   - make the switch semantics explicit (`role="switch"`, `aria-checked`)
   - show a visible Enabled/Disabled label
   - record each change in the audit trail
3. **Medium:** add an overview strip: rules enforced and disabled, Block/Warn split, open and overdue reviews, changes and blocked attempts in the last 30 days.
4. **Medium:** turn the audit trail into an evidence-grade table:
   - search, an action-type filter, a date range and the blocked-only filter as a chip
   - sorting, pagination or "load more", and CSV export
   - row detail
   - correct filtered empty states
5. **Medium:** put the selected tab in the URL; use real tabs (`tablist`, roving focus, arrow keys).
6. **Medium:** fix contrast for codes and timestamps (at least 4.5:1).
7. **Medium:** give the create-unit form visible inline validation; use one label style.
8. **Low:** show human-readable permission names; explain "Shipped"; add action badges and user links in the audit trail; replace emoji icons; use a single `h1`; label or remove the empty header cell.

## 18. Recommended Redesign Considerations

- **Frame the page as Access governance,** the control centre for *who can do what*, with four clear areas: **Scopes** (org units), **Duty conflicts** (SoD), **Reviews** (recertification) and **Change history**. Optionally add an **Overview** first tab with the stat strip and "needs attention" items (disabled Block rules, overdue reviews, recent blocked attempts).
- **SoD:**
  - Group rules by domain (Risk, Policies, Users and admin, Vulnerabilities, Incidents) or by severity.
  - Show each permission pair as two human-readable chips with a conflict glyph between them.
  - Add a rule drawer with the description, rationale, affected roles or users (if the API allows) and the change history for that rule.
  - Use the Approvals and Tasks drawer pattern already in the prototype.
- **Reviews:**
  - Campaign cards with progress (certified, revoked, pending), due date and owner.
  - A launch dialog styled like the prototype's centred New Approval card.
  - An empty state that explains the cadence (e.g. quarterly) and offers "Launch first review".
- **Change history:**
  - Reuse the Approvals filter-bar pattern: search, chips for action type, blocked-only and date range.
  - Make the history immutable-looking, with a visible "Tamper-evidence verified at …" status once the verify action is understood.
- **Org units:**
  - Show units as a small tree with Kind badges (Department, Business Unit, Asset Group).
  - Reconcile with Org Hierarchy and Org Structure, or link clearly between the three. The current overlap is confusing.
- **Prototype scope:**
  - Keep all four areas as local mock data.
  - Model "Shipped" as `source: 'built-in'`.
  - Avoid copying the audit trail's real usernames or reasons, and use clearly synthetic users instead.

---

### Final safety confirmation
- No production data was changed. No campaign, unit or rule change was created; the audit trail's newest entry still predates the audit.
- No form was submitted. The New-unit dialog was cancelled; the campaign prompt was dismissed or auto-cancelled.
- No import, upload, export, download or destructive action was executed.
- Local repository: only this report and `docs/audits/screenshots/governance/*` were added. No application source files were changed by this audit.
- Nothing was committed, pushed or deployed.
