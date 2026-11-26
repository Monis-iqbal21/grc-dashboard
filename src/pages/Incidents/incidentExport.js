import { clockOf, riskOf, statusLabel } from './incidentModel.js';

/* Local-only export of the 33 production columns. Files are generated in the browser. */
const valueFor = (i, c) => {
  const clock = clockOf(i);
  return ({
    'Incident ID': i.ref, Title: i.title, Description: i.description, Severity: i.severity, Domain: i.domain, 'Affected system': i.affectedSystem,
    Owner: i.owner, Status: statusLabel(i.status), 'Logged at': i.loggedAt, 'Resolved at': i.resolvedAt, 'Closed at': i.closedAt, Detected: i.detectedAt,
    Contained: i.containedAt, Recovered: i.recoveredAt, 'Is reportable': clock.reportable ? 'yes' : 'no', 'Reporting deadline': clock.deadline ?? '',
    'Reported at': i.reportedAt, 'Reporting breached': clock.breached ? 'yes' : 'no', 'Regulator reference': i.regulatorRef, 'Records affected': i.recordsAffected,
    'Downtime (minutes)': i.downtimeMinutes, 'Estimated cost': i.estimatedCost, 'Lessons learned': i.lessonsLearned, 'Linked risk': riskOf(i.linkedRisk)?.ref ?? '',
    'Linked control': i.linkedControl, 'Linked asset': i.linkedAsset, 'Linked vendors': i.vendors.join(';'), 'Created by': i.createdBy, 'Created at': i.createdAt, 'Updated at': i.updatedAt,
  })[c] ?? '';
};
export function exportIncidents(format, list, cols) {
  const cell = (v) => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const rows = list.map((i) => cols.map((c) => valueFor(i, c)));
  const save = (content, type, name) => { const url = URL.createObjectURL(new Blob([content], { type })); const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); return name; };
  if (format === 'csv') return save(String.fromCharCode(0xfeff) + [cols, ...rows].map((r) => r.map(cell).join(',')).join('\r\n'), 'text/csv;charset=utf-8', 'incidents.csv');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Incidents</title><style>body{font:13px system-ui;margin:24px}table{border-collapse:collapse}th,td{border:1px solid #c9d3e3;padding:6px 8px;text-align:left;vertical-align:top}</style></head><body><h1>Incidents</h1><p>Prototype export · ${list.length} incidents</p><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
  if (format === 'html') return save(html, 'text/html;charset=utf-8', 'incidents.html');
  const w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); w.print(); }
  return 'print view';
}

