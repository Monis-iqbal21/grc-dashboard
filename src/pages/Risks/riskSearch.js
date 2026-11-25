import { tokenizeQuery } from '../Approvals/approvalSearch.js';
import { appetiteOf, bandOf, scoreOf, statusLabel, todayIso } from './riskModel.js';

/*
 * Risk search uses the same field · symbol · value grammar as Approvals (and production's
 * "How to search" help). Tokenising is shared with Approvals; evaluation is risk-specific.
 */

/**
 * The 36 fields production suggests (key and label exactly as shown in its search dropdown),
 * mapped onto the local data. Fields the prototype has no data for still parse; they simply
 * match nothing except 'is empty'. `values` drive value suggestions.
 */
export const riskSearchFields = [
  { key: 'asset', label: 'Asset (as written)', kind: 'text' },
  { key: 'asset.criticality', label: 'Linked asset criticality', kind: 'text' },
  { key: 'breach_state', label: 'Appetite', kind: 'enum', values: ['breached', 'within'] },
  { key: 'business_unit', label: 'Business unit', kind: 'text' },
  { key: 'category', label: 'Category', kind: 'enum', values: ['cyber', 'operational', 'compliance', 'strategic', 'financial', 'reputational', 'third party'] },
  { key: 'closed', label: 'Closed', kind: 'date' },
  { key: 'control_effectiveness', label: 'Control effectiveness', kind: 'enum', values: ['effective', 'partially effective', 'ineffective'] },
  { key: 'created', label: 'Created', kind: 'date' },
  { key: 'date_identified', label: 'Identified', kind: 'date' },
  { key: 'department', label: 'Department', kind: 'text' },
  { key: 'description', label: 'Description', kind: 'text' },
  { key: 'domain', label: 'Domain', kind: 'text' },
  { key: 'impact', label: 'Impact (1–5)', kind: 'number' },
  { key: 'kri', label: 'Key risk indicator', kind: 'text' },
  { key: 'likelihood', label: 'Likelihood (1–5)', kind: 'number' },
  { key: 'likelihood_source', label: 'Likelihood source', kind: 'text' },
  { key: 'linked_asset', label: 'Linked asset', kind: 'text' },
  { key: 'linked_control', label: 'Mapped control', kind: 'list' },
  { key: 'linked_incident', label: 'Linked incident', kind: 'list' },
  { key: 'linked_vendor', label: 'Linked vendor', kind: 'text' },
  { key: 'next_review_date', label: 'Next review', kind: 'date' },
  { key: 'owner', label: 'Owner', kind: 'text' },
  { key: 'raised_from_incident', label: 'Raised from incident', kind: 'text' },
  { key: 'ref', label: 'Reference', kind: 'text' },
  { key: 'review_date', label: 'Review date', kind: 'date' },
  { key: 'risk_appetite_threshold', label: 'Appetite threshold', kind: 'number' },
  { key: 'risk_rating', label: 'Risk rating', kind: 'enum', values: ['low', 'medium', 'high', 'critical'] },
  { key: 'risk_type', label: 'Type', kind: 'text' },
  { key: 'score', label: 'Inherent score', kind: 'number' },
  { key: 'source', label: 'Source', kind: 'text' },
  { key: 'status', label: 'Status', kind: 'enum', values: ['OPEN', 'MITIGATING', 'ACCEPTED', 'CLOSED', 'REOPENED'] },
  { key: 'target_completion_date', label: 'Treatment deadline', kind: 'date' },
  { key: 'target_score', label: 'Target score', kind: 'number' },
  { key: 'title', label: 'Title', kind: 'text' },
  { key: 'treatment', label: 'Treatment', kind: 'enum', values: ['accept', 'mitigate', 'transfer', 'avoid'] },
  { key: 'updated', label: 'Last updated', kind: 'date' },
];
/** Earlier prototype names still accepted, but not suggested. */
const aliases = { id: 'ref', severity: 'risk_rating', type: 'risk_type', threshold: 'risk_appetite_threshold', tags: 'tags', handler: 'handler', residual: 'residual' };
const fieldMap = {
  ...Object.fromEntries(riskSearchFields.map((f) => [f.key, f])),
  tags: { key: 'tags', kind: 'list' }, handler: { key: 'handler', kind: 'text' }, residual: { key: 'residual', kind: 'number' },
};
Object.entries(aliases).forEach(([alias, target]) => { if (!fieldMap[alias]) fieldMap[alias] = fieldMap[target]; });

