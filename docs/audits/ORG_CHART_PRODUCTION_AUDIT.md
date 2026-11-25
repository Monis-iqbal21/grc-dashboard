# NVector — Organisation Hierarchy (Org Chart) Production Audit (Read-Only)

| | |
|---|---|
| **URL** | `https://app.nvector.io/admin/org-chart` |
| **Audit date** | 2026-11-25 |
| **Session** | Existing logged-in Chrome profile (Claude in Chrome). Signed in as **Demo Admin**; the sidebar footer shows the role badge **CISO**. The page loaded without redirects or access errors. |
| **Viewport inspected** | 2560 × 1305 CSS px (DPR 1), maximized window. Screenshots are downscaled to ~1538 px wide. |
| **Production data changed** | **None.** Only `GET`/`OPTIONS` requests were observed (see §11). |
| **Local app code changed** | **None.** Only this report and `docs/audits/screenshots/org-chart/*` were added. |

**Evidence labels:**
- **Observed:** verified in the live UI or live DOM/network.
- **Observed (code):** read from the production JS module shipped for this page (`orgChart`/page chunk, about 27.5 KB). It is shipped behaviour, but not exercised end-to-end.
- **Inferred:** a reasonable interpretation that was not directly verified.
- **Not tested:** deliberately skipped, with the reason given.

---

## 1. Executive summary

The production page is titled **"Organisation Hierarchy"** (sidebar label **"Org Hierarchy"**). It is a **box-based reporting tree**, not an employee directory. Every node is a "box" of one of five types: **Unit, Division, Department, Team, Position**. A box can be "held by" a platform user or by a free-text name.

The page has:

- **Header:** title, subtitle `34 teams and positions · 5 levels deep`, and actions **Export** (CSV/PDF/HTML), **Import CSV** and **+ Add**.
- **Access banner (warning tone):** `Access still follows departments and teams. Pair them with boxes on this chart to switch over.` with a **Switch-over** link to `/admin/structure`.
- **Four stat cards:** Boxes on the chart **34**, Levels deep **5**, Top-level **1**, Vacant **0** (`Nobody named`).
- **Two views:** **Chart** (default) and **List** (with a count badge, 34).
- **Chart view:**
  - a top-down tree of fixed-width cards
  - per-node collapse/expand
  - Collapse all / Expand all
  - 8 zoom steps (50 – 150 %) plus Reset zoom
  - native scroll for panning
  - **no search, filter, fit-to-screen, minimap or drag-to-pan**
- **List view:** an indented tree table with **client-side search** (name, head, manager, code, location) and a **type filter**. Neither is synced to the URL.
- **Box detail dialog:** Head, Reports to, Direct reports, Location, Email, Linked team, description, plus **Remove**, **+ Add a report** and **Edit**.
- **Management:**
  - **Add/Edit form:** 9 fields (10 when Type = Team).
  - **Remove confirmation:** offers "move reports up one level" or "remove whole branch".
  - **CSV import:** server dry-run preview, then merge or replace.

**Current data:** 34 boxes, **all of type Position**, one root (**Sarah Ahmed**), 5 levels. All 34 holders show **"no account"** (no linked platform user). No codes, locations or emails are set. Manager boxes have **no title/description**; only the 18 leaf boxes carry a job title.

**Most important findings**

