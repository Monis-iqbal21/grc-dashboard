import { appetiteOf, bandOf, scoreOf, statusLabel, todayIso } from './riskModel.js';
import { importOptionalColumns, importRequiredColumns } from '../../data/risksData.js';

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
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}

const columns = ['id', 'title', 'category', 'owner', 'likelihood', 'impact', 'score', 'severity', 'residual', 'threshold', 'appetite', 'status', 'treatment', 'review_date'];
const row = (r, appetite) => {
  const a = appetiteOf(r, appetite);
  return [r.id, r.title, r.category, r.owner, r.likelihood, r.impact, scoreOf(r), bandOf(scoreOf(r)) ?? 'Unverified band', a.residual, a.threshold, a.breached ? `Above by ${a.over}` : 'Within', statusLabel(r.status), r.treatment ?? '', r.reviewDate ?? ''];
};

export function exportRisks(risks, appetite, format) {
  const stamp = todayIso();
  if (format === 'csv') return save(`${BOM}${toCsv([columns, ...risks.map((r) => row(r, appetite))])}`, 'text/csv;charset=utf-8', `risk_register_${stamp}.csv`);
  if (format === 'html') {
    const body = risks.map((r) => `<tr>${row(r, appetite).map((v) => `<td>${escapeHtml(v)}</td>`).join('')}</tr>`).join('');
    const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Risk Register</title><style>body{font:14px system-ui,sans-serif;margin:32px;color:#14213d}table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #d7dfeb;padding:6px 8px;text-align:left}th{background:#edf3fb}p{color:#5b6b85}</style><h1>Risk Register</h1><p>${risks.length} risks, exported ${stamp} from the NVector prototype (demo data).</p><table><thead><tr>${columns.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
    return save(html, 'text/html;charset=utf-8', `risk_register_${stamp}.html`);
  }
  document.body.dataset.rkPrinting = 'true';
  const clear = () => { delete document.body.dataset.rkPrinting; window.removeEventListener('afterprint', clear); };
  window.addEventListener('afterprint', clear);
  window.print();
  window.setTimeout(clear, 1500);
  return null;
}

export function downloadTemplate() {
  const header = [...importRequiredColumns, ...importOptionalColumns];
  const example = ['Example - End-of-life PHP version', 'Cyber', 'Accountable person or team', '3', '3', 'Mitigate', 'Open', 'Example row, replace before importing'];
  return save(`${BOM}${toCsv([header, example])}`, 'text/csv;charset=utf-8', 'risk_import_template.csv');
}

/** Minimal RFC 4180 parser for the local import preview. */
export function parseCsv(text) {
  const src = text.replace(new RegExp(`^${BOM}`), '');
  const rows = [];
  let rowCells = []; let field = ''; let quoted = false;
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (quoted) {
      if (c === '"') { if (src[i + 1] === '"') { field += '"'; i += 1; } else quoted = false; } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { rowCells.push(field); field = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && src[i + 1] === '\n') i += 1; rowCells.push(field); rows.push(rowCells); rowCells = []; field = ''; }
    else field += c;
  }
  if (field || rowCells.length) { rowCells.push(field); rows.push(rowCells); }
  return rows.filter((r) => r.some((v) => v.trim()));
}