const getter = (r, rawKey, appetite) => {
  const key = aliases[rawKey] && aliases[rawKey] !== rawKey ? aliases[rawKey] : rawKey;
  const a = appetiteOf(r, appetite);
  switch (key) {
    case 'asset': case 'linked_asset': return r.asset?.name ?? null;
    case 'asset.criticality': return r.asset?.criticality ?? null;
    case 'breach_state': return a.breached ? 'breached' : 'within';
    case 'business_unit': return r.businessUnit;
    case 'closed': return r.closedAt ?? null;
    case 'control_effectiveness': return r.controlEffectiveness;
    case 'created': return r.createdAt;
    case 'date_identified': return r.dateIdentified;
    case 'likelihood_source': return null;
    case 'linked_control': return r.controls.map((c) => c.name ?? c);
    case 'linked_incident': return r.incidents.map((i) => i.name ?? i);
    case 'linked_vendor': return r.linkedVendors;
    case 'next_review_date': return r.nextReview;
    case 'raised_from_incident': return r.raisedFromIncident;
    case 'ref': return r.id;
    case 'review_date': return r.reviewDate;
    case 'risk_appetite_threshold': return a.threshold;
    case 'risk_rating': return bandOf(scoreOf(r)) ?? 'unverified';
    case 'risk_type': return r.riskType;
    case 'score': return scoreOf(r);
    case 'residual': return a.residual;
    case 'status': return statusLabel(r.status);
    case 'target_completion_date': return r.targetCompletion;
    case 'target_score': return r.targetLikelihood && r.targetImpact ? r.targetLikelihood * r.targetImpact : null;
    case 'updated': return r.updatedAt;
    default: return r[key];
  }
};

const norm = (v) => String(v ?? '').trim().toLowerCase();
const OPS = [':', '=', '!=', '>', '>=', '<', '<='];

function compare(actual, op, expected, kind) {
  if (Array.isArray(actual)) return actual.some((v) => compare(v, op, expected, 'text'));
  if (kind === 'number') {
    const a = Number(actual); const e = Number(expected);
    if (Number.isNaN(e)) throw new Error(`“${expected}” is not a number.`);
    return { '=': a === e, '!=': a !== e, '>': a > e, '>=': a >= e, '<': a < e, '<=': a <= e, ':': String(a).includes(String(e)) }[op];
  }
  const a = norm(actual); const e = norm(expected);
  if (op === ':') return a.includes(e);
  if (op === '=') return a === e;
  if (op === '!=') return a !== e;
  return { '>': a > e, '>=': a >= e, '<': a < e, '<=': a <= e }[op];
}