1. **The root of the chart is off-screen on load.** The chart canvas is 5136 px wide inside a 2254 px viewport and starts scrolled to the left edge, so the root box (x ≈ 2737) is not visible (`01`).
2. **Zoom does not fit the chart.** At the 50 % minimum, only 12 of 34 boxes are fully visible and half the viewport is empty. Scaling happens around the top centre while the scroll area stays 5136 px (`14`). There is no "fit to screen".
3. **The chart has no search.** Search and the type filter exist only in the List view, and they don't highlight or filter the chart.
4. **Contrast is very low:** leaf job titles are 1.48:1 (`#cbd5e1` on white), and "N direct reports" and stat labels are 2.56:1.
5. **Too many tab stops:** each node contributes three (box, hidden "+", collapse toggle), about 100 for 34 boxes, with no arrow-key tree navigation and no `role="tree"`.
6. **List rows are mouse-only** (no tabindex/role), so the List view's detail dialog can't be opened by keyboard.
7. **Silent validation:** Add/Edit disables the submit button when Name or Type is empty but shows no message.
8. **Inconsistent type colour:** "Position" is amber on chart nodes but green in the List and detail dialog.
9. **Wrong empty-state copy:** with a type filter but no search, the list says "No box on the chart matches **that search**." (`18`).
10. **Topbar and browser tab say "NVector"** instead of the page name.

---

## 2. Audit scope and environment

**In scope:**
- **Page and views:** header, banner, stats, Chart view (nodes, connectors, collapse/expand, zoom) and List view (search, filter, rows).
- **Detail and management:** detail dialog, Add form, Edit form (including client-side validation), Remove confirmation (both variants), Import CSV dialog (instructions and modes) and Export menu.
- **Checks:** keyboard/focus behaviour, contrast, console and network.

**Method:**
- **Live UI:** interacted with the page, captured screenshots, and read the accessibility tree and computed styles.
- **Shipped code:** read the page's JS module to confirm what each risky control does before touching it. Remove and Import are destructive, so they were only opened and cancelled.

**Limitations:**
- **Responsive:** the Chrome window is maximized at 2560 px. `resize_window` had no effect and a sized popup was blocked, so **tablet/mobile were not visually verified**. §9 is **inferred** from the live Tailwind classes and component code.
- **Single role:** only one role was available (Demo Admin / CISO, which can manage). The read-only experience (no `admin.scopes.manage` permission) is described from code.
- **Empty states:** no Vacant, Archived, multi-root or non-Position boxes exist, so their rendering is described from code only.

---

## 3. Page structure and information architecture

### 3.1 Shell (Observed)
- **Sidebar:** dark navy and collapsible. **Org Hierarchy** is active under **Administration**, next to **Org Structure** (`/admin/structure`), Teams, Users, Roles & Permissions and Access Governance.
- **Topbar:** shows **"NVector"**, not the page name. The browser tab title is also "NVector".
- **Breadcrumbs:** none.

### 3.2 Page, top to bottom (Observed)

| # | Region | Content |
|---|---|---|
| 1 | Header | H1 **Organisation Hierarchy**; subtitle **`34 teams and positions · 5 levels deep`** (code fallback when empty: `Who reports to whom`). Right: **Export** (outline, download icon), **Import CSV** (outline), **+ Add** (filled teal). Stacks vertically below `sm` (`flex-col sm:flex-row`). |
| 2 | Access banner | Warning tone, amber background, triangle icon: `Access still follows departments and teams. Pair them with boxes on this chart to switch over.` + link **Switch-over** → `/admin/structure`. After switch-over (code): info tone, `Access follows this chart: changes to boxes, posts and teams change who can see what.` with the link `Roles granted to posts and teams`. Shown only when the user can manage. |
| 3 | Stats | 4 cards in `grid-cols-2 lg:grid-cols-4`: **34** `Boxes on the chart` · **5** `Levels deep` · **1** `Top-level` (warning tone + hint `More than one box reports to nobody` when > 1) · **0** `Vacant` with hint `Nobody named` (muted when 0, warning when > 0). |
| 4 | View tabs | `Chart` · `List 34` (MUI tabs, aria-label `Hierarchy view`). |
| 5a | Chart toolbar | Left: **Collapse all** ⇄ **Expand all**. Right: **Zoom out** (magnifier −), `100%`, **Zoom in**, **Reset zoom** (disabled at 100 %). |
| 5b | Chart canvas | Scroll container `overflow-auto p-6`, max-height **70vh**, transformed by `scale()` with `transform-origin: top center`. |
| 5c | List | Search input `Search name, head, manager…` + select `All types`, then table **Name · Type · Head · Reports to · Direct reports · Location**. |

