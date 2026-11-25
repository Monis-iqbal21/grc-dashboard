# Access Governance — Local QA and Verification

- **Scope:** the local prototype page `/access-governance` in `D:\work\nvector-dashboard`
- **Date:** 25 November 2026
- **Method:** source comparison with Node scripts, the built-in browser pane (Vite dev server at `localhost:5173`), real key presses for the keyboard tests, and in-page scripts for measurements
- **Production:** not accessed during this pass
- **Commits, pushes, deploys:** none

Result labels: **PASS** (performed and correct), **FAIL** (performed and wrong), **FIXED** (failed, corrected in this pass, then re-tested and passing), **NOT VERIFIED** (not performed or not possible).

---

## 1. Audited snapshot comparison

Sources: `docs/audits/GOVERNANCE_PRODUCTION_AUDIT.md` (§6.3 rule table, §6.5), screenshots `05-sod-rules-tab.jpg` and `07-access-audit-trail-table-redacted.jpg`, and `src/data/accessGovernanceData.js`. The comparison was run as a Node script against the data module, plus a visual check of the two screenshots.

| Check | Result | Evidence |
|---|---|---|
| Exactly 0 organisation units | PASS | `snapshot.units.length === 0` |
| Exactly 8 SoD rules | PASS | `sodCatalogue.length === 8`; 8 rows parsed from the audit table |
| Rule IDs SOD-01 … SOD-08 | PASS | 0 mismatches against the audit table |
| Permission pairs exact, same order | PASS | 0 mismatches (e.g. SOD-01 `risk.approve_treatment` + `risk.create`) |
| Block/Warn classification | PASS | 0 mismatches. Block: 01, 02, 03, 04, 08. Warn: 05, 06, 07 |
| Rule names and descriptions word for word | PASS | 0 mismatches against the audit text and screenshot 05 |
| Audited enabled state | PASS | All 8 `true`. The audit records all eight switches on, labelled "Disable SOD-0x" |
| "Shipped" badge on every rule | PASS | Rendered for all 8 |
| Exactly 0 access-review campaigns | PASS | `snapshot.campaigns.length === 0` |
| Exactly 17 audit events | PASS | `snapshot.events.length === 17` |
| Timestamps | PASS | All 17 match screenshot 07 (dd/mm/yyyy hh:mm:ss converted to ISO without shifting the time) |
| Actor | PASS | "Demo Admin" on all 17, matches screenshot 07 |
| Action | PASS | All 17 match screenshot 07 |
| Reason ("Why"), including typos | PASS | All 17 match screenshot 07, e.g. "erwe", "usr has returned", "user has been left" |
| Target usernames | NOT VERIFIED from saved evidence | The saved screenshot has the Target column blurred for privacy. The values (`maizah_k`, `Khan_nimra592`) match the audit-session page-text capture and the accounts already on the prototype's Users page, but they cannot be re-checked from the saved files |
| No demo records in the snapshot | PASS | 0 snapshot records have a `demo` ID |
| Every demo record is prefixed `demo-` | PASS | Checked for all units, campaigns and events |

No discrepancies found, so the data file was not changed.

## 2. Export file inspection

**How the files were obtained:**
1. The browser pane does not save downloads to disk; searching the user profile after triggering real downloads found nothing.
2. Instead, the exact bytes of each export Blob were read in the browser and their SHA-256 recorded.
3. The same `govExport.js` was then run in Node with the same inputs and the files written to disk.
4. All four on-disk files matched the browser's SHA-256 byte for byte. They were then parsed with an independent RFC 4180 CSV parser and with `JSON.parse`.

**Test state:** Audited snapshot, with SOD-02 switched off. The change reason was deliberately hostile: a leading `=` formula, double quotes, a comma, an embedded newline, and the Unicode characters `– ü ✓`.

