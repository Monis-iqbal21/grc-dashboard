import { AUDIT_TODAY, closedStatuses, criticalities, exposures, inventoryAssets, priorityFactors, severities, sources, statuses } from '../../data/vulnerabilitiesData.js';

export const cx = (...names) => names.filter(Boolean).join(' ');
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const todayIso = () => AUDIT_TODAY;

const labelFrom = (list) => (value) => list.find((o) => o.value === value)?.label ?? (value ? String(value) : '');
export const severityLabel = labelFrom(severities);
export const statusLabel = labelFrom(statuses);
export const exposureLabel = labelFrom(exposures);
export const criticalityLabel = labelFrom(criticalities);
export const sourceLabel = (v) => (v === 'manual' ? 'Manual entry' : labelFrom(sources)(v));

export const severityRank = { critical: 5, high: 4, medium: 3, low: 2, info: 1 };
export const statusOrder = statuses.map((s) => s.value);
export const isOpen = (f) => !closedStatuses.includes(f.status);

export const assetOf = (f) => inventoryAssets.find((a) => a.name.toLowerCase() === String(f.asset ?? '').trim().toLowerCase()) ?? null;
/** The finding's own criticality wins; otherwise the inventory's ("from the inventory"). */
export function criticalityOf(f) {
  if (f.assetCriticality) return { value: f.assetCriticality, from: 'finding' };
  const asset = assetOf(f);
  return asset?.criticality ? { value: asset.criticality, from: 'inventory' } : { value: null, from: null };
}