### 3.3 Node design (Observed)

| Element | Detail |
|---|---|
| Card | `<button>`, **224 × 66 px** (`w-56`), white, 1 px `slate-200` border, 12 px radius, `shadow-sm`; hover border teal/50; selected state = teal border + teal ring |
| Top colour bar | By type (code): Unit slate-400, Division navy-light, Department purple, Team teal, **Position amber** |
| Line 1 | **Name** (semibold) + type chip (`POSITION`, uppercase, amber on amber-light, 10 px) |
| Line 2 | Holder or description. If the holder's name equals the box name, the description is shown instead. Shows `Vacant` when there's no holder or description, and appends ` · no account` when the holder isn't a platform user (tooltip `Not a user of the app: no roles or access`). Leaf example: `SOC Analyst · no account` |
| Line 3 | `code · location` (none in the current data) |
| Line 4 | `N direct report(s)` (managers only) |
| Collapse toggle | Small circle under the card. Shows `−` when expanded and the **hidden count** (e.g. `3`) when collapsed. aria-label `Hide/Show reports under {name}`, `aria-expanded` set |
| Add-report button | `+` at the card's top-right corner, **20 × 23 px**, `opacity-0` until the card is hovered or focused. aria-label/title `Add a report under {name}` |
| Connectors | 1 px `slate-300` lines: a vertical stem from each parent, a horizontal bar across siblings, and vertical drops to each child. Built from absolutely positioned divs (`aria-hidden`) |

---

## 4. Actual hierarchy and representative data (Observed)

- **34 boxes**, **5 levels** (depth 0–4), **1 root**, **0 vacant**. **All 34 are type Position**; no Unit/Division/Department/Team boxes exist.
- **Accounts:** all 34 holders are **free-text names with no platform account** (`· no account`).
- **Empty fields:** codes, locations, emails and linked teams are all empty.
- **Titles:** only the **18 leaf boxes** carry a title in their description. The **16 manager boxes have no title** (e.g. the root, Sarah Ahmed, has no role name).

```
Sarah Ahmed (root, 4 reports)
├─ Adnan Qureshi → Rehan Malik → Kashif Iqbal
│    └─ Nida Aslam (Branch Operations Officer) · Rabia Yousuf (Trade Finance Officer) · Waleed Khan (Settlements Officer)
├─ Layla Hassan → Nadia Iqbal
│    ├─ Hana Saeed → Kamran Aziz (Threat Analyst) · Usman Khan (Vulnerability Analyst)
│    └─ Tariq Mahmood → Ali Hassan (SOC Analyst) · Ayesha Noor (Incident Responder) · Zeeshan Ali (SOC Analyst)
├─ Omar Farouk → Yusuf Khan
│    ├─ Aisha Malik → Hamza Sheikh (IT Auditor) · Sana Iqbal (Compliance Officer) · Zainab Ali (Compliance Analyst)
│    └─ Bilal Raza → Ahmed Raza (Operational Risk Analyst) · Fatima Noor (Risk Analyst) · Mariam Shah (Credit Risk Analyst)
└─ Zara Sheikh → Faisal Ahmed
     ├─ Maria Yusuf → Bilal Ahmed (Application Support Engineer) · Hina Malik (Database Administrator)
     └─ Usman Tariq → Ali Raza (Systems Administrator) · Sadia Khan (Network Engineer)
```

**Shape:** four single-child "chains" sit under the root (each top-level box has exactly 1 report). This makes the tree very tall and narrow per branch, while the leaf row is very wide (18 leaves → canvas 5136 px).

**Users and teams available to the form:**
- **Held by:** Nimra Khan, Maizah Kaleem, Demo Admin (active platform users).
- **Linked team:** GRC Core, Infrastructure, Security Operations, Third-Party Risk.

