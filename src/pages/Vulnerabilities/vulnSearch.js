import { tokenizeQuery } from '../Approvals/approvalSearch.js';
import { assetOf, criticalityOf, dueOf, priorityOf, statusLabel, todayIso, addDays } from './vulnModel.js';

/*
 * Search for the Vulnerabilities page. Same field · symbol · value grammar as production's
 * "How to search" (and the local Risk Register). Two instances: findings (`q`) and assets (`asset_q`).
 */

const DATE_WORDS = ['overdue', 'today', 'yesterday', 'last', 'next', 'expiring', 'this_week', 'this_month', 'this_quarter', 'this_year'];
const OPS = [':', '=', '!=', '>', '>=', '<', '<='];
const norm = (v) => String(v ?? '').trim().toLowerCase();

/** Production's 30 finding fields (key, label, kind, values), in its dropdown order. */
export const findingFields = [
  { key: 'asset', label: 'Asset', kind: 'text' },
  { key: 'asset_criticality', label: 'Asset criticality', kind: 'enum', values: ['critical', 'high', 'medium', 'low'] },
  { key: 'assigned_to', label: 'Assigned to', kind: 'text' },
  { key: 'business_unit', label: 'Business unit', kind: 'text' },
  { key: 'created', label: 'Created', kind: 'date' },
  { key: 'cve', label: 'CVE', kind: 'text' },
  { key: 'cvss_score', label: 'CVSS', kind: 'number' },
  { key: 'cvss_vector', label: 'CVSS vector', kind: 'text' },
  { key: 'description', label: 'Description', kind: 'text' },
  { key: 'due_date', label: 'Remediation due', kind: 'date' },
  { key: 'epss', label: 'EPSS', kind: 'number' },
  { key: 'exposure', label: 'Exposure', kind: 'enum', values: ['internet-facing', 'internal', 'isolated', 'unknown'] },
  { key: 'finding_id', label: 'Finding id', kind: 'text' },
  { key: 'first_seen', label: 'First seen', kind: 'date' },
  { key: 'ip', label: 'IP address', kind: 'text' },
  { key: 'kev', label: 'Known exploited', kind: 'enum', values: ['true', 'false'] },
  { key: 'last_seen', label: 'Last seen', kind: 'date' },
  { key: 'port', label: 'Port', kind: 'text' },
  { key: 'priority_score', label: 'Priority score', kind: 'number' },
  { key: 'ref', label: 'Reference', kind: 'text' },
  { key: 'remediated_at', label: 'Remediated', kind: 'date' },
  { key: 'remediation_notes', label: 'Remediation notes', kind: 'text' },
  { key: 'scanner_id', label: 'Scanner id', kind: 'text' },
  { key: 'service', label: 'Service', kind: 'text' },
  { key: 'severity', label: 'Severity', kind: 'enum', values: ['critical', 'high', 'medium', 'low', 'info', 'unspecified'] },
  { key: 'source', label: 'Scanner', kind: 'enum', values: ['manual', 'csv', 'tenable', 'qualys', 'rapid7'] },
  { key: 'status', label: 'Status', kind: 'enum', values: ['open', 'in_progress', 'pending_retest', 'remediated', 'risk_accepted', 'false_positive', 'reopened'] },
  { key: 'tags', label: 'Tags', kind: 'list' },
  { key: 'title', label: 'Title', kind: 'text' },
  { key: 'updated', label: 'Last updated', kind: 'date' },
];

/** Production's 16 asset fields. The prototype only knows name, ref and criticality; the rest match nothing but "is empty". */
export const assetFields = [
  { key: 'asset_type', label: 'Type', kind: 'enum', values: ['server', 'endpoint', 'network', 'storage', 'facility', 'appliance', 'mobile', 'peripheral', 'application', 'operating_system', 'database', 'middleware', 'saas', 'library', 'data_asset', 'business_process', 'service', 'document', 'cloud', 'other'] },
  { key: 'business_unit', label: 'Business unit', kind: 'text' },
  { key: 'created', label: 'Created', kind: 'date' },
  { key: 'criticality', label: 'Criticality', kind: 'enum', values: ['unclassified', 'low', 'medium', 'high', 'critical'] },
  { key: 'department', label: 'Department', kind: 'text' },
  { key: 'description', label: 'Description', kind: 'text' },
  { key: 'ip', label: 'IP address', kind: 'text' },
  { key: 'lifecycle_state', label: 'Lifecycle', kind: 'enum', values: ['active', 'commissioning', 'maintenance', 'deprecated', 'retired', 'disposed'] },
  { key: 'location', label: 'Location', kind: 'text' },
  { key: 'name', label: 'Name', kind: 'text' },
  { key: 'owner', label: 'Owner', kind: 'text' },
  { key: 'ref', label: 'Reference', kind: 'text' },
  { key: 'retired', label: 'Retired', kind: 'date' },
  { key: 'scope_framework', label: 'In scope for', kind: 'text' },
  { key: 'source', label: 'Source', kind: 'enum', values: ['manual', 'discovered'] },
  { key: 'updated', label: 'Last updated', kind: 'date' },
];

