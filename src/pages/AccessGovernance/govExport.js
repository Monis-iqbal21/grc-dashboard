import { permissionLabels, sodCatalogue } from '../../data/accessGovernanceData.js';
import { todayIso } from './govModel.js';

const BOM = String.fromCharCode(0xfeff);
const cell = (value) => {
  let text = String(value ?? '');
  // Spreadsheets run cells that start with = + - @ (or a tab/CR before them) as formulas.
  // A leading apostrophe makes them plain text (OWASP CSV-injection guidance).
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
const toCsv = (rows) => rows.map((row) => row.map(cell).join(',')).join('\r\n');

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

export function exportRules(ruleState, format) {
  if (format === 'json') {
    const data = sodCatalogue.map((rule) => ({ ...rule, enabled: Boolean(ruleState[rule.id]), source: 'built-in' }));
    return save(JSON.stringify({ exported: todayIso(), note: 'Local prototype export', rules: data }, null, 2), 'application/json', `sod_rules_${todayIso()}.json`);
  }
  const rows = [['code', 'name', 'severity', 'enabled', 'permission_a', 'permission_a_name', 'permission_b', 'permission_b_name', 'description', 'source']];
  sodCatalogue.forEach((rule) => {
    const [a, b] = rule.permissions;
    rows.push([rule.id, rule.name, rule.severity === 'block' ? 'Block' : 'Warn', ruleState[rule.id] ? 'yes' : 'no', a, permissionLabels[a], b, permissionLabels[b], rule.description, 'Shipped']);
  });
  return save(`${BOM}${toCsv(rows)}`, 'text/csv;charset=utf-8', `sod_rules_${todayIso()}.csv`);
}

export function exportAudit(events) {
  const rows = [['when', 'who', 'action', 'target', 'why', 'blocked_self_elevation']];
  events.forEach((e) => rows.push([e.at.replace('T', ' '), e.who, e.action, e.target, e.why, e.blocked ? 'yes' : 'no']));
  return save(`${BOM}${toCsv(rows)}`, 'text/csv;charset=utf-8', `access_audit_trail_${todayIso()}.csv`);
}