---

## 5. Functionality inventory

| Area | Capability | Basis |
|---|---|---|
| View | Chart / List toggle; list count badge | Observed |
| Chart | Per-node collapse/expand; Collapse all ⇄ Expand all | Observed |
| Chart | Zoom: 50, 65, 80, 90, **100**, 115, 130, 150 %; Reset to 100 % | Observed + code |
| Chart | Pan by native scroll / scrollbars only | Observed + code (no pointer handlers) |
| Chart | Select node → detail dialog; selected node highlighted | Observed |
| Chart | Hover "+" → Add form pre-filled with "Reports to" = that box | Observed |
| List | Search (name, head, manager, code, location — **not** description/title); type filter; row click → detail | Observed + code |
| Detail | Head, Reports to, Direct reports, Location, Email, Linked team, description; badges Type / Code / `Archived` | Observed + code |
| Manage | + Add (header, empty state, node "+", detail "+ Add a report") | Observed |
| Manage | Edit (from detail) | Observed |
| Manage | Remove (from detail) with branch handling | Observed (cancelled) |
| Manage | Import CSV (preview → merge/replace) | Observed dialog; preview/commit not tested |
| Manage | Export CSV / PDF / HTML (filename stem `org_hierarchy`; disabled when there are 0 boxes) | Observed menu + code |
| Access | Switch-over link to `/admin/structure` | Observed (not followed) |
| Permissions | Add/Edit/Remove/Import gated by `admin.scopes.manage` | Observed (code) |
| Empty | `No structure yet` — `Upload a CSV of what each team or position reports to, or add the first box by hand. Both end up in the same chart.` + `Upload CSV` / `Add manually` | Observed (code) |
| Loading/error | 6-row skeleton; inline error alert with the API message | Observed (code) |
| Not available | Chart search, chart filter, fit-to-screen, minimap, drag-to-pan, keyboard pan, drag-and-drop re-parenting, vacancy creation shortcut, people avatars/photos, URL state for view/search/filter/selection | Observed (absence) |

---

## 6. Interaction test matrix

| Feature | Tested | Actual behavior | Result | Notes |
|---|---|---|---|---|
| Page load | Yes | Loads in ~1.2–1.9 s API time; no redirect | Working | `01` |
| Root visible on load | Yes | Root off-screen to the right at 2560 px | Not working | canvas 5136 px, scrollLeft 0 |
| Node click → detail | Yes | Dialog with fields and actions | Working | `02` |
| Collapse single node | Yes | Children hidden; toggle shows count `3` | Working | `10` |
| Collapse all | Yes | Only root shown, toggle `4`; button becomes Expand all | Working | `11` |
| Expand one level | Yes | Root shows 4 direct reports, still collapsed below | Working | `12` |
| Expand all | Yes | All 34 boxes visible | Working | |
| Zoom out to 50 % | Yes | Scales around centre; 12/34 fully visible; empty left half | Partially working | `14` |
| Zoom in to 150 % | Yes | Larger; vertical scroll inside chart; Zoom in disabled at max | Working | `15` |
| Reset zoom | Yes | Returns to 100 %; disabled at 100 % | Working | |
| Fit to screen | Yes | No control exists | Not available | |
| Drag to pan | Code | No pointer handlers; only scrollbars/wheel | Not available | |
| Hover "+" add report | Yes | Opens Add form with Reports to = parent | Working | `13` |
| Chart search | Yes | None | Not available | |
| List view | Yes | 34 rows, indented with `└` | Working | `16` |
| List search | Yes | Live, case-insensitive; `iqbal` → 8 rows (incl. reports of an Iqbal) | Working | `17` |
| Search by job title | Yes | `SOC Analyst` → 0 rows (description not searched) | Partially working | `18` |
| Type filter | Yes | `Team` → 0 rows; `Position` + `khan` → 6 rows | Working | wording issue |
| Clear search | Yes | Manual delete only; no clear button | Partially working | |
| Search/filter persistence | Yes | Kept when switching Chart ↔ List; lost on reload | Partially working | URL never changes |
| List row click | Yes | Opens detail | Working | `19` |
| List row keyboard | Yes | Rows not focusable | Not working | no tabindex/role |
| Add form | Yes | Opens empty; submit disabled until Name + Type | Working | `07` |
| Edit form | Yes | Pre-filled; Reports to excludes self + descendants | Working | `03` |
| Empty name validation | Yes | Save disabled; no message | Partially working | `04` |
| Type = Team → Linked team | Yes | Field appears with 4 teams | Working | `04` |
| Cancel/Escape form | Yes | Closes; no request sent | Working | network log |
| Remove (box with reports) | Opened only | Radio: Move up one level / Remove whole branch; button → `Remove branch` | Not tested (submit) | `05`, `06` |
| Remove (leaf) | Opened only | Plain confirmation | Not tested (submit) | `20` |
| Import CSV | Opened only | Instructions, file picker, template/export links, merge/replace | Not tested (file) | `08` |
| Export | Menu only | CSV / PDF / HTML options | Not tested (download) | `09` |
| Switch-over | No | Link to `/admin/structure` | Not tested | out of scope |
| Escape closes dialogs | Yes | Closes the top dialog | Working | |
| Focus return | Yes | Focus returns to the node after Escape | Working | |
| Keyboard reach of nodes | Yes | Tab reaches nodes, "+", toggles | Partially working | ~100 tab stops; no arrows |

