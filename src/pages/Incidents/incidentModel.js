import { DEMO_NOW, assetOptions, reportingClockDays, riskOptions } from '../../data/incidentsData.js';
import { createSearch } from '../Vulnerabilities/vulnSearch.js';

export const cx = (...names) => names.filter(Boolean).join(' ');
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const nowIso = () => DEMO_NOW;
export const todayIso = () => DEMO_NOW.slice(0, 10);

const HOUR = 3600000;
export const isOpen = (i) => i.status === 'OPEN' || i.status === 'IN_PROGRESS';
export const statusLabel = (s) => (s === 'IN_PROGRESS' ? 'IN PROGRESS' : s);
export const severityRank = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
export const assetOf = (ref) => assetOptions.find((a) => a.ref === ref) ?? null;
export const riskOf = (ref) => riskOptions.find((r) => r.ref === ref) ?? null;

export const formatDateTime = (iso) => (iso ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(new Date(iso)) + ' UTC' : '—');
export const formatDate = (iso) => (iso ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso)) : '—');
export const monthLabel = (iso) => (iso ? new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso)) : 'Not set');

/**
 * Regulatory reporting clock. Verified in production: CRITICAL → 3 days, HIGH → 7 days, started when the
 * incident is logged. Assumption (labelled in the UI): only CRITICAL/HIGH are regulator-reportable, and
 * a report counts once `reportedAt` is set.
 */
export function clockOf(i) {
  const days = reportingClockDays[i.severity];
  if (!days) return { reportable: false, state: 'none', text: 'No reporting clock' };
  const deadline = new Date(new Date(i.loggedAt).getTime() + days * 24 * HOUR).toISOString();
  const total = days * 24;
  if (i.reportedAt) {
    const late = i.reportedAt > deadline;
    return { reportable: true, deadline, total, state: late ? 'late' : 'reported', breached: late, text: late ? 'Reported late' : 'Reported on time' };
  }
  const left = (new Date(deadline) - new Date(nowIso())) / HOUR;
  if (left < 0) return { reportable: true, deadline, total, left, state: 'breached', breached: true, text: `${Math.ceil(-left / 24)}d past deadline` };
  const text = left < 24 ? `${Math.max(1, Math.floor(left))}h left` : `${Math.floor(left / 24)}d ${Math.floor(left % 24)}h left`;
  return { reportable: true, deadline, total, left, state: left < 24 ? 'urgent' : 'running', breached: false, text };
}

export const minutesBetween = (a, b) => (a && b ? Math.round((new Date(b) - new Date(a)) / 60000) : null);
export const durationText = (min) => (min == null ? '—' : min < 60 ? `${min} min` : min < 1440 ? `${Math.floor(min / 60)}h ${min % 60}m` : `${Math.floor(min / 1440)}d ${Math.floor((min % 1440) / 60)}h`);

/* ---------- Search (production's 21 fields) ---------- */
export const incidentFields = [
  { key: 'affected_system', label: 'Affected system', kind: 'text' },
  { key: 'closed', label: 'Closed', kind: 'date' },
  { key: 'created', label: 'Created', kind: 'date' },
  { key: 'description', label: 'Description', kind: 'text' },
  { key: 'domain', label: 'Domain', kind: 'text' },
  { key: 'is_reportable', label: 'Regulator-reportable', kind: 'enum', values: ['true', 'false'], bare: true },
  { key: 'linked_asset', label: 'Affected asset', kind: 'text' },
  { key: 'linked_control', label: 'Failed control', kind: 'text' },
  { key: 'linked_risk', label: 'Linked risk', kind: 'text' },
  { key: 'linked_vendor', label: 'Linked vendor', kind: 'text' },
  { key: 'logged', label: 'Logged', kind: 'date' },
  { key: 'owner', label: 'Owner', kind: 'text' },
  { key: 'ref', label: 'Reference', kind: 'text' },
  { key: 'reported', label: 'Reported', kind: 'date' },
  { key: 'reporting_breached', label: 'Missed reporting deadline', kind: 'enum', values: ['true', 'false'], bare: true },
  { key: 'reporting_deadline', label: 'Reporting deadline', kind: 'date' },
  { key: 'resolved', label: 'Resolved', kind: 'date' },
  { key: 'severity', label: 'Severity', kind: 'enum', values: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] },
  { key: 'status', label: 'Status', kind: 'enum', values: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] },
  { key: 'title', label: 'Title', kind: 'text' },
  { key: 'updated', label: 'Last updated', kind: 'date' },
];