const findingGetter = (f, key, policy) => {
  switch (key) {
    case 'asset_criticality': return criticalityOf(f).value;
    case 'assigned_to': return f.assignedTo;
    case 'business_unit': return f.businessUnit;
    case 'created': return f.createdAt;
    case 'cvss_score': return f.cvss;
    case 'cvss_vector': return f.cvssVector;
    case 'due_date': return dueOf(f, policy);
    case 'finding_id': return f.findingId;
    case 'first_seen': return f.firstSeen;
    case 'kev': return f.kev ? 'true' : 'false';
    case 'last_seen': return f.lastSeen;
    case 'priority_score': return priorityOf(f).score;
    case 'remediated_at': return f.remediatedAt;
    case 'remediation_notes': return f.remediationNotes;
    case 'scanner_id': return f.scannerId;
    case 'severity': return f.severity || 'unspecified';
    case 'updated': return f.updatedAt;
    default: return f[key];
  }
};
const findingWords = (f) => [f.ref, f.title, f.description, f.cve, f.asset, f.ip, f.service, statusLabel(f.status)];

const assetGetter = (f, key) => {
  const a = assetOf(f);
  switch (key) {
    case 'name': return a?.name ?? f.asset;
    case 'ref': return a?.ref;
    case 'criticality': return a ? (a.criticality ?? 'unclassified') : null;
    case 'source': return a ? 'manual' : null;
    default: return null;
  }
};
const assetWords = (f) => [assetOf(f)?.name ?? f.asset, assetOf(f)?.ref];

function dateMatch(value, word, amount, today = todayIso()) {
  if (!value) return false;
  const v = value.slice(0, 10); const t = today;
  const n = Number.parseInt(amount, 10) || 0;
  const unitDays = String(amount ?? '').endsWith('m') ? n * 30 : n;
  switch (word) {
    case 'overdue': return v < t;
    case 'today': return v === t;
    case 'yesterday': return v === addDays(t, -1);
    case 'last': return v <= t && v >= addDays(t, -unitDays);
    case 'next': return v >= t && v <= addDays(t, unitDays);
    case 'expiring': return v >= t && v <= addDays(t, n || 30);
    case 'this_week': { const d = new Date(`${t}T00:00:00Z`); const start = addDays(t, -((d.getUTCDay() + 6) % 7)); return v >= start && v <= addDays(start, 6); }
    case 'this_month': return v.slice(0, 7) === t.slice(0, 7);
    case 'this_quarter': return v.slice(0, 4) === t.slice(0, 4) && Math.floor((+v.slice(5, 7) - 1) / 3) === Math.floor((+t.slice(5, 7) - 1) / 3);
    case 'this_year': return v.slice(0, 4) === t.slice(0, 4);
    default: return false;
  }
}

function compare(actual, op, expected, kind) {
  if (Array.isArray(actual)) return actual.some((v) => compare(v, op, expected, 'text'));
  if (kind === 'number') {
    if (actual == null || actual === '') return op === '!=';
    const a = Number(actual); const e = Number(expected);
    return { '=': a === e, '!=': a !== e, '>': a > e, '>=': a >= e, '<': a < e, '<=': a <= e, ':': String(a).includes(String(e)) }[op];
  }
  const a = norm(actual); const e = norm(expected);
  if (op === ':') return a.includes(e);
  if (op === '=') return a === e;
  if (op === '!=') return a !== e;
  if (!a) return false;
  return { '>': a > e, '>=': a >= e, '<': a < e, '<=': a <= e }[op];
}