---

## 7. Form fields and validation (Add to the chart / Edit {name})

Dialog size `lg`. Title: `Add to the chart` or `Edit {name}`.

| Field | Control | Placeholder / default | Required | Rules / options |
|---|---|---|---|---|
| Name | text | `e.g. Chief Information Security Officer, or Blue Team` | **Yes** (`*`) | maxLength 255; trimmed |
| Type | select | `— Choose —` | **Yes** (`*`) | Unit, Division, Department, Team, Position |
| Reports to | select | `— top of the chart —` | No | All boxes **except this box and its descendants**, indented by depth; hint `Boxes reporting into this one are not listed — a reporting line cannot loop back.` |
| Held by | select | `— nobody with an account —` | No | Active platform users |
| Or a name | text | `e.g. Ayesha Mirza` | No | maxLength 255; hint `For people who do not have a platform account yet. The linked account wins where both are set.` |
| Email | email | — | No | maxLength 254 |
| Location | text | `e.g. Karachi HQ` | No | maxLength 255 |
| Code | text | `e.g. CISO` | No | maxLength 60; hint `Optional short identifier. A CSV can point at this box by its code instead of its full name.` |
| Linked team | select (only when Type = Team) | `— not linked —` | No | Teams; hint `Connects this box to the Teams record, so the chart and the membership list refer to the same team.` |
| Description | textarea (2 rows) | — | No | — |
| Buttons | `Cancel` · `Add to chart` / `Save changes` | | | Submit disabled while saving or when Name/Type is empty; loading label `Saving…` |

**Validation:** client-side only by disabling the submit button. No inline messages. Server errors appear in the page-level alert (code). No success toast exists. On success the dialog closes and the chart reloads (code).

**Remove confirmation (`Remove {name}?`):**
- **Leaf box:** `This removes {name} from the chart. Nothing else changes — people, teams and their access are untouched.`
- **Box with reports:** `{n} box(es) report(s) into this one. Choose what happens to them.`
  - **Move them up one level** (default): `They report to {parent} instead.`
  - **Remove the whole branch** (red): `Deletes this box and everything under it.`
- **Buttons:** `Cancel` · `Remove` / `Remove branch` (loading label `Removing…`).