| File | Bytes | SHA-256 (browser = disk) | Result |
|---|---|---|---|
| `sod_rules_2026-11-25.csv` | 1708 | `8ad898ee…58790ed` | PASS |
| `sod_rules_2026-11-25.json` | 3074 | `c016195f…dda5ddf` | PASS |
| `access_audit_trail_2026-11-25.csv` (all) | 1486 | `47ff7b7e…1a97d68b` | PASS |
| `access_audit_trail_2026-11-25.csv` (filtered) | 344 | `a1e43d9c…103378f5` | PASS |

### SoD exports

| Check | Result |
|---|---|
| CSV: 8 rows, 10 columns on every row, UTF-8 byte-order mark present | PASS |
| CSV: IDs, names, severities, both permissions and descriptions match the catalogue | PASS (0 mismatches) |
| CSV: enabled column reflects the current state | PASS: `SOD-02:no`, the other seven `yes` |
| CSV: field containing a comma is quoted correctly (SOD-06 description) | PASS |
| JSON: 8 rules, permissions and severities exact, 7 enabled, `off: [SOD-02]` | PASS |

### Audit exports

| Check | Result |
|---|---|
| Unfiltered: button reads **"Export all 18 (CSV)"**; the file has 18 data rows = 17 audited + 1 local | PASS |
| All 17 audited rows in the file match the dataset exactly (time, who, action, target, why) | PASS |
| Filtered (action "Password reset forced" + search "nimra" + from 2026-11-01): the screen shows "4 of 18 events", the button reads **"Export 4 filtered (CSV)"**, and the file has 4 rows that are exactly the displayed events | PASS |
| Escaping: quotes doubled, field wrapped in quotes, the embedded newline kept inside the field, Unicode intact | PASS |
| Formula injection: the reason starting with `=` is written as `'=HYPERLINK(...)` | FIXED |

**Formula-injection fix:** before this pass, values starting with `=`, `+`, `-` or `@` (or a tab or carriage return) were written unchanged, so a spreadsheet would run them as formulas. They are now prefixed with an apostrophe, following OWASP's CSV-injection guidance. This applies to every exported cell. No dependency was added.

**Export label fix:** the export button previously said "Export CSV" or "Export filtered". It now states the scope and count, with a tooltip explaining it ("Exports only the events that match the current filters…" or "Exports every event in the trail, newest first"). It is also disabled when the filters match nothing.

Opening the files in Excel, Sheets or Numbers: NOT VERIFIED. No spreadsheet application was used; behaviour is based on the parsed file contents.

## 3. Temporary-state behaviour (exact)

Sequence run on the Audited snapshot, using the real sidebar links for navigation:

| Step | Overview (units / rules enforced / open reviews / events) | Local changes |
|---|---|---|
| 1–3. Turn SOD-03 off, create "QA Unit", launch a campaign | 1 / 7 of 8 / 1 / 20 | Present |
| Switch to another tab on the page and back | 1 / 7 of 8 / 1 / 20 | **Kept** |
| Back/Forward between tabs (same page) | — | **Kept** (the page stays mounted) |
| 4. Sidebar → Tasks | — | — |
| 5. Sidebar → Access Governance | 0 / 8 of 8 / 0 / 17 | **Lost**; the dataset also resets to Audited snapshot |
| 6. Create a unit, then refresh | Before 1 / 8 of 8 / 0 / 18 → after 0 / 8 of 8 / 0 / 17 | **Lost** (the `?tab=` value survives) |
| 7. Create a unit, switch to Extended demo, switch back | Snapshot back to 0 / 8 of 8 / 0 / 17 | **Lost** in both directions. A message says so |

**Copy that overstated persistence (FIXED):**
- **Footer:** said "Changes stay in this browser tab". It now reads: "Your changes are temporary: they last while you stay on this page (including switching tabs), and are lost if you leave Access Governance, refresh, or switch sample data. Nothing is sent to production."
- **Campaign drawer:** said "This campaign exists only in this browser tab". It now says the campaign "is temporary and disappears if you leave or refresh the page".
- **Verify dialog:** "in this browser tab" changed to "currently shown on this page".

No storage or persistence was added.

## 4. Interaction tests

