import { holderOf, indexRecords, recordsToCsv, statusOf, teamName, typeLabel } from './orgModel.js';

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function save(content, type, name) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}

export function exportCsv(records) {
  return save(`${String.fromCharCode(0xfeff)}${recordsToCsv(records)}`, 'text/csv;charset=utf-8', `org_hierarchy_${today()}.csv`);
}

export function exportHtml(records) {
  const index = indexRecords(records);
  const item = (id) => {
    const record = index.byId.get(id);
    const holder = holderOf(record);
    const kids = index.children.get(id);
    const facts = [typeLabel(record.kind), holder ? holder.name : 'Vacant', record.description, record.code, record.location, teamName(record.teamId), statusOf(record) === 'archived' ? 'Archived' : '']
      .filter(Boolean).map((fact) => `<span>${escapeHtml(fact)}</span>`).join('');
    const head = `<strong>${escapeHtml(record.name)}</strong> ${facts}`;
    return kids.length
      ? `<li><details open><summary>${head} <em>${kids.length} report${kids.length === 1 ? '' : 's'}</em></summary><ul>${kids.map(item).join('')}</ul></details></li>`
      : `<li><div>${head}</div></li>`;
  };
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Organisation Hierarchy</title><style>body{font:14px system-ui,sans-serif;margin:32px;color:#14213d}h1{font-size:22px;margin:0 0 4px}p{color:#5b6b85}ul{list-style:none;padding-left:22px;border-left:1px solid #d7dfeb;margin:4px 0}li{margin:6px 0}summary{cursor:pointer}span{display:inline-block;margin-left:8px;padding:1px 7px;border-radius:99px;background:#edf3fb;color:#34476b;font-size:12px}em{color:#5b6b85;font-size:12px;margin-left:8px}</style><h1>Organisation Hierarchy</h1><p>${records.length} boxes, exported ${today()} from the NVector prototype (sample data).</p><ul>${index.roots.map(item).join('')}</ul>`;
  return save(html, 'text/html;charset=utf-8', `org_hierarchy_${today()}.html`);
}

export function exportPdf() {
  document.body.dataset.orgPrinting = 'true';
  const clear = () => { delete document.body.dataset.orgPrinting; window.removeEventListener('afterprint', clear); };
  window.addEventListener('afterprint', clear);
  window.print();
  window.setTimeout(clear, 1500);
}