**Import (`Upload the reporting structure`):**
- **Instructions:** four paragraphs covering the 6-column layout (`Name, Title, Line1, Line2, Head, Group Head`), the fuller export layout (`name, type, reports_to, code, head, head_username, email, location, description, team`), and how errors are handled.
- **Links and picker:** **Choose CSV file**, then **Download template** and **Export current chart**.
- **Mode (when boxes exist):** `THERE ARE ALREADY 34 BOXES ON THE CHART`.
  - **Add to the existing chart** (default): `Rows matching a name or code update that box; the rest are added. Nothing is removed.`
  - **Replace the whole chart** (danger): `Deletes all 34 existing boxes first, then imports the file as the entire structure.`
- **After a file is picked (code):** a server dry-run preview shows To add / To update (or To remove) / Rejected, a column picker, a preview table, and the lists `Will not be imported` and `Worth checking before importing`. The button reads `Import {n} boxes` or `Replace chart with {n} boxes`.
- **Result (code):** `{n} added, {m} updated` plus `Import another` / `Done`.
- **Gap:** the dialog has **no Cancel button until a file is chosen** (only ×).

---

## 8. Search and filtering

| Property | Finding |
|---|---|
| Location | List view only |
| Search placeholder / name | `Search name, head, manager…` / aria `Search the hierarchy` |
| Fields searched | name, holder, manager (parent name), code, location. **Not** description/title or type |
| Behaviour | Live, client-side, case-insensitive substring |
| Type filter | `All types`, Unit, Division, Department, Team, Position; single select; combines (AND) with search |
| No results | Icon + `Nothing matches` / `No box on the chart matches that search.` (same copy for a type-only filter) |
| Clear | No clear button; no "reset filters" |
| Result context | Matching rows keep their tree indentation, but their ancestors are hidden, so `└` markers dangle |
| Count | The `List 34` badge does not reflect filtered results |
| URL | Never changes (view, search, filter, selection, zoom) |
| Persistence | Survives Chart ↔ List switches; lost on reload |

---

## 9. Responsive findings (**Inferred**, not visually verified)

| Width | Inferred behaviour |
|---|---|
| 1440 / 1280 | Sidebar static (`lg:static`). Stats in 4 columns. Chart box 70vh; at 100 % the 5136 px canvas needs heavy horizontal scrolling. Root likely off-screen on load (centre at ~2.5 k px). |
| 768 | Sidebar becomes an off-canvas drawer (`fixed … -translate-x-full lg:translate-x-0`). Stats 2 × 2 (`grid-cols-2 lg:grid-cols-4`). Header actions stay in one row (`sm:flex-row`). Nodes keep a fixed 224 px width, so only ~2 leaf boxes fit per screen width. Chart toolbar wraps (`flex-wrap`). |
| 390 | Header stacks (`flex-col`). Main padding 16 px (`p-4`). Chart is essentially a scroll window over a 5 k px canvas; at 50 % scaling around the top centre still leaves the content off-centre. Touch panning via native scroll is plausible but inside a nested scroller (page plus chart, both scroll). List table hides Head below `sm`, Reports to below `md`, Direct reports below `lg` and Location below `xl` (code), leaving Name + Type on phones. Dialogs are MUI; Add/Edit is `lg` size with 10 stacked fields (long on mobile). |

Risks: horizontal scroll inside a page that also scrolls vertically; the tiny 20 × 23 "+" hover target is unusable on touch (no hover); no fit-to-screen to orient on small screens.

---

## 10. Accessibility findings