| Test | Result | Notes |
|---|---|---|
| Rule change opens a confirmation (Enter or Space on a switch, and click) | PASS | Title "Turn off SOD-0x?" / "Turn on SOD-0x?" |
| Current and proposed state shown | PASS | e.g. "Changes from Off to Enforced" |
| Reason required; 14 characters rejected, 15 accepted | PASS | Boundary tested with exactly 14 and exactly 15 characters |
| Explicit checkbox required even when the reason is valid | PASS | The dialog stays open with a checkbox error |
| Rule state after confirming | PASS | `aria-checked="false"`, label "Off", overview 7 of 8 |
| Matching local audit event | PASS | "SoD rule disabled · SOD-04 · <reason>", tagged "This session" |
| Unit create: empty name shows an error, not a disabled button | PASS | Inline error linked to the field, plus a summary |
| Unit create with kind and parent | PASS | "QA Payments Ops", Asset Group, under Payments |
| Duplicate name rejected | PASS | "A unit called "Payments" already exists…" |
| Parent cycle prevention | PASS | Editing Finance & Treasury leaves out itself, Payments, Cardholder data environment and QA Payments Ops |
| Unit edit (rename) and remove (sub-units move up) | PASS | Audit events: Org unit created, updated, removed |
| Campaign validation | PASS | Name, scope, named reviewers and a past due date each give their own error |
| Review step, Back keeps values, Launch | PASS | Notice shown, event logged, overview updated |
| Campaign detail drawer | PASS | Progress, details, scope tags, status |
| Reminder action | FIXED | See below |
| Tamper-evidence labelling | PASS | "Local simulation" badge; text says "simple, non-cryptographic checksum… does not contact production…"; result says "Chain intact (local demo)… Not a cryptographic verification." |

**Reminder fix:** the button said "Send reminder" and the event read "Review reminder sent". The button is now "Log a reminder", with a note that "Logging a reminder only adds an entry to the access audit trail. No email or notification is sent." The event is "Review reminder logged … Recorded locally; no message was sent." The Reminders field hint in the launch form no longer says reminders are "sent".

## 5. Accessibility and contrast

### Keyboard and semantics (real key presses)

| Check | Result |
|---|---|
| Tablist is a single Tab stop; Left/Right wrap; Home and End work | PASS |
| Fast arrow-key sequences select the correct tab | FIXED |
| Tab from the tablist moves into the panel | PASS |
| Segmented radio groups (sample data, rule filter, campaign filter) are one Tab stop with arrow-key selection | FIXED |
| Focus is visible: browser `:focus-visible` on every focused control; ring colour vs surface 7.71:1 dark, 5.68:1 light | PASS |
| Dialog traps Tab and Shift+Tab | PASS: reason → checkbox → Cancel → Turn off → Close → reason, and backwards |
| Escape closes the top dialog, the page becomes interactive again (`#root` no longer inert), and focus returns to the opener | PASS |
| Focus falls back sensibly when the opener no longer exists (first unit created) | PASS: goes to the active tab |
| Icon-only controls have names | PASS: 0 unnamed buttons or switches on 4 tabs and 7 dialogs, both themes |
| Form fields have labels | PASS: 0 unlabelled inputs |
| Switches expose state | PASS: `role="switch"`, `aria-checked`, `aria-describedby` → "Enforced"/"Off" |
| Sortable columns expose sort direction | PASS: `aria-sort` none/ascending/descending |
| Form errors linked to their fields | FIXED |
| Actual screen-reader announcements (NVDA, VoiceOver) | NOT VERIFIED: no screen reader available |

Detail of the three fixes:
- **Tab arrow keys:** the handler used the last rendered tab, which lags behind the URL update, so a fast Left then Right could skip a tab. It now reads the position from the focused tab.
- **Radio groups:** each option was its own Tab stop. They now use the standard pattern of one Tab stop per group and arrow keys to move.
- **Form errors:** the name, reason, campaign and due-date fields were already linked to their errors with `aria-describedby`. The rule dialog's confirmation checkbox had no linked error and the audit date range's error wasn't linked; both are now associated with their fields.