export function fieldValue(i, key) {
  const c = clockOf(i);
  switch (key) {
    case 'affected_system': return i.affectedSystem;
    case 'closed': return i.closedAt;
    case 'created': return i.createdAt;
    case 'is_reportable': return c.reportable ? 'true' : 'false';
    case 'linked_asset': { const a = assetOf(i.linkedAsset); return a ? [a.ref, a.name] : null; }
    case 'linked_control': return i.linkedControl;
    case 'linked_risk': { const r = riskOf(i.linkedRisk); return r ? [r.ref, r.label] : null; }
    case 'linked_vendor': return i.vendors;
    case 'logged': return i.loggedAt;
    case 'reported': return i.reportedAt;
    case 'reporting_breached': return c.breached ? 'true' : 'false';
    case 'reporting_deadline': return c.deadline ?? null;
    case 'resolved': return i.resolvedAt;
    case 'updated': return i.updatedAt;
    default: return i[key];
  }
}

export const incidentSearch = createSearch({
  fields: incidentFields,
  get: (i, key) => fieldValue(i, key),
  words: (i) => [i.ref, i.title, i.description, i.domain, i.affectedSystem, i.owner],
  example: (f) => (f.kind === 'date' ? `${f.key} last 30d` : `${f.key} = "…"`),
  today: todayIso,
});

/** Production's "INCIDENTS — TRY ONE" examples. */
export const searchExamples = ['severity in ("CRITICAL", "HIGH") and status != "CLOSED"', 'is_reportable = true and reported is empty', 'reporting_deadline next 3d'];

/* ---------- Sort + group ---------- */
const sortGet = {
  ref: (i) => i.ref, title: (i) => i.title.toLowerCase(), severity: (i) => severityRank[i.severity],
  status: (i) => ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].indexOf(i.status), owner: (i) => (i.owner || '~').toLowerCase(),
  logged: (i) => i.loggedAt, deadline: (i) => clockOf(i).deadline ?? '9999',
};
/** Default ("attention"): open first, then breached/urgent clocks, then severity, then newest. */
export function sortIncidents(list, sort) {
  if (!sort) {
    const rank = (i) => (isOpen(i) ? 0 : 1) * 10 + ({ breached: 0, urgent: 1, running: 2 }[clockOf(i).state] ?? 3);
    return [...list].sort((a, b) => rank(a) - rank(b) || severityRank[b.severity] - severityRank[a.severity] || b.loggedAt.localeCompare(a.loggedAt));
  }
  const desc = sort.startsWith('-'); const get = sortGet[sort.replace(/^-/, '')] ?? sortGet.logged;
  return [...list].sort((a, b) => { const x = get(a); const y = get(b); const c = x < y ? -1 : x > y ? 1 : 0; return (desc ? -c : c) || a.ref.localeCompare(b.ref); });
}

export function groupKey(i, by) {
  const v = fieldValue(i, by);
  if (['closed', 'created', 'logged', 'reported', 'reporting_deadline', 'resolved', 'updated'].includes(by)) return monthLabel(v);
  if (by === 'is_reportable' || by === 'reporting_breached') return v === 'true' ? 'Yes' : 'No';
  if (by === 'linked_asset') return assetOf(i.linkedAsset)?.name ?? 'Not set';
  if (by === 'linked_risk') return riskOf(i.linkedRisk)?.label ?? 'Not set';
  if (by === 'status') return statusLabel(i.status);
  return (Array.isArray(v) ? v.join(', ') : v) || 'Not set';
}

export const nextRef = (list) => `INC-${String(Math.max(0, ...list.map((i) => Number(i.ref.slice(4)) || 0)) + 1).padStart(3, '0')}`;