| # | Finding | Severity |
|---|---|---|
| A1 | Leaf title text 1.48:1 (`#cbd5e1` on white, 12 px); `N direct reports` and stat labels 2.56:1; `Nobody named` hint 1.48:1. All fail WCAG AA 4.5:1 | High |
| A2 | No tree semantics (`role="tree"/treeitem`, `aria-level`, `aria-setsize`); no arrow-key navigation | High |
| A3 | ~3 tab stops per box (card, hidden "+", toggle) → ~100 for 34 boxes | Medium |
| A4 | List rows open the detail on click but are not keyboard-focusable | High |
| A5 | Validation is only a disabled submit button with no message (`aria-describedby` absent) | Medium |
| A6 | "+" add button is 20 × 23 px and invisible until hover/focus (it does appear on focus) | Medium |
| A7 | Positive: node buttons have meaningful names (`Adnan Qureshi Position 1 direct report`); toggles have `aria-label` and `aria-expanded`; zoom buttons are labelled; dialogs have `aria-modal`, are labelled, take focus, close on Escape and return focus | — |
| A8 | Focus ring is the browser default (`auto 1px`), low-visibility on white cards | Low |
| A9 | Stacked dialogs: Edit/Remove open on top of the still-open detail dialog | Low |
| A10 | Colour carries type meaning (top bar + chip), but the chip text also names the type | OK |

---

## 11. Technical observations

- **APIs on load (`GET`):** `/api/org-chart/tree/` (tree + stats: total, depth, roots, unfilled), `/api/org-chart/nodes/` (flat list), `/api/rbac/users/?status=active` and `/api/rbac/teams/` (form options, manager only), plus a scope/status call for the banner (code). Each took about **1.2–1.9 s**.
- **Writes (code, not called):** create/update/delete node; import with `dryRun: true|false`, `mode: merge|replace`, `fields`; template and export downloads.
- **Client-side work:** collapse/expand, zoom, view switch, search and filter all run in the browser.
- **Rendering:** a nested div tree with CSS `transform: scale()`. Layout size doesn't change with zoom, which causes the empty space and scrolling at 50 %.
- **Console:** one `401 GET /api/entitlements/` (logged by `StatusBadge` chunk); later requests to the same endpoint returned 200. Likely a token-refresh race (Inferred).
- **Network during the audit:** only `GET` and CORS `OPTIONS` requests. **No `POST`/`PATCH`/`PUT`/`DELETE`**.
- **Response field names (code):** `name, kind, kind_display, code, parent, parent_name, holder, holder_name, holder_display, email, location, description, team, team_name, child_count, depth, is_active, children`.
- **Logging:** the page logs import previews and commits through `d.info/d.error('org-chart', …)`.

---

## 12. Problems and inconsistencies

**UI/UX**
- The root and the top of the hierarchy are hidden on load; nothing orients the user.
- No fit-to-screen, minimap or "centre on root/selection". Zoom doesn't make the chart fit.
- Managers show only `N direct reports` with no role/title; leaf titles are near-invisible (1.48:1).
- Every box looks identical (all Position, all "no account"), with no avatars or role hierarchy cues.
- Information density is poor: 66 px cards with mostly empty lines, on a 5136 px wide canvas.
- The type chip colour is inconsistent (amber on the chart, green in the list and dialog).
- The topbar and document title say "NVector".
- The access banner is shown permanently and competes with the content.

**Functional**
- Chart has no search/filter; the List filter doesn't carry to the chart.
- List search ignores job titles; the empty-state copy mentions "search" for a type-only filter; no clear control; the count badge doesn't update.
- No URL state, so views can't be shared.
- Add/Edit gives no inline validation messages and no success feedback.
- Import has no Cancel until a file is chosen.
- Data gaps: no codes, locations or emails; 0 boxes linked to accounts; managers untitled.

**Accessibility:** see §10.

**Responsive (Inferred):** fixed-width nodes, nested scroll, a hover-only "+", a long stacked form on mobile, and list columns progressively hidden.

---

## 13. Recommended redesign improvements (documentation only)

1. **Open centred on the root** with **Fit to screen**, **Centre on selection**, and real zoom that resizes layout (or a transform-based pan/zoom canvas with a minimap).
2. **Search on the chart:** highlight matches, auto-expand their ancestors, dim the rest, and step through results ("3 of 8").
3. **Side detail panel instead of a modal,** so the tree stays visible: breadcrumb path to root, direct reports list, and actions.
4. **Richer nodes:**
   - avatar or initials, name, and **title** (managers too)
   - a type colour that matches everywhere
   - account-linked status as an icon + text, not faint text
   - vacant style (dashed outline)
   - a report-count badge
