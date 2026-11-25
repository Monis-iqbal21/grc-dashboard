import { APPROVALS_TODAY, approvalExportColumns } from '../../data/approvalsData.js';
import { chainSummary, statusLabel, subjectTypeLabel, waitingOn } from './approvalModel.js';

const cellValue = {
  ref: (r) => r.ref,
  title: (r) => r.title,
  status: (r) => statusLabel(r.status),
  subject_type: (r) => subjectTypeLabel(r.subject.type),
  subject_ref: (r) => r.subject.ref,
  due_date: (r) => r.dueDate,
  waiting_on: (r) => waitingOn(r),
  approval_chain: (r) => chainSummary(r),
  valid_from: (r) => r.validFrom,
  valid_until: (r) => r.validUntil,
  validity_days: (r) => (r.validityDays ? String(r.validityDays) : 'No expiry'),
  description: (r) => r.description,
  created_by: (r) => r.createdBy,
  created_at: (r) => r.createdAt.replace('T', ' '),
  updated_at: (r) => r.updatedAt.replace('T', ' '),
};

const filename = (extension) => `approvals_${APPROVALS_TODAY}.${extension}`;

function saveDownload(content, type, name) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

export function exportCsv(rows, columnKeys) {
  const columns = approvalExportColumns.filter((column) => column.required || columnKeys.includes(column.key));
  const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const lines = [
    columns.map((column) => csvCell(column.label)).join(','),
    ...rows.map((row) => columns.map((column) => csvCell(cellValue[column.key](row))).join(',')),
  ];
  saveDownload(`${String.fromCharCode(0xfeff)}${lines.join('\r\n')}`, 'text/csv;charset=utf-8', filename('csv'));
  return filename('csv');
}

export function exportHtml(rows) {
  const columns = approvalExportColumns.filter((column) => ['ref', 'title', 'status', 'subject_ref', 'due_date', 'valid_until'].includes(column.key));
  const body = rows.map((row) => `<tr>${columns.map((column) => (column.key === 'title'
    ? `<td><details><summary>${escapeHtml(row.title)}</summary><p>${escapeHtml(row.description || 'No description.')}</p><p><strong>Approval chain:</strong> ${escapeHtml(chainSummary(row))}</p><p><strong>Waiting on:</strong> ${escapeHtml(waitingOn(row) || '—')}</p></details></td>`
    : `<td>${escapeHtml(cellValue[column.key](row) || '—')}</td>`)).join('')}</tr>`).join('');
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>NVector Approvals</title><style>body{font:14px system-ui,sans-serif;margin:32px;color:#14213d}h1{font-size:22px;margin:0 0 4px}p.meta{color:#5b6b85;margin:0 0 20px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:9px;border:1px solid #d7dfeb;vertical-align:top}th{background:#edf3fb}summary{cursor:pointer;font-weight:600}details p{margin:6px 0 0;white-space:pre-wrap}</style><h1>Approvals</h1><p class="meta">${rows.length} ${rows.length === 1 ? 'request' : 'requests'} · exported ${APPROVALS_TODAY} from the NVector prototype (sample data)</p><table><thead><tr>${columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
  saveDownload(html, 'text/html;charset=utf-8', filename('html'));
  return filename('html');
}

export function exportPdf() {
  document.body.dataset.approvalsPrinting = 'true';
  const clear = () => {
    delete document.body.dataset.approvalsPrinting;
    window.removeEventListener('afterprint', clear);
  };
  window.addEventListener('afterprint', clear);
  window.print();
  window.setTimeout(clear, 1500);
}