/** Compiles a query into a predicate `(risk, appetite) => boolean`, or returns an error message. */
export function compileRiskQuery(query) {
  const text = query.trim();
  if (!text) return { ok: true, empty: true, test: () => true };
  const tokens = tokenizeQuery(text);
  let i = 0;
  const peek = () => tokens[i];
  const word = (t) => (t && !t.quoted ? norm(t.value) : null);
  const expect = (v) => { if (word(peek()) !== v && peek()?.value !== v) throw new Error(`Expected “${v}”.`); i += 1; };

  const parseComparison = () => {
    const first = peek();
    const key = word(first);
    const field = key && fieldMap[key];
    const next = tokens[i + 1];
    const nextWord = word(next);
    if (!field || !next || !(OPS.includes(next.value) || ['in', 'between', 'is', 'has', 'overdue'].includes(nextWord))) {
      // A bare word searches titles and descriptions.
      if (first?.symbol) throw new Error(`Unexpected “${first.value}”.`);
      if (field && !next) throw new Error(`Choose how to compare ${key} — for example ${key} ${field.kind === 'number' ? '>= 4' : '= “…”'}.`);
      if (!field && next && OPS.includes(next.value)) throw new Error(`There is no “${first.value}” field. Try status, category, score, breach_state or owner.`);
      i += 1;
      const needle = norm(first.value);
      // “Type a word to search everywhere”: every text field on the record.
      return (r) => [r.id, r.title, r.description, r.category, r.owner, r.handler, statusLabel(r.status), r.treatment, r.department, r.businessUnit, r.domain, r.riskType, r.source, ...(r.tags ?? [])].some((v) => norm(v).includes(needle));
    }
    i += 2;
    if (nextWord === 'overdue') {
      if (field.kind !== 'date') throw new Error(`“overdue” only works on dates, not ${key}.`);
      return (r, ap) => { const v = getter(r, key, ap); return Boolean(v) && v < todayIso(); };
    }
    if (nextWord === 'is') {
      const what = word(peek()); i += 1;
      if (what !== 'empty' && what !== 'set') throw new Error('Use “is empty” or “is set”.');
      return (r, ap) => { const v = getter(r, key, ap); const blank = v == null || v === '' || (Array.isArray(v) && !v.length); return what === 'empty' ? blank : !blank; };
    }
    if (nextWord === 'has') {
      const v = peek(); i += 1;
      return (r, ap) => [].concat(getter(r, key, ap) ?? []).some((x) => norm(x) === norm(v?.value));
    }
    if (nextWord === 'in') {
      expect('(');
      const values = [];
      while (peek() && peek().value !== ')') { if (peek().value !== ',') values.push(peek().value); i += 1; }
      expect(')');
      if (!values.length) throw new Error('Add at least one value inside in ( … ).');
      return (r, ap) => values.some((v) => compare(getter(r, key, ap), '=', v, field.kind));
    }
    if (nextWord === 'between') {
      const lo = peek(); i += 1; expect('..'); const hi = peek(); i += 1;
      if (!lo || !hi) throw new Error('Write between as “between 3..5”.');
      if (field.kind === 'number' && [lo, hi].some((t) => Number.isNaN(Number(t.value)))) throw new Error('between needs two numbers, e.g. impact between 3..5.');
      return (r, ap) => compare(getter(r, key, ap), '>=', lo.value, field.kind) && compare(getter(r, key, ap), '<=', hi.value, field.kind);
    }
    const value = peek();
    if (!value) throw new Error(`Add a value after ${key} ${next.value}.`);
    i += 1;
    if (field.kind === 'number' && Number.isNaN(Number(value.value))) throw new Error(`“${value.value}” is not a number. ${key} takes whole numbers, e.g. ${key} >= 4.`);
    if (field.kind !== 'number' && ['>', '>=', '<', '<='].includes(next.value) && field.kind !== 'date') throw new Error(`${key} is text, so use = , != or : instead of ${next.value}.`);
    return (r, ap) => compare(getter(r, key, ap), next.value, value.value, field.kind);
  };

  const parseTerm = () => {
    const t = peek();
    if (!t) throw new Error('The search ends too early.');
    if (word(t) === 'not') { i += 1; const inner = parseTerm(); return (r, ap) => !inner(r, ap); }
    if (t.value === '(' && !t.quoted) { i += 1; const inner = parseOr(); expect(')'); return inner; }
    return parseComparison();
  };
  const parseAnd = () => {
    let left = parseTerm();
    while (peek() && word(peek()) !== 'or' && peek().value !== ')') {
      if (word(peek()) === 'and') i += 1;
      const right = parseTerm(); const l = left; left = (r, ap) => l(r, ap) && right(r, ap);
    }
    return left;
  };
  const parseOr = () => {
    let left = parseAnd();
    while (word(peek()) === 'or') { i += 1; const right = parseAnd(); const l = left; left = (r, ap) => l(r, ap) || right(r, ap); }
    return left;
  };

  try {
    const test = parseOr();
    if (i < tokens.length) throw new Error(`Unexpected “${tokens[i].value}”.`);
    return { ok: true, empty: false, test };
  } catch (error) {
    return { ok: false, error: error.message, test: () => true };
  }
}

export const searchExamples = ['status = "OPEN"', 'breach_state = "breached"', 'status = "OPEN" and category = "cyber"', 'score >= 8', 'impact between 4..5', 'treatment is empty', 'ref = "R-001"'];

/* ---------- Live suggestions (mirrors production's dropdown) ---------- */
const OPERATORS = {
  text: [[':', 'contains'], ['=', 'equals exactly'], ['!=', 'is not'], ['in (', 'is any of these'], ['is empty', 'blank'], ['is set', 'not blank']],
  enum: [[':', 'contains'], ['=', 'equals exactly'], ['!=', 'is not'], ['in (', 'is any of these'], ['is empty', 'blank'], ['is set', 'not blank']],
  number: [['=', 'equals'], ['!=', 'is not'], ['>', 'greater than'], ['>=', 'at least'], ['<', 'less than'], ['<=', 'at most'], ['between', 'in a range, e.g. between 3..5'], ['is empty', 'blank'], ['is set', 'not blank']],
  date: [['overdue', 'already in the past'], ['=', 'on'], ['>', 'after'], ['<', 'before'], ['between', 'in a range'], ['is empty', 'blank'], ['is set', 'not blank']],
  list: [['has', 'list contains'], ['is empty', 'blank'], ['is set', 'not blank']],
};
const CONNECTOR_OPTIONS = [['and', 'both must be true'], ['or', 'either one'], ['not', 'exclude']];
const isConnector = (t) => t && !t.quoted && ['and', 'or', 'not'].includes(norm(t.value));