5. **Layout options:** top-down, left-to-right, and a compact "indented tree" for mobile. Collapse deep chains (single-child chains) into compact stacks.
6. **Keyboard model:** `role="tree"` with arrow keys (←/→ collapse/expand, ↑/↓ siblings, Enter opens) and one tab stop for the tree.
7. **List view:**
   - search titles too
   - a clear button
   - a filtered count
   - matching rows shown with their ancestor breadcrumb
   - keyboard-focusable rows
   - URL-synced view, search, filter and selection
8. **Forms:** grouped sections (Identity, Placement, Holder, Details), inline validation messages, a success toast, and an always-visible Cancel in Import.
9. **Contrast:** raise secondary text to at least 4.5:1, give a visible focus ring, and make the "+" target at least 32 px and visible on touch.
10. **Stats as context:** vacant, unlinked (no account) and untitled counts can become quick filters that highlight boxes on the chart.

---

## 14. Screenshots index (`docs/audits/screenshots/org-chart/`)

| File | Shows |
|---|---|
| 01-initial-desktop-root-offscreen.jpg | Initial view; root not visible |
| 02-node-detail-dialog.jpg | Detail dialog (Adnan Qureshi) |
| 03-edit-form-prefilled.jpg | Edit form |
| 04-edit-form-empty-name-team-type.jpg | Empty name → disabled Save; Type = Team → Linked team |
| 05-remove-confirm-box-with-reports.jpg | Remove with reports (move up default) |
| 06-remove-whole-branch-selected.png | Whole-branch option selected → `Remove branch` |
| 07-add-to-chart-form-empty.jpg | Add to the chart (empty, disabled submit) |
| 08-import-csv-dialog.jpg | Upload the reporting structure |
| 09-export-menu.png | Export CSV / PDF / HTML |
| 10-single-node-collapsed.jpg | Kashif Iqbal collapsed (`3`) |
| 11-collapse-all-root-only.jpg | Collapse all |
| 12-root-expanded-top-level.jpg | Top level (4 reports) |
| 13-hover-add-report-button.png | Hover "+" on a node |
| 14-zoom-50-percent-clipped.jpg | 50 % zoom: clipped / empty half |
| 15-zoom-150-percent.jpg | 150 % zoom |
| 16-list-view.jpg | List view |
| 17-list-search-iqbal.jpg | Search `iqbal` |
| 18-list-no-results.jpg | No results |
| 19-list-row-leaf-detail.jpg | Leaf detail from list (with title) |
| 20-remove-confirm-leaf.png | Remove leaf confirmation |
| 21-keyboard-focus-scrolls-to-root.jpg | Keyboard focus scrolls the chart |

Screenshots show demo names only. No emails or contact details appear.

---

## 15. Not tested, and why

| Item | Reason |
|---|---|
| Saving Add/Edit, Remove/Remove branch, Import commit | Would modify production data |
| Choosing a CSV file | Triggers a server-side dry-run upload |
| Export CSV/PDF/HTML, Download template, Export current chart | File downloads (not requested) |
| Switch-over (`/admin/structure`) | Different page; out of scope |
| Tablet (768) and mobile (390) rendering | Window maximized, resize had no effect, popup blocked → **inferred** only |
| Read-only role experience | Only a manager account available; described from code |
| Vacant, Archived, multi-root, non-Position boxes, linked-account holders | Not present in data; described from code |
| Empty-chart state, loading skeleton, API error state | Could not be produced safely; described from code |
| Success/failure feedback after writes | Requires writes |

**Confirmation:** no production records were created, edited, moved or deleted. All dialogs were cancelled or closed, and the network log shows only read requests. No local application code was changed.
