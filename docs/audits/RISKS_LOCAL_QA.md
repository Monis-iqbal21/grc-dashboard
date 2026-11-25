# Risk Register — Local Prototype Implementation and QA

- **Scope:** `/risks` and `/risks/:riskId` in the local prototype (`D:\work\nvector-dashboard`)
- **Date:** 25 November 2026
- **Source of truth:** `docs/audits/RISKS_PRODUCTION_AUDIT.md` and `docs/audits/screenshots/risks/` (18 images)
- **Production:** not accessed or modified. The pages make no network requests.
- **Commits, pushes, deploys:** none

Result labels: **PASS** · **FAIL** · **NOT VERIFIED**.

---

## 1. Files

### Created
| File | Purpose |
|---|---|
| `src/data/risksData.js` | The audited snapshot (4 risks), option lists, the 14 Group by options, verified severity labels, appetite defaults and import columns |
| `src/pages/Risks/riskModel.js` | Score, residual, verified band lookup, threshold resolution, breach rule, Priority Feed ordering, overview, grouping, formatting |
| `src/pages/Risks/riskStore.js` | In-memory store shared by the register and detail routes (`useSyncExternalStore`). It resets on refresh |
| `src/pages/Risks/riskSearch.js` | Field · symbol · value search. It reuses `tokenizeQuery` from `Approvals/approvalSearch.js` |
| `src/pages/Risks/riskExport.js` | CSV (with a formula-injection guard), HTML and print/PDF export, the import template, and a CSV parser |
| `src/pages/Risks/RiskUi.jsx` | Modal, confirmation dialog, toast, score, status and appetite badges, empty state, menu, form field |
| `src/pages/Risks/RiskDialogs.jsx` | Risk Appetite settings, CSV import preview, and the Close / Reopen / Delete confirmations |
| `src/pages/Risks/RiskWizard.jsx` | The four-step New/Edit Risk wizard with the live risk summary |
| `src/pages/Risks/RiskRegister.jsx` | Register page: header, overview, tabs, search, Group by, table and Priority Feed |
| `src/pages/Risks/RiskDetail.jsx` | Risk detail page |
| `src/pages/Risks/Risks.css` | Page-scoped styles on the shared tokens |
| `docs/audits/RISKS_LOCAL_QA.md` and `docs/audits/screenshots/risks-local/` (9 images) | This report and its evidence |

### Modified
| File | Change |
|---|---|
| `src/App.jsx` | `/risks` now renders `RiskRegister` instead of a placeholder; `/risks/:riskId` route added |
| `src/components/layout/AppShell.jsx` | **Shared change, needed for the requested skip link:** a "Skip to main content" link, plus `id="main-content"` and `tabIndex={-1}` on `<main>` |
| `src/styles/layout.css` | `.skip-link` styles (hidden until focused) |

**Sidebar:** unchanged. It already had **Risk Register** (`/risks`, ShieldAlert icon) in the Risk group.

## 2. Implemented features

- **Register:** 9 columns as in production (Risk with its R-ID, Category, Owner, Likelihood, Impact, Total risk, Status, Review, actions).
  - Risk names are real links, so keyboard users can open a risk.
  - Breached rows get a red edge and a "+N over" badge.
  - Default order matches production (R-004 → R-001).
- **Overview:** Risks, Open (open or reopened), Mitigating, Accepted, High, Above appetite (with IDs). All counts are derived from the live local data.
- **Tabs:** Risk Register / Priority Feed as a real `tablist` (one Tab stop, arrows, Home/End). The selected view is in the URL as `?view=priority`.
- **Search:**
  - Same grammar as Approvals: `:` `=` `!=` `in(…)` `> >= < <=` `between a..b` `has` `is empty/set` `overdue` `and/or/not ( … )`, plus bare words.
  - Invalid queries get a specific message.
  - The query syncs to `?q=`.
  - A "Download these N" link exports the matches.
  - A "How to search" dialog lists the grammar and fields, with examples you can click to run.