/* ---------- Dates ---------- */
const DAY = 86400000;
const toDate = (iso) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);
export const addDays = (iso, days, businessDays = false) => {
  const d = toDate(iso);
  if (!businessDays) return new Date(d.getTime() + days * DAY).toISOString().slice(0, 10);
  let left = days;
  while (left > 0) { d.setUTCDate(d.getUTCDate() + 1); const wd = d.getUTCDay(); if (wd !== 0 && wd !== 6) left -= 1; }
  return d.toISOString().slice(0, 10);
};
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY);
export const formatDate = (iso) => (iso ? new Intl.DateTimeFormat('en-US', { month: 'numeric', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(toDate(iso)) : '—');
export const formatDateTime = (iso) => (iso ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '—');
export const monthLabel = (iso) => new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(toDate(iso));

/* ---------- SLA ---------- */
/** "A finding with no severity gets no deadline." Dates typed by hand win over the policy. */
export function dueOf(f, policy) {
  if (f.dueManual) return f.dueManual;
  const window = policy.windows[f.severity];
  if (!window || !f.firstSeen) return null;
  return addDays(f.firstSeen, window, policy.businessDays);
}
export function slaOf(f, policy) {
  const due = dueOf(f, policy);
  if (!isOpen(f)) return { due, state: 'closed', days: null, text: statusLabel(f.status) };
  if (!due) return { due, state: 'none', days: null, text: 'No deadline' };
  const days = daysBetween(todayIso(), due);
  if (days < 0) return { due, state: 'breached', days, text: `${-days}d overdue` };
  if (days === 0) return { due, state: 'today', days, text: 'Due today' };
  return { due, state: days <= 7 ? 'soon' : 'ok', days, text: `${days}d left` };
}

/* ---------- Priority (verified factors only) ---------- */
export function priorityOf(f) {
  const crit = criticalityOf(f);
  const steps = [
    { key: 'severity', label: 'Severity', value: severityLabel(f.severity) || 'Not set', factor: priorityFactors.severityBase[f.severity] ?? null, kind: 'base', hint: 'The starting weight; everything after this scales it.' },
    { key: 'exposure', label: 'Exposure', value: exposureLabel(f.exposure) || 'Unknown', factor: priorityFactors.exposure[f.exposure] ?? null, kind: 'x', hint: 'How reachable the affected thing is.' },
    { key: 'criticality', label: 'Asset criticality', value: crit.value ? criticalityLabel(crit.value) : 'Not set', factor: priorityFactors.criticality[crit.value] ?? null, kind: 'x', hint: 'What the business loses if this asset is affected.' },
    { key: 'exploit', label: 'Exploit signal', value: f.kev ? 'On the KEV list' : f.epss != null ? `EPSS ${f.epss}` : 'No exploit data', factor: !f.kev && f.epss == null ? priorityFactors.exploitNone : null, kind: 'x', hint: 'Whether anybody is exploiting this, not whether they could.' },
  ];
  let running = 1;
  let verified = true;
  steps.forEach((s) => {
    if (s.factor == null) { verified = false; s.running = null; return; }
    running = s.kind === 'base' ? s.factor : running * s.factor;
    s.running = verified ? Math.round(running) : null;
  });
  return { score: verified ? Math.round(running) : null, steps, verified };
}

/* ---------- Views ---------- */
export function summaryOf(findings, policy) {
  const open = findings.filter(isOpen);
  return {
    active: open.length,
    critical: open.filter((f) => f.severity === 'critical').length,
    high: open.filter((f) => f.severity === 'high').length,
    kev: open.filter((f) => f.kev).length,
    breached: open.filter((f) => slaOf(f, policy).state === 'breached').length,
    dueToday: open.filter((f) => slaOf(f, policy).state === 'today').length,
    reopened: findings.filter((f) => f.status === 'reopened').length,
  };
}

/** Quick filters. Each is a real filter (production's Critical/High cards did not filter). */
export const quickFilters = [
  { key: 'critical', label: 'Critical', test: (f) => isOpen(f) && f.severity === 'critical', count: 'critical', tone: 'critical' },
  { key: 'high', label: 'High', test: (f) => isOpen(f) && f.severity === 'high', count: 'high', tone: 'high' },
  { key: 'kev', label: 'Known exploited', test: (f) => isOpen(f) && f.kev, count: 'kev', tone: 'critical' },
  { key: 'breached', label: 'SLA breached', test: (f, p) => slaOf(f, p).state === 'breached', count: 'breached', tone: 'critical' },
  { key: 'today', label: 'Due today', test: (f, p) => slaOf(f, p).state === 'today', count: 'dueToday', tone: 'medium' },
  { key: 'reopened', label: 'Reopened', test: (f) => f.status === 'reopened', count: 'reopened', tone: 'medium' },
];

/** Sort keys mirror production's URL keys; directions are correct (production's CVSS/Priority/Severity/Status/Asset were not). */
export const sortValue = {
  ref: (f) => f.ref,
  title: (f) => f.title.toLowerCase(),
  severity: (f) => severityRank[f.severity] ?? 0,
  asset: (f) => String(f.asset ?? '').toLowerCase(),
  ip: (f) => String(f.ip ?? '').split('.').map((n) => n.padStart(3, '0')).join('.'),
  cvss: (f) => f.cvss ?? -1,
  priority: (f) => priorityOf(f).score ?? -1,
  due: (f, p) => dueOf(f, p) ?? '9999',
  status: (f) => statusOrder.indexOf(f.status),
};
/** `sort` is `key` (ascending) or `-key` (descending). Default: priority, highest first. */
export function sortFindings(list, sort, policy) {
  const desc = sort.startsWith('-');
  const key = sort.replace(/^-/, '');
  const get = sortValue[key] ?? sortValue.priority;
  return [...list].sort((a, b) => {
    const x = get(a, policy); const y = get(b, policy);
    const c = x < y ? -1 : x > y ? 1 : 0;
    return (desc ? -c : c) || a.ref.localeCompare(b.ref);
  });
}

/** Group keys and labels (production order). Asset groups use names, not refs. */
export function groupKeyOf(f, by, policy) {
  const month = (iso) => (iso ? monthLabel(iso) : 'Not set');
  switch (by) {
    case 'asset': return f.asset || 'Not set';
    case 'asset_criticality': { const c = criticalityOf(f); return c.value ? criticalityLabel(c.value) : 'Not set'; }
    case 'assigned_to': return f.assignedTo || 'Not set';
    case 'business_unit': return f.businessUnit || 'Not set';
    case 'created': return month(f.createdAt);
    case 'cvss_vector': return f.cvssVector || 'Not set';
    case 'exposure': return exposureLabel(f.exposure) || 'Not set';
    case 'finding_id': return f.findingId || 'Not set';
    case 'first_seen': return month(f.firstSeen);
    case 'ip': return f.ip || 'Not set';
    case 'kev': return f.kev ? 'Yes' : 'No';
    case 'last_seen': return month(f.lastSeen);
    case 'updated': return month(f.updatedAt);
    case 'port': return f.port || 'Not set';
    case 'remediated_at': return month(f.remediatedAt);
    case 'due_date': return month(dueOf(f, policy));
    case 'source': return sourceLabel(f.source);
    case 'scanner_id': return f.scannerId || 'Not set';
    case 'service': return f.service || 'Not set';
    case 'severity': return severityLabel(f.severity) || 'Not set';
    case 'status': return statusLabel(f.status);
    default: return '';
  }
}

export const nextRef = (findings) => `VUL-${String(Math.max(0, ...findings.map((f) => Number(f.ref.slice(4)) || 0)) + 1).padStart(3, '0')}`;
export const nowIso = () => new Date().toISOString();
