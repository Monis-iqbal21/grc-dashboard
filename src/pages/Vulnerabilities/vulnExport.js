import { importColumns } from '../../data/vulnerabilitiesData.js';
import { assetOf, criticalityOf, dueOf, exposureLabel, priorityOf, severityLabel, sourceLabel, statusLabel, todayIso } from './vulnModel.js';

/* Local-only exports: files are generated in the browser from prototype data. Nothing is uploaded. */

const BOM = String.fromCharCode(0xfeff);
const cell = (value) => {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`; // spreadsheet formula-injection guard
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
const toCsv = (rows) => rows.map((row) => row.map(cell).join(',')).join('\r\n');
const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function save(content, type, name) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}

const valueFor = (f, column, policy) => {
  const a = assetOf(f);
  switch (column) {
    case 'Ref': return f.ref;
    case 'Title': return f.title;
    case 'Severity': return severityLabel(f.severity);
    case 'Status': return statusLabel(f.status);
    case 'Exposure': return exposureLabel(f.exposure);
    case 'Tags': return f.tags.join(';');
    case 'CVE': return f.cve;
    case 'CVSS score': return f.cvss;
    case 'CVSS vector': return f.cvssVector;
    case 'Kev': return f.kev ? 'yes' : 'no';
    case 'Epss': return f.epss;
    case 'Priority score': return priorityOf(f).score ?? 'Unverified';
    case 'Asset': return f.asset;
    case 'Asset label': return a?.ref ?? '';
    case 'Asset criticality': return criticalityOf(f).value ?? '';
    case 'IP address': return f.ip;
    case 'Port': return f.port;
    case 'Service': return f.service;
    case 'Business unit': return f.businessUnit;
    case 'Assigned to': return f.assignedTo;
    case 'Assigned to email': return f.assigneeEmail;
    case 'First seen': return f.firstSeen;
    case 'Last seen': return f.lastSeen;
    case 'Due date': return dueOf(f, policy) ?? '';
    case 'Remediated at': return f.remediatedAt;
    case 'Source': return sourceLabel(f.source);
    case 'External ID': return f.findingId;
    case 'Scanner ID': return f.scannerId;
    case 'Linked task': return f.task;
    case 'Linked exception': return f.exception;
    case 'Linked risk': return f.risk;
    case 'False positive reason': return f.falsePositiveReason;
    case 'Description': return f.description;
    case 'Remediation notes': return f.remediationNotes;
    case 'Created at': return f.createdAt;
    case 'Updated at': return f.updatedAt;
    default: return '';
  }
};

/** Returns the filename that was generated (PDF opens the print dialog instead). */
export function exportFindings(format, findings, columns, policy) {
  const stamp = todayIso();
  const rows = findings.map((f) => columns.map((c) => valueFor(f, c, policy)));
  if (format === 'csv') return save(BOM + toCsv([columns, ...rows]), 'text/csv;charset=utf-8', `vulnerabilities-${stamp}.csv`);
  const table = `<table><thead><tr>${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${escapeHtml(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Vulnerabilities ${stamp}</title><style>body{font:13px system-ui,sans-serif;margin:24px;color:#0b1730}table{border-collapse:collapse;width:100%}th,td{border:1px solid #c9d3e3;padding:6px 8px;text-align:left;vertical-align:top}th{background:#eef3fb}</style></head><body><h1>Vulnerabilities</h1><p>Prototype export · ${stamp} · ${findings.length} findings</p>${table}</body></html>`;
  if (format === 'html') return save(html, 'text/html;charset=utf-8', `vulnerabilities-${stamp}.html`);
  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); w.focus(); w.print(); }
  return 'print view';
}

export function downloadTemplate() {
  return save(BOM + toCsv([importColumns.map(([name]) => name)]), 'text/csv;charset=utf-8', 'nvector-vulnerability-import-template.csv');
}

/** Minimal CSV parser (quoted fields, commas, CRLF). */
export function parseCsv(text) {
  const rows = []; let row = []; let field = ''; let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i += 1; } else if (c === '"') quoted = false; else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim()));
}