export function createSearch({ fields, get, words, example, today = todayIso }) {
  const fieldMap = Object.fromEntries(fields.map((f) => [f.key, f]));

  function compile(query) {
    const text = query.trim();
    if (!text) return { ok: true, empty: true, test: () => true };
    const tokens = tokenizeQuery(text);
    let i = 0;
    const peek = () => tokens[i];
    const word = (t) => (t && !t.quoted ? norm(t.value) : null);
    const expect = (v) => { if (peek()?.value !== v && word(peek()) !== v) throw new Error(`Expected “${v}”.`); i += 1; };

    const comparison = () => {
      const first = peek();
      const key = word(first);
      const field = key && fieldMap[key];
      const next = tokens[i + 1];
      const nextWord = word(next);
      const isOp = next && (OPS.includes(next.value) || ['in', 'between', 'is', 'has'].includes(nextWord) || DATE_WORDS.includes(nextWord));
      if (!field || !isOp) {
        if (first?.symbol) throw new Error(`Unexpected “${first.value}”.`);
        if (field && !next) throw new Error(`Choose how to compare ${key} — for example ${example(field)}.`);
        if (!field && next && OPS.includes(next.value)) throw new Error(`There is no “${first.value}” field here. Open “How to search” for the list.`);
        i += 1;
        const needle = norm(first.value);
        return (f) => words(f).some((v) => norm(v).includes(needle));
      }
      i += 2;
      const getV = (f, p) => get(f, key, p);
      if (DATE_WORDS.includes(nextWord)) {
        if (field.kind !== 'date') throw new Error(`“${nextWord}” only works on dates, not ${key}.`);
        let amount = null;
        if (['last', 'next', 'expiring'].includes(nextWord)) { amount = peek()?.value; i += 1; }
        return (f, p) => dateMatch(getV(f, p), nextWord, amount, today());
      }
      if (nextWord === 'is') {
        const what = word(peek()); i += 1;
        if (what !== 'empty' && what !== 'set') throw new Error('Use “is empty” or “is set”.');
        return (f, p) => { const v = getV(f, p); const blank = v == null || v === '' || (Array.isArray(v) && !v.length); return what === 'empty' ? blank : !blank; };
      }
      if (nextWord === 'has') { const v = peek(); i += 1; return (f, p) => [].concat(getV(f, p) ?? []).some((x) => norm(x) === norm(v?.value)); }
      if (nextWord === 'in') {
        expect('(');
        const values = [];
        while (peek() && peek().value !== ')') { if (peek().value !== ',') values.push(peek().value); i += 1; }
        expect(')');
        if (!values.length) throw new Error('Add at least one value inside in ( … ).');
        return (f, p) => values.some((v) => compare(getV(f, p), '=', v, field.kind));
      }
      if (nextWord === 'between') {
        const lo = peek(); i += 1; expect('..'); const hi = peek(); i += 1;
        if (!lo || !hi) throw new Error('Write a range as “between 3..5”.');
        return (f, p) => compare(getV(f, p), '>=', lo.value, field.kind) && compare(getV(f, p), '<=', hi.value, field.kind);
      }
      const value = peek();
      if (!value) throw new Error(`Add a value after ${key} ${next.value}.`);
      i += 1;
      if (field.kind === 'number' && Number.isNaN(Number(value.value))) throw new Error(`“${value.value}” is not a number. Try ${example(field)}.`);
      if (!['number', 'date'].includes(field.kind) && ['>', '>=', '<', '<='].includes(next.value)) throw new Error(`${key} is text, so use = , != or : instead of ${next.value}.`);
      return (f, p) => compare(getV(f, p), next.value, value.value, field.kind);
    };
    const term = () => {
      const t = peek();
      if (!t) throw new Error('The search ends too early.');
      if (word(t) === 'not') { i += 1; const inner = term(); return (f, p) => !inner(f, p); }
      if (t.value === '(' && !t.quoted) { i += 1; const inner = or(); expect(')'); return inner; }
      return comparison();
    };
    const and = () => {
      let left = term();
      while (peek() && word(peek()) !== 'or' && peek().value !== ')') {
        if (word(peek()) === 'and') i += 1;
        const right = term(); const l = left; left = (f, p) => l(f, p) && right(f, p);
      }
      return left;
    };
    const or = () => {
      let left = and();
      while (word(peek()) === 'or') { i += 1; const right = and(); const l = left; left = (f, p) => l(f, p) || right(f, p); }
      return left;
    };
    try {
      const test = or();
      if (i < tokens.length) throw new Error(`Unexpected “${tokens[i].value}”.`);
      return { ok: true, empty: false, test };
    } catch (error) {
      return { ok: false, error: error.message, test: () => true };
    }
  }

  const OPERATORS = {
    text: [[':', 'contains'], ['=', 'equals exactly'], ['!=', 'is not'], ['in (', 'is any of these'], ['is empty', 'blank'], ['is set', 'not blank']],
    number: [['=', 'equals exactly'], ['!=', 'is not'], ['in (', 'is any of these'], ['>=', 'at least'], ['>', 'more than'], ['<=', 'at most'], ['<', 'less than'], ['between', 'in a range (a..b)'], ['is empty', 'blank'], ['is set', 'not blank']],
    date: [['=', 'equals exactly'], ['!=', 'is not'], ['>=', 'at least'], ['>', 'more than'], ['<=', 'at most'], ['<', 'less than'], ['between', 'in a range (a..b)'], ['is empty', 'blank'], ['is set', 'not blank'], ['overdue', 'already in the past'], ['today', 'dated today'], ['yesterday', 'dated yesterday'], ['last 30d', 'within the last 30 days'], ['last 3m', 'within the last 3 months'], ['next 7d', 'in the next 7 days'], ['next 30d', 'in the next 30 days'], ['expiring 30', 'expiring within 30 days'], ['this_week', 'this week'], ['this_month', 'this month'], ['this_quarter', 'this quarter'], ['this_year', 'this year']],
    list: [['has', 'list contains'], ['is empty', 'blank'], ['is set', 'not blank']],
  };
  OPERATORS.enum = OPERATORS.text;
  const isConnector = (t) => t && !t.quoted && ['and', 'or', 'not'].includes(norm(t.value));

  function suggest(query) {
    const tokens = tokenizeQuery(query);
    const last = tokens.at(-1);
    const prev = tokens.at(-2);
    const trailingSpace = query === '' || /\s$/.test(query) || Boolean(last?.symbol && ['(', ','].includes(last.value));
    const atStart = (token, index = tokens.indexOf(token)) => !token || isConnector(token) || (token.value === '(' && !token.quoted && norm(tokens[index - 1]?.value) !== 'in');
    const fieldOptions = (prefix, from) => ({ kind: 'field', heading: 'Pick a field, or type a word to search everywhere', from, options: fields.filter((f) => f.key.startsWith(norm(prefix))).map((f) => ({ value: f.key, label: f.label, insert: `${f.key} ` })) });

    if (!last || (trailingSpace && atStart(last))) return fieldOptions('', query.length);
    if (!trailingSpace && !last.quoted && !last.symbol && atStart(prev) && !fieldMap[norm(last.value)]) {
      const r = fieldOptions(last.value, last.start);
      return r.options.length ? r : null;
    }
    if (trailingSpace && !last.quoted && fieldMap[norm(last.value)] && atStart(prev)) {
      const field = fieldMap[norm(last.value)];
      return { kind: 'operator', heading: 'How to compare', from: query.length, options: OPERATORS[field.kind].map(([value, label]) => ({ value, label, insert: value === 'in (' ? 'in (' : `${value} ` })) };
    }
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
      const insideIn = tokens.some((t, k) => norm(t.value) === 'in' && tokens[k + 1]?.value === '(') && !tokens.some((t) => t.value === ')');
      const bare = field.bare || field.key === 'kev';
      const options = field.values.filter((v) => norm(v).startsWith(prefix)).map((v) => ({ value: v, label: field.label, insert: `${bare ? v : `"${v}"`}${insideIn ? '' : ' '}` }));
      return options.length ? { kind: 'value', heading: 'Which value', from, options } : null;
    }
    if (trailingSpace && compile(query).ok && !isConnector(last)) {
      return { kind: 'connector', heading: 'Add another condition with and / or', from: query.length, options: [['and', 'both must be true'], ['or', 'either one'], ['not', 'exclude']].map(([value, label]) => ({ value, label, insert: `${value} ` })) };
    }
    return null;
  }

  return { compile, suggest, fields };
}

const example = (field) => (field.kind === 'number' ? `${field.key} >= 7` : field.kind === 'date' ? `${field.key} overdue` : `${field.key} = "…"`);
export const findingSearch = createSearch({ fields: findingFields, get: findingGetter, words: findingWords, example });
export const assetSearch = createSearch({ fields: assetFields, get: assetGetter, words: assetWords, example });

/** Production's "TRY ONE" examples. */
export const searchExamples = [
  'severity = "critical" and exposure = "internet-facing" and status = "open"',
  'kev = true and cvss_score >= 7',
  'status in ("open", "reopened") and due_date overdue',
  'epss >= 0.5',
];