/**
 * What the search box should suggest for the text typed so far.
 * Returns { kind, heading, from, options: [{ value, label, insert }] } or null.
 * `from` is the index the chosen option replaces from.
 */
export function getRiskSuggestions(query) {
  const tokens = tokenizeQuery(query);
  const last = tokens.at(-1);
  const prev = tokens.at(-2);
  const trailingSpace = query === '' || /\s$/.test(query) || Boolean(last?.symbol && ['(', ','].includes(last.value));
  const atStart = (token, index = tokens.indexOf(token)) => !token || isConnector(token) || (token.value === '(' && !token.quoted && norm(tokens[index - 1]?.value) !== 'in');

  const fieldOptions = (prefix, from) => ({
    kind: 'field', heading: 'Pick a field, or type a word to search everywhere', from,
    options: riskSearchFields.filter((f) => f.key.startsWith(norm(prefix))).map((f) => ({ value: f.key, label: f.label, insert: `${f.key} ` })),
  });

  // Empty box, or right after and / or / not / "(": every field.
  if (!last || (trailingSpace && atStart(last))) return fieldOptions('', query.length);
  // Typing a field name.
  if (!trailingSpace && !last.quoted && !last.symbol && atStart(prev) && !fieldMap[norm(last.value)]) {
    const result = fieldOptions(last.value, last.start);
    return result.options.length ? result : null;
  }
  // A complete field name: how to compare.
  if (trailingSpace && !last.quoted && fieldMap[norm(last.value)]?.label && atStart(prev)) {
    const field = fieldMap[norm(last.value)];
    return {
      kind: 'operator', heading: 'How to compare', from: query.length,
      options: OPERATORS[field.kind].map(([value, label]) => ({ value: value === '=' || value === '!=' || value === ':' ? value : value, label, insert: value === 'in (' ? 'in (' : `${value} ` })),
    };
  }
  // Values for fields with a known list: `status = `, `status = "op`, `status in (`
  const opToken = trailingSpace ? last : prev;
  const fieldToken = trailingSpace ? prev : tokens.at(-3);
  const typingValue = !trailingSpace && (last.quoted || (!last.symbol && opToken && ['=', '!=', '(', ','].includes(opToken.value)));
  const afterOperator = opToken && (['=', '!=', ',', '('].includes(opToken.value) || norm(opToken.value) === 'in');
  let field = fieldToken && fieldMap[norm(fieldToken.value)];
  if (!field) {
    const inIndex = tokens.findLastIndex((t) => norm(t.value) === 'in' && !t.quoted);
    const closeIndex = tokens.findLastIndex((t) => t.value === ')');
    if (inIndex > 0 && closeIndex < inIndex) field = fieldMap[norm(tokens[inIndex - 1].value)];
  }
  if (afterOperator && field?.values && (trailingSpace || typingValue || opToken.value === '(')) {
    const prefix = typingValue ? norm(last.value) : '';
    const from = typingValue ? last.start : query.length;
    const insideIn = tokens.some((t, i) => norm(t.value) === 'in' && tokens[i + 1]?.value === '(') && !tokens.some((t) => t.value === ')');
    const options = field.values.filter((v) => norm(v).startsWith(prefix)).map((v) => ({ value: v, label: field.label, insert: insideIn ? `"${v}"` : `"${v}" ` }));
    return options.length ? { kind: 'value', heading: 'Which value', from, options } : null;
  }
  // A complete condition followed by a space: add another one. (Production omits the space before "and"; this doesn't.)
  if (trailingSpace && compileRiskQuery(query).ok && !isConnector(last)) {
    return { kind: 'connector', heading: 'Add another condition with and / or', from: query.length, options: CONNECTOR_OPTIONS.map(([value, label]) => ({ value, label, insert: `${value} ` })) };
  }
  return null;
}
