# Vulnerabilities (design prototype)

A redesign of NVector's Vulnerabilities page, built only in this local design project
(`D:\work\nvector-dashboard`). It never talks to production: all data is mock data from the
audit, and every "write" (create, edit, raise an exception or task, add to the risk register,
bulk actions, import, delete) changes in-memory state only. A page refresh restores the
audited snapshot.

## Run it

```powershell
npm install
npm run dev
```

Then open <http://localhost:5173/vulnerabilities>. A finding's detail page is at
`/vulnerabilities/29` (VUL-002), `/28` (VUL-001) and `/30` (VUL-003).

## Where things are

| File | Purpose |
|---|---|
| `src/data/vulnerabilitiesData.js` | Audited findings, options, verified priority factors, SLA defaults, export/import columns |
| `vulnModel.js` | Priority (verified factors only), SLA/due dates, sorting, grouping, quick filters |
| `vulnSearch.js` | Field · symbol · value search for findings (`q`) and assets (`asset_q`), with suggestions |
| `vulnStore.js` | In-memory store shared by the register, detail and Programme views |
| `Vulnerabilities.jsx` | Register and Programme tabs, runway, quick filters, table/cards, bulk bar |
| `VulnDetail.jsx` | Finding detail: priority chain, sections, History / Comments / Retests |
| `VulnProgramme.jsx` | Remediation metrics, aging, opened vs closed, SLA window editor |
| `VulnDialogs.jsx`, `VulnActions.jsx` | New/Edit form, Import, Help, Export columns, +Risk, +Task, exception and delete confirmations, bulk dialogs |
| `Vulnerabilities.css` | Page tokens (`--vn-*`, dark default + light override) and components |

It reuses the Risk Register's modal, field, toast and search-bar components (`../Risks`).

## Ground rules followed

- **Source of truth:** `docs/audits/VULNERABILITIES_PRODUCTION_AUDIT.md` (revision 2).
- **Priority** uses only the weights production showed. Any other value displays "Unverified" rather than a guessed score.
- **"Today"** is pinned to 25 Nov 2026 (`AUDIT_TODAY`), so SLA text matches the audit.
- **Production bugs B1–B17 are fixed here**, including:
  - Critical/High cards filter, toggle and show a pressed state
  - Clear filters clears both searches
  - every sort reverses correctly
  - +Exc asks before acting
  - rows are keyboard links
  - one H1
  - AA contrast
  - no horizontal table scrolling
  - a stable asset hint
  - Group by Asset uses names
  - the filtered empty state says a filter matched nothing
- **Screenshots** are in `docs/audits/screenshots/vulnerabilities-local/`.
