import { verifiedBands } from '../../data/risksData.js';

export const cx = (...names) => names.filter(Boolean).join(' ');
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* ---------- Scoring (verified rules only) ---------- */

/** Score = likelihood × impact (verified: 1×4=4, 2×3=6, 2×4=8, 3×5=15). */
export const scoreOf = (r) => r.likelihood * r.impact;

/**
 * Residual. Production states "Residual equals inherent until controls are mapped." No audited
 * risk has controls and the prototype has no control data, so residual = inherent here. The
 * reduction formula for mapped controls was not verified and is deliberately not implemented.
 */
export const residualOf = (r) => scoreOf(r);

/** Severity label for a score, only where production showed that exact score with a label. */
export const bandOf = (score) => verifiedBands[score] ?? null;
export const bandKey = (score) => (bandOf(score) ?? 'Unverified').toLowerCase();

/** Threshold resolution as described by production: per-risk, else the category's, else global. */
export function thresholdOf(r, appetite) {
  return r.appetiteThreshold ?? appetite.categories[r.category] ?? appetite.global;
}

/** "When a risk's residual score exceeds this line it is marked BREACHED." */
export function appetiteOf(r, appetite) {
  const residual = residualOf(r);
  const threshold = thresholdOf(r, appetite);
  const over = residual - threshold;
  return { residual, threshold, breached: over > 0, over, headroom: -over };
}

export const statusLabel = (status) => String(status || '').toUpperCase();
export const isOpenLike = (r) => r.status === 'Open' || r.status === 'Reopened';

/* ---------- Views ---------- */

/** Production text: "Ranked by residual risk — breached risks first, then by score descending. Accepted risks are excluded." */
export function priorityFeed(risks, appetite) {
  return risks
    .filter((r) => r.status !== 'Accepted')
    .map((r) => ({ risk: r, ...appetiteOf(r, appetite) }))
    .sort((a, b) => Number(b.breached) - Number(a.breached) || b.residual - a.residual || a.risk.id.localeCompare(b.risk.id));
}

export function overview(risks, appetite) {
  const above = risks.filter((r) => appetiteOf(r, appetite).breached);
  return {
    total: risks.length,
    open: risks.filter(isOpenLike).length,
    mitigating: risks.filter((r) => r.status === 'Mitigating').length,
    accepted: risks.filter((r) => r.status === 'Accepted').length,
    high: risks.filter((r) => bandOf(scoreOf(r)) === 'High').length,
    critical: risks.filter((r) => bandOf(scoreOf(r)) === 'Critical').length,
    above: above.length,
    aboveIds: above.map((r) => r.id),
  };
}

const NOT_SET = 'Not set';
export function groupValue(r, by, appetite) {
  switch (by) {
    case 'rating': return bandOf(scoreOf(r)) ?? 'Unverified band';
    case 'appetite': return appetiteOf(r, appetite).breached ? 'Above appetite' : 'Within appetite';
    case 'category': return r.category;
    case 'type': return r.riskType || NOT_SET;
    case 'assetCriticality': return r.asset?.criticality || 'No linked asset';
    case 'controlEffectiveness': return r.controlEffectiveness || 'Not assessed';
    case 'owner': return r.owner || NOT_SET;
    case 'department': return r.department || NOT_SET;
    case 'businessUnit': return r.businessUnit || NOT_SET;
    case 'domain': return r.domain || NOT_SET;
    case 'status': return statusLabel(r.status);
    case 'treatment': return r.treatment || 'Not recorded';
    case 'raisedFromIncident': return r.raisedFromIncident ? 'Raised from an incident' : 'Not raised from an incident';
    default: return '';
  }
}

export function groupRisks(risks, by, appetite) {
  if (!by) return [{ key: '', risks }];
  const groups = new Map();
  risks.forEach((r) => {
    const key = groupValue(r, by, appetite);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  });
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, list]) => ({ key, risks: list }));
}

/* ---------- Formatting ---------- */
const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const asDate = (iso) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
export const formatDate = (iso) => (iso ? dateFmt.format(asDate(iso)) : '');
export const formatDateTime = (iso) => (iso ? dateTimeFmt.format(asDate(iso)) : '');
const pad = (n) => String(n).padStart(2, '0');
export const nowIso = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
export const todayIso = () => nowIso().slice(0, 10);

export const nextRiskId = (risks) => `R-${String(Math.max(0, ...risks.map((r) => Number(r.id.slice(2)) || 0)) + 1).padStart(3, '0')}`;
export const describedBy = (...ids) => ids.filter(Boolean).join(' ') || undefined;
