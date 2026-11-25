import { systemRoles } from '../../data/rolesData.js';
import { sodCatalogue, unitKinds } from '../../data/accessGovernanceData.js';

export const cx = (...names) => names.filter(Boolean).join(' ');
export const kindLabel = (kind) => unitKinds.find((item) => item.value === kind)?.label ?? kind;
export const roleName = (id) => systemRoles.find((role) => role.id === id)?.name ?? id;
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const TABS = [
  { key: 'units', label: 'Organisation units' },
  { key: 'sod', label: 'Segregation of Duties' },
  { key: 'reviews', label: 'Access reviews' },
  { key: 'audit', label: 'Access audit trail' },
];

/* ---------- Dates ---------- */
const pad = (n) => String(n).padStart(2, '0');
export const nowIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
export const todayIso = () => nowIso().slice(0, 10);
const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
export const formatDate = (iso) => (iso ? dateFmt.format(new Date(iso.length === 10 ? `${iso}T00:00:00` : iso)) : '');
export const formatTime = (iso) => (iso ? timeFmt.format(new Date(iso)) : '');
export const daysUntil = (dateIso) => Math.round((new Date(`${dateIso}T00:00:00`) - new Date(`${todayIso()}T00:00:00`)) / 86400000);

/* ---------- Organisation units ---------- */
export function unitTree(units) {
  const byId = new Map(units.map((unit) => [unit.id, unit]));
  const children = new Map(units.map((unit) => [unit.id, []]));
  const roots = [];
  units.forEach((unit) => (unit.parentId && byId.has(unit.parentId) ? children.get(unit.parentId) : roots).push(unit.id));
  const sortIds = (ids) => ids.sort((a, b) => byId.get(a).name.localeCompare(byId.get(b).name));
  const order = [];
  const depth = new Map();
  const walk = (id, level) => { order.push(id); depth.set(id, level); sortIds(children.get(id)).forEach((child) => walk(child, level + 1)); };
  sortIds(roots).forEach((id) => walk(id, 0));
  return { byId, children, roots, order, depth };
}

export function descendantsOf(tree, id) {
  const out = new Set();
  const walk = (current) => tree.children.get(current)?.forEach((child) => { out.add(child); walk(child); });
  walk(id);
  return out;
}

export function unitPath(tree, id) {
  const path = [];
  let current = tree.byId.get(id);
  while (current) { path.unshift(current.name); current = current.parentId ? tree.byId.get(current.parentId) : null; }
  return path.join(' / ');
}

/* ---------- SoD ---------- */
export function sodStats(ruleState) {
  const on = sodCatalogue.filter((rule) => ruleState[rule.id]);
  return {
    total: sodCatalogue.length,
    enforced: on.length,
    off: sodCatalogue.length - on.length,
    block: on.filter((rule) => rule.severity === 'block').length,
    warn: on.filter((rule) => rule.severity === 'warn').length,
    offBlock: sodCatalogue.filter((rule) => rule.severity === 'block' && !ruleState[rule.id]).length,
  };
}

/* ---------- Campaigns ---------- */
export function campaignStatus(campaign) {
  if (campaign.completedAt) return 'completed';
  if (daysUntil(campaign.dueDate) < 0) return 'overdue';
  if (!campaign.certified && !campaign.revoked) return 'not_started';
  return 'in_progress';
}
export const statusMeta = {
  not_started: { label: 'Not started' },
  in_progress: { label: 'In progress' },
  overdue: { label: 'Overdue' },
  completed: { label: 'Completed' },
};
export const decided = (c) => c.certified + c.revoked;
export const progressPct = (c) => (c.total ? Math.round((decided(c) / c.total) * 100) : 0);

export function scopeSummary(scope, units) {
  if (scope.type === 'all') return 'All active users';
  const names = scope.ids.map((id) => (scope.type === 'roles' ? roleName(id) : units.find((u) => u.id === id)?.name ?? 'Removed unit'));
  const label = scope.type === 'roles' ? 'Role' : 'Unit';
  if (names.length <= 2) return `${label}${names.length === 1 ? '' : 's'}: ${names.join(', ')}`;
  return `${label}s: ${names.slice(0, 2).join(', ')} +${names.length - 2}`;
}

/** Synthetic estimate of accounts a campaign would cover. Uses role assignment counts from the local Roles page. */
export function estimateAccounts(scope, units, userCount) {
  if (scope.type === 'all') return userCount;
  if (scope.type === 'roles') return scope.ids.reduce((sum, id) => sum + (systemRoles.find((r) => r.id === id)?.usersAssigned ?? 0), 0);
  const tree = unitTree(units);
  const covered = new Set();
  scope.ids.forEach((id) => { covered.add(id); descendantsOf(tree, id).forEach((d) => covered.add(d)); });
  // A parent's member count already includes its children, so only count top-most selections.
  return [...covered].filter((id) => !covered.has(tree.byId.get(id)?.parentId)).reduce((sum, id) => sum + (tree.byId.get(id)?.members ?? 0), 0);
}

/* ---------- Audit trail ---------- */
export const PAGE_SIZE = 10;

export function auditFacets(events) {
  return {
    actions: [...new Set(events.map((e) => e.action))].sort(),
    actors: [...new Set(events.map((e) => e.who))].sort(),
  };
}

export function filterEvents(events, f) {
  const q = f.q.trim().toLowerCase();
  const from = f.from ? `${f.from}T00:00:00` : null;
  const to = f.to ? `${f.to}T23:59:59` : null;
  return events.filter((e) => (!q || [e.who, e.action, e.target, e.why].some((v) => v.toLowerCase().includes(q)))
    && (!f.blocked || e.blocked)
    && (!f.action || e.action === f.action)
    && (!f.actor || e.who === f.actor)
    && (!from || e.at >= from)
    && (!to || e.at <= to));
}

export function sortEvents(events, key, dir) {
  const mult = dir === 'asc' ? 1 : -1;
  return [...events].sort((a, b) => {
    const primary = a[key].localeCompare(b[key]) * mult;
    return primary || b.at.localeCompare(a.at);
  });
}

/* Non-cryptographic FNV-1a chain, used only to make the local verification simulation deterministic. */
function fnv(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}
export function simulateChain(events) {
  const ordered = [...events].sort((a, b) => a.at.localeCompare(b.at));
  let prev = '00000000';
  const links = ordered.map((e) => { prev = fnv(`${prev}|${e.at}|${e.who}|${e.action}|${e.target}|${e.why}`); return prev; });
  return { count: ordered.length, first: ordered[0]?.at, last: ordered.at(-1)?.at, head: prev, links };
}

export const describedBy = (id, hint, error) => [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;

export function dueText(campaign) {
  const status = campaignStatus(campaign);
  if (status === 'completed') return `Finished ${formatDate(campaign.completedAt)}`;
  const d = daysUntil(campaign.dueDate);
  if (d < 0) return `${plural(-d, 'day')} overdue`;
  if (d === 0) return 'Due today';
  return `In ${plural(d, 'day')}`;
}

/** Arrow-key handler for a role="radiogroup" of buttons: one Tab stop, arrows move and select (WAI-ARIA radio pattern). */
export function radioGroupKeys(event) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (!step) return;
  const items = [...event.currentTarget.querySelectorAll('[role="radio"]:not([disabled])')];
  const i = items.indexOf(document.activeElement);
  if (i < 0) return;
  event.preventDefault();
  const next = items[(i + step + items.length) % items.length];
  next.focus();
  next.click();
}