### Text contrast (WCAG AA 4.5:1; 3:1 for large text)

Every visible text element was measured by script, with background layers and opacity composited:
- the 4 tabs, Extended demo data, both themes
- 7 dialog states in both themes: unit form with errors, rule dialog with errors, campaign set-up with errors, campaign review, campaign drawer, verify (intro and result), and a notice

**Measurement artifacts (not real failures):** the browser pane runs as a hidden page, so CSS entry animations and transitions pause. The first dialog pass therefore measured 1:1 everywhere (dialog stuck at opacity 0), and one deselected card measured 4.495:1 mid-transition. Re-measured with animations and transitions disabled only for the measurement.

| Finding | Theme | Before | After |
|---|---|---|---|
| Primary button white text (shared `--blue-primary`) | Dark | 4.49 | FIXED: ≥ 4.5 (page-only darker mix in dark) |
| Error-summary links (red on red tint) | Dark | 4.41 | FIXED: link text now primary colour with a red underline |
| "Turn off rule" danger button | Dark | 3.62 | FIXED: darker red fill in dark |
| All other text: about 480 elements on the tabs plus about 190 in dialogs, per theme | Both | ≥ 4.5 | PASS |

**Final scan:** 0 failures on all 4 tabs and all dialog states, in both themes.

### Non-text contrast (WCAG 1.4.11, 3:1)

| Component | Dark before → after | Light before → after |
|---|---|---|
| Switch On track vs surface | 8.19 (PASS) | 6.11 (PASS) |
| Switch On thumb vs track | 2.20 → 8.19 (FIXED) | 6.11 (PASS) |
| Switch Off border vs surface | 1.20 → 3.07 (FIXED) | 1.26 → 3.15 (FIXED) |
| Switch Off thumb vs track | 13.65 → 3.07* | 1.41 → 3.15 (FIXED) |
| Search, select, date-range and filter-chip borders | 1.20 → 3.07 (FIXED) | 1.26–1.45 → 3.15 (FIXED) |
| Active tab underline | 4.01 (PASS) | 5.68 (PASS) |
| Focus ring | 7.71 (PASS) | 5.68 (PASS) |

\* The Off track is now transparent with a visible border, so the Off thumb sits on the surface.

The fix is one page-scoped colour, `--gov-control-line`, applied to control borders and the Off switch. The shared tokens such as `--input-border` were not changed.

## 6. Responsive and theme results

Horizontal overflow was measured as `scrollWidth − innerWidth` on every tab in both themes (≤ 0 means no overflow; −15 is the vertical scrollbar).

| Width | Dark | Light | Notes |
|---|---|---|---|
| 1440 | PASS (≤ 0 on all tabs) | PASS | Screenshots 01, 02 |
| 1280 | PASS | PASS | Screenshots 03, 04 |
| 768 | PASS | PASS | Tab strip scrolls with a right-edge fade. Screenshots 05, 06 |
| 390 | PASS: 0 on all 4 tabs × both datasets × both themes (16 checks) | PASS | Stacked cards. Dialogs open as full-screen sheets (390×844, footer in view). Screenshots 07–10 |

Screenshots are in `docs/audits/screenshots/access-governance-local/`:

| File | Shows |
|---|---|
| `01-1440-dark-sod-demo.jpg` | SoD rules at 1440, dark |
| `02-1440-light-sod-demo.jpg` | SoD rules at 1440, light |
| `03-1280-dark-audit-demo.jpg` | Audit trail at 1280, dark ("Export all 18 (CSV)" label) |
| `04-1280-light-audit-demo.jpg` | Audit trail at 1280, light |
| `05-768-dark-reviews-demo.jpg` | Reviews as cards at 768, dark |
| `06-768-light-reviews-demo.jpg` | Reviews as cards at 768, light |
| `07-390-dark-sod-cards.jpg` | Phone rule cards with the new Off switch, dark |
| `08-390-light-audit-cards.jpg` | Phone audit cards, light |
| `09-390-light-launch-campaign-sheet.jpg` | Launch-campaign full-screen sheet, light |
| `10-390-dark-rule-change-sheet-errors.jpg` | Rule-change sheet with errors, dark |