- **Group by:** the 14 production options, held in page state only. Values missing from the data group as "Not set" or "Not recorded".
- **Row actions:** labelled buttons with an icon and visible text (Close, Reopen, Delete) and specific accessible names ("Reopen R-004, withdraws the acceptance"). Each opens a confirmation explaining the effect. Delete also requires a tick box.
- **Risk Appetite:**
  - 8 sliders (1–25), each **separately labelled**: Global (all categories), Cyber, Operational, Compliance, Strategic, Financial, Reputational, Third party.
  - A live preview of which risks would be breached.
  - Save is disabled until something changes.
- **Priority Feed:** excludes Accepted risks and shows **State** on every row. Ordered breached first, then residual descending, then ID (the ID tie-break is the prototype's own; production didn't define one).
- **Detail page:** sections in production order:
  - header with likelihood and impact bars
  - residual risk (computed) with the threshold bar
  - controls (Map control explains why nothing can be mapped), incidents
  - ownership, classification, monitoring
  - description, treatment
  - evidence (form shown; upload disabled with an explanation)
  - comments (posting works locally)
  - activity timeline, treatment procedures
- **Wizard:** Identify → Assess → Treat → Monitor, with a live summary (score, band, residual, appetite, treatment, owner).
  - Inline errors are linked to their fields (`aria-invalid` plus `aria-describedby`); focus moves to the first invalid field, on another step if needed; errors clear once fixed.
  - Steps can be clicked, and Back, Next, Cancel and Create or Save are provided.
  - Department and Business unit are free text.
  - Linked asset is shown but disabled, with a note (Asset Inventory isn't in the prototype).
- **Import CSV:** reads the file in the browser only and validates each row against production's stated rules (required columns; likelihood and impact whole numbers 1–5; allowed category, treatment and status values). It shows a per-row preview with reasons, then a confirmation before adding anything.
- **Export:** CSV and HTML files built from the current local list; PDF uses the browser's print dialog.
- **Demo labelling:** a footer on both pages, plus notes in every consequential dialog, say changes are demo-only, last until refresh and are never sent to production.

## 3. Audited data reproduced

| ID | Title | Category | Owner | L | I | Score | Severity | Status | Treatment |
|---|---|---|---|---|---|---|---|---|---|
| R-001 | Dummy - Ransomware disrupts core banking | Cyber | Dummy Risk Owner | 3 | 5 | 15 | High | OPEN | Mitigate |
| R-002 | Dummy - Key supplier insolvency | Third party | Dummy Risk Owner | 2 | 4 | 8 | Medium | MITIGATING | *not audited* |
| R-003 | Dummy - Regulatory reporting deadline missed | Compliance | Dummy Risk Owner | 2 | 3 | 6 | Medium | OPEN | *not audited* |
| R-004 | Dummy - Data centre power failure | Operational | Dummy Risk Owner | 1 | 4 | 4 | Low | ACCEPTED | Accept |

- **R-001 and R-004** (detail pages audited): description "Dummy risk for demonstration. Not a real risk.", created by Demo Admin on 3 Nov 2026, and the exact timeline entries as captured. R-001's "Last updated" is 3 Nov 2026 03:54:19.
- **R-002 and R-003:** fields the audit never saw show **"Not audited"** or "not captured in the production audit", never guessed values.
- **All four:** no controls, incidents, evidence, comments or review dates.
- **Appetite:** global 12, and 12 for each of the 7 categories.
- **Production paths noted:** R-001 is `/risks/34` and R-004 is `/risks/37` in production. Both were observed, and shown in the detail footer.

## 4. Prototype assumptions and deliberate corrections

| Item | What the prototype does | Basis |
|---|---|---|
| Residual | Residual = inherent for every risk | Production text: "Residual equals inherent until controls are mapped." No risk has controls. The reduction formula with controls is **not implemented** (not verified) |
| Breach | Breached when residual **>** threshold. Threshold = per-risk, else category, else global | Production's Risk Appetite text and the "Leave blank to use the category's threshold" hint |
| Severity labels | Only verified score → label pairs: 1 and 4 Low; 6, 8, 9 and 12 Medium; 15 High; 20 Critical (slider marks). **Any other score shows "Unverified band"** (neutral, dashed, with a tooltip) | Severity boundaries were not confirmed, so none are invented |
| R-001 appetite | "Above appetite by 3" everywhere: detail page, register badge, overview, Priority Feed, breach search | Corrects production's "Within Appetite" contradiction. The detail page says so explicitly |
| Priority Feed | Accepted risks excluded; State shown | Corrects production. Ordering follows production's stated rule plus an ID tie-break |
| Activity timeline | Shown **as captured**, with a "Needs review" callout. Entries flagged "Duplicate 'Created'", "Dated before the stated creation" (R-001's breach) and "Not supported by this risk's score" (R-004's breach). Prototype actions appear in a separate "Prototype changes in this session" list | Audit findings, not corrected |
| Reopen | Sets status to REOPENED (accepted or closed risks) | Production status options include "Reopened"; Reopen "withdraws the acceptance" |
| Category spelling | "Third party", as in the production form (production's table showed "Third Party") | Form value used |
| Topbar | The page heading is an `h2`; the shared topbar already renders the page name as the single `h1` | Exactly one `h1`, without changing the shared topbar |
| Imported, created or deleted risks | Kept in memory until refresh | No persistence, by design |

## 5. Functional test results (performed in the browser pane)

| # | Test | Result |
|---|---|---|
| 1 | Direct load `/risks` and `/risks/R-001`; unknown `/risks/R-999` shows "Risk not found" with a way back | PASS |
| 2 | Sidebar entry present and active; Back link and browser Back return to the register | PASS |
| 3 | Tabs switch views; `?view=priority` set and removed | PASS |
| 4 | `status = "OPEN"` → R-003, R-001 ("2 matches", `?q=` set) | PASS |
| 5 | `breach_state = "breached"` → R-001 | PASS |
| 6 | Other queries: `score >= 8`, `impact between 4..5`, `treatment is empty`, `not …`, grouped `( … or … ) and …`, a bare word, `in (…)` all give correct sets. Invalid `score > abc`, `status =`, `status > 3`, unknown field each give a specific error | PASS (Node unit check plus UI) |
| 7 | R-001 detail: "Residual: 15 · High", threshold 12, "Above appetite by 3", plus the breach callout | PASS |
| 8 | Priority Feed: R-001 (OPEN, 15), R-002 (MITIGATING, 8), R-003 (OPEN, 6); R-004 excluded and named in the note | PASS |
| 9 | Keyboard: focus a risk link, press Enter, the detail page opens | PASS |
| 10 | Wizard: Next with Title and Owner empty gives both errors, focus on Title, and an "!" on the step. Typing a title clears its error. Create R-005 (L4 × I5 = 20 Critical, +8 over); overview updates to 5 risks and 2 above appetite | PASS |
| 11 | Edit R-002, then Save: jumps to the Treat step with focus on Treatment ("Choose a treatment.", since it was never audited) | PASS |
| 12 | Delete R-005: blocked until the tick box is checked, then removed. Reopen R-004 sets REOPENED. Cancelling Close on R-003 leaves it unchanged | PASS |
| 13 | Appetite: Cyber set to 15 → preview "every risk is within appetite"; after save, Above appetite = 0 and R-001 within (15 is not greater than 15) | PASS |
| 14 | Import: 3-row CSV (one with a quoted comma, one formula-like, one invalid) → "2 rows ready, 1 refused" with 5 specific reasons; confirmation; R-005 and R-006 added | PASS |
| 15 | Export: CSV and HTML files contain the current list; CSV escapes the comma and writes `'=HYPERLINK(x)` (formula neutralised) | PASS (Blob content inspected) |
| 16 | PDF export (print dialog) | NOT VERIFIED (a print dialog can't be driven) |
| 17 | Network: 0 requests while switching tabs, opening a detail page and going back; 0 non-localhost resources | PASS |

## 6. Accessibility

| Check | Result |
|---|---|
| Exactly one `h1` on `/risks`, `/risks/R-001` and not-found | PASS |
| Skip link: first Tab shows "Skip to main content"; Enter moves focus to `<main>` | PASS |
| Tablist semantics, roving tabindex, ArrowRight/Home with real keys, `aria-controls` / `aria-labelledby` | PASS |
| Risk detail reachable by keyboard (links) | PASS |
| Row actions have specific accessible names and tooltips plus visible text | PASS |
| 8 appetite sliders with distinct `<label>`s and `aria-valuetext` | PASS |
| Table semantics: `th scope="col"`, row headers `th scope="row"`, captions, group headers `scope="rowgroup"` | PASS |
| Status, severity and appetite carry text and an icon, not colour alone | PASS |
| Form errors linked (`aria-invalid`, `aria-describedby`), focus to the first error | PASS |
| Unnamed buttons or links, and unlabelled inputs (register, feed, detail, every dialog, both themes) | PASS: 0 found |
| **Text contrast** (scripted scan of every visible text element, background layers composited; animations disabled during measurement because the hidden pane pauses them) | PASS after fixes: 0 failures on the register, feed, R-001 detail, wizard, appetite, import, confirm and help, in both themes. Fixed during QA: the wizard's error step badge (3.62 → passing, dark) and the orange impact "4" (4.48 → passing, light) |
| Non-text contrast | Control borders use the same page-scoped control-line colour verified at 3.07:1 (dark) and 3.15:1 (light) in the Access Governance QA; the focus ring uses the shared `--focus-ring`. Re-measured on this page: NOT VERIFIED |
| Screen-reader output | NOT VERIFIED |

## 7. Responsive and themes

| Width | Register | Priority Feed | Detail | Notes |
|---|---|---|---|---|
| 1440 | PASS | PASS | PASS | Full table |
| 1280 | PASS (after a fix) | PASS | — | At first the table scrolled 170px inside its card. Fixed: below 1120px of card width the Review column hides (always "—" in the audit data), cell padding tightens and the row actions stack. Table now fits (921/921) |
| 768 | PASS | PASS | PASS | Rows become two-column cards; fixed during QA: stretched L/I badges and stacked actions |
| 390 | PASS | PASS | PASS | Page overflow 0 on every view in both themes; dialogs are full-screen sheets (390×844, footer in view) |

Both themes were checked at every width; themes were switched by setting `data-theme` on the page.

Screenshots in `docs/audits/screenshots/risks-local/`:
- `01-1440-dark-register.jpg`
- `02-1440-light-R-001-above-appetite.jpg`
- `03-1440-light-R-001-timeline-needs-review.jpg`
- `04-1280-dark-priority-feed.jpg`
- `05-1280-light-register.jpg`
- `06-768-dark-register-cards.jpg`
- `07-768-light-R-001-detail.jpg`
- `08-390-dark-priority-feed-cards.jpg`
- `09-390-light-new-risk-validation-sheet.jpg`

## 8. Build, lint and regressions

| Check | Result |
|---|---|
| `npm run lint` | PASS (exit 0) |
| `npm run build` | PASS (the existing warning that the single JavaScript bundle is over Vite's 500 kB advice is unrelated) |
| Console errors on `/risks`, `/risks/R-001` and the pages below | PASS: none |
| Tasks, Approvals, Org Hierarchy, Access Governance, Org Structure load with their headings | PASS |
| Note: Tasks and Org Hierarchy render two `h1`s (topbar plus page) | Existing behaviour, not changed (out of scope) |

## 9. Known limitations

- **State:** in memory only. It is shared between the register and detail pages, and lost on refresh.
- **Severity bands:** labelled only for production-verified scores; other scores show "Unverified band" until production's boundaries are confirmed.
- **Residual with mapped controls:** not modelled (formula unverified; there is no control data).
- **Prototype limits:** Linked asset, Map control and evidence upload are visible but non-functional, with explanations.
- **R-002 and R-003:** treatment, description, creation details and history are unknown ("Not audited").
- **Priority Feed:** the ID tie-break is the prototype's own.
- **Not verified:** PDF export, screen-reader output, and touch devices.

---

## Update — 26 Nov 2026: live search with suggestions

The Risk Register search now matches production's behaviour, re-checked read-only in production on 26 Nov 2026. There is no Search button.

**How it behaves**
- **Results update as you type.** Every complete query is applied immediately and mirrored to `?q=`.
- **Unfinished queries keep the last results.** For example `status =`: the box shows "Keep typing" and a hint like "Add a value after status =", while the last complete results stay on screen.
- **A dropdown suggests the next part**, as production does:
  1. On focus: the 36 production fields, with production's labels, under "Pick a field, or type a word to search everywhere".
  2. After a field: operators for its type, under "How to compare".
  3. After `=`, `!=` or `in (`: known values, under "Which value". For example status gives OPEN, MITIGATING, ACCEPTED, CLOSED, REOPENED.
  4. After a complete condition: and / or / not, under "Add another condition with and / or".
- **Keys:** ↑/↓ move, Enter or Tab picks, and Esc closes the list or, if it is already closed, clears the search.

**Differences from production (deliberate)**
- Choosing "and" inserts a space; production writes `"OPEN"and`.
- A field name on its own counts as unfinished rather than running as a word search.
- Invalid conditions show a hint instead of failing silently.

**Other changes**
- Bare words now search all text fields ("search everywhere").
- Old local names (`id`, `severity`, `type`, `threshold`) still work but are not suggested. Production's keys are suggested instead: `ref`, `risk_rating`, `risk_type`, `risk_appetite_threshold`.

**Tested** in the browser with real key presses:
- Typing "sta" narrows the list to `status`; then ↓ Enter, ↓↓ Enter and ↓ Enter build `status = "OPEN" ` → R-003, R-001, with connectors offered.
- Adding `and impact >= 5` → R-001.
- Esc, Esc clears the search.
- Loading `?q=breach_state = "breached"` → R-001.
- At 390 px the dropdown fits the screen.

`npm run lint` and `npm run build` pass.

**Files**
- New: `src/pages/Risks/RiskSearchBar.jsx`.
- Updated: `riskSearch.js` (production field list, `getRiskSuggestions`), `RiskRegister.jsx` and `Risks.css`.

## Update 26 Nov 2026: design pass

This pass was made so the local page no longer copies production's layout. It changes how the page looks and works, not its data or rules.

**What changed**
- **Risk posture:** a 5×5 likelihood × impact matrix replaces the old stat cards.
  - Each cell is shaded by whether its score is above or within the global appetite (12), and the appetite line is drawn through the grid.
  - Severity bands are not used for shading, because their boundaries are unverified.
  - Only cells that hold risks are buttons. Clicking one filters to `likelihood = L and impact = I`, and clicking it again clears the filter.
  - Next to the matrix: a headline of how many risks are above appetite (with their IDs), stat pills and a legend.
- **Search:** taller and calmer, with sentence-case suggestion headings. The live behaviour (no Search button) is unchanged.
- **Quick filters:** chips for Open, Above appetite, Mitigating, Accepted and Not reviewed, each with a live count. They toggle, report `aria-pressed`, and write the matching query into the search bar and URL.
- **Tabs:** a segmented control with counts.
- **Register rows:**
  - Risk: an ID chip, the title, and "category · owner".
  - Likelihood × impact: 5-step meters.
  - Score vs appetite: a bar on a 0–25 track with an appetite marker and "+N over appetite" / "N below line".

**Checks**
- Contrast: 0 failures on the register, Priority Feed and suggestions, in both themes.
- Layout at 1440, 1280, 768 and 390: no horizontal page scroll. The posture stacks below 900px and the rows become cards below 720px.
- Keyboard: matrix buttons and chips use the page focus ring. The cell aria-label reads, for example, "Likelihood 3, impact 5, score 15, above appetite, 1 risk: R-001".
- `npm run lint` and `npm run build` pass.
- Screenshots: `10-design-1440-dark`, `11-design-1440-light`, `12-design-768`, `13-design-390`.

**Files**
- New: `RiskPosture.jsx`, `RiskRegister.design.css`.
- Updated: `RiskRegister.jsx`.
