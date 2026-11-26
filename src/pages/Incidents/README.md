# Incidents (design prototype)

A redesign of NVector's Incidents page, built only in this local design project. Production had
**no incidents** when it was audited, so the prototype opens in that same empty state. A switch
loads clearly labelled **fictional demo incidents** so the full experience can be reviewed.
Everything lives in React state in the current browser tab; nothing calls production.

## Run it

```powershell
npm install
npm run dev
```

Then open <http://localhost:5173/incidents>.

**Prototype data switch:**
- **Production state (no incidents)** shows the audited empty state.
- **Demo incidents (fictional)** loads 8 records.
- Incidents you log yourself survive switching. A page refresh clears everything.

## Source of truth

- **Audit:** `docs/audits/INCIDENTS_PRODUCTION_AUDIT.md`
- **Production screenshots:** `docs/audits/screenshots/incidents/`
- **Prototype screenshots:** `docs/audits/screenshots/incidents-local/`

## Where things are

| File | Purpose |
|---|---|
| `src/data/incidentsData.js` | Production option lists (severities, statuses, 24 assets, 4 risks, 4 vendors, 18 group options, 33 export columns, reporting-note wording) and fictional demo incidents |
| `incidentModel.js` | Reporting clock, sort, group, search fields (production's 21) |
| `incidentStore.js` | Local store: starts empty; load/clear demo; create; status, report and note updates |
| `Incidents.jsx` | Register: header, data switch, reporting clocks, search, Group by, table/cards, empty and no-results states |
| `IncidentClockBoard.jsx` | Regulatory reporting clocks (the page's signature element) |
| `IncidentDialogs.jsx` | New Incident form, How to search, Columns to export |
| `IncidentDetail.jsx` | Proposed detail page |
| `incidentExport.js` | Local CSV/HTML/print export of the 33 production columns |
| `Incidents.css` | `--in-*` tokens and components; reuses the Risk Register base and the Vulnerabilities tokens |

## What is production, what is assumed

Every detail-page card carries a provenance tag:

| Tag | Meaning |
|---|---|
| **Production form field** | Seen on the New Incident form |
| **Stored in production · UI not observed** | An export column (e.g. Detected, Contained, Regulator reference) whose entry screen couldn't be seen |
| **Design proposal** | Invented for the prototype |

**Verified and kept as-is:**
- The 11 New Incident fields, with labels, placeholders, defaults, options and max lengths.
- Title is the only required field.
- Severity CRITICAL/HIGH/MEDIUM/LOW; status OPEN/IN_PROGRESS/RESOLVED/CLOSED.
- The CRITICAL (3 days) and HIGH (7 days) reporting-clock notes, with exact wording.
- 21 search fields with their operators and examples.
- 18 Group by options.
- 33 export columns.
- The empty-state wording.

**Assumptions (labelled in the UI):**
- Reference format `INC-NNN`.
- Only CRITICAL/HIGH are regulator-reportable.
- The clock starts at "Logged" and counts as met once "Reported" is set.
- Status moves freely between the four production statuses (transition rules weren't observable).
- Resolved/Closed times are stamped on status change.
- The "Record regulator report" dialog.
- Response notes.
- The response timeline and impact cards being read-only.
- The default "attention" sort (open, then breached/urgent clocks, then severity, then newest).

**Changes from production (audit bugs B1–B10):**
- A distinct no-results state.
- Accurate grouping wording.
- One H1 (the shell's).
- All selects labelled.
- Focus starts on Title and moves to the error.
- An unsaved-changes check.
- Form actions always visible.
- A real not-found page.
- AA contrast.
- Fields grouped under three headings (same 11 fields).
- The vendor multi-select shown as checkboxes.
- A live deadline preview in the reporting note.