Screenshots of dialogs were taken with entry animations disabled for the reason above. Themes were switched by setting `data-theme` on the page, so the app's saved preference was not touched. The light-theme screenshot at 1280 was retaken after the first capture was mid-transition.

**Not verified:**
- real touch devices
- the Tab key at 390 and 768 (the keyboard tests ran at 1440)

## 7. Regression, console, network, lint and build

| Check | Result |
|---|---|
| `/access-governance` loads | PASS |
| `/admin/governance` → `/access-governance` | PASS |
| `?tab=` survives refresh | PASS (`?tab=units` and `?tab=audit` after reload) |
| Browser Back/Forward between tabs | PASS: reviews → back → sod → back → units → forward → sod |
| Sidebar navigation to and from the page | PASS (real clicks on "Tasks" and "Access Governance") |
| Console errors on Access Governance, Tasks, Approvals, Org Hierarchy | PASS: none (only Vite connect messages and the React DevTools notice) |
| Network requests while using the page (tabs, demo switch, drawer, verify) | PASS: 0 new requests; 0 non-localhost requests |
| Tasks ("Task Register", 6 rows), Approvals (renders list), Org Hierarchy (34 tree items) | PASS |
| `npm run lint` | PASS (exit 0, no warnings) |
| `npm run build` | PASS (built; the existing warning that the single JavaScript bundle is 950 kB, over Vite's 500 kB advice, is unrelated to this page) |

**Testing note (not a defect):** during QA the page twice jumped to `/settings`. This was traced to the test script itself: a generic `[role=menuitem]` selector matched the hidden sidebar account menu and clicked its "Settings" item. Selectors were scoped to `.gov-menu`, and it did not recur.

## 8. Remaining limitations

- All state is temporary and in memory; this is now stated accurately on the page.
- Export files were verified by matching hashes and parsing, not by opening them in a spreadsheet application.
- No real screen reader was used.
- Target usernames in the snapshot cannot be re-checked from the saved, redacted audit screenshot.
- The tamper-evidence check is a non-cryptographic local simulation, labelled as such.
- The dark-theme primary-button fix is local to this page. Other pages that use the same shared `--blue-primary` with white text may have the same 4.49:1 result; they were not changed, being out of scope.
- The 768 tab strip fades only on the right edge. When scrolled, the left tab is visibly cut off, which itself signals more content, but there is no left fade.

## Files changed in this QA pass

- `src/pages/AccessGovernance/govExport.js`: formula-injection guard.
- `src/pages/AccessGovernance/AuditPanel.jsx`: export label, scope tooltip and disabled state; date-range error linked to its field.
- `src/pages/AccessGovernance/AccessGovernance.jsx`:
  - tab arrow-key fix
  - radio-group keys on the sample-data switch
  - footer persistence copy
  - reminder event and notice wording
- `src/pages/AccessGovernance/CampaignDialogs.jsx`: "Log a reminder" label and note; reminder hint; temporary-campaign copy.
- `src/pages/AccessGovernance/RuleChangeDialog.jsx`: confirmation-checkbox error linked to the checkbox.
- `src/pages/AccessGovernance/SodPanel.jsx`, `src/pages/AccessGovernance/ReviewsPanel.jsx`: radio-group keyboard pattern.
- `src/pages/AccessGovernance/govModel.js`: `radioGroupKeys` helper.
- `src/pages/AccessGovernance/VerifyDialog.jsx`: wording.
- `src/pages/AccessGovernance/AccessGovernance.css`:
  - contrast fixes: primary and danger buttons in dark, error-summary links, selected-choice hint
  - `--gov-control-line` control borders
  - switch Off/On states
- **Added:** this report and 10 screenshots in `docs/audits/screenshots/access-governance-local/`.
- **Unchanged:** the data file, the shared sidebar and topbar, Tasks, Approvals, Org Hierarchy, the shared tokens, and dependencies.

Nothing was committed, pushed or deployed.
