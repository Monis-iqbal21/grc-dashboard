import { approvalSearchFields, subjectTypes } from '../../data/approvalsData.js';
import { daysFromToday, daysUntilExpiry, stepDisplayName } from './approvalModel.js';

const normalize = (value) => String(value ?? '').trim().toLowerCase();
const fieldMap = Object.fromEntries(approvalSearchFields.map((field) => [field.key, field]));

const getters = {
  approver: (r) => r.steps.flatMap((step) => [step.assignee.name, step.decidedBy].filter(Boolean)),
  created: (r) => r.createdAt,
  created_by: (r) => r.createdBy,
  decision: (r) => r.steps.map((step) => step.decision),
  description: (r) => r.description,
  due_date: (r) => r.dueDate,
  ref: (r) => r.ref,
  signed: (r) => r.steps.map((step) => step.decidedAt).filter(Boolean),
  status: (r) => r.status,
  step_role: (r) => r.steps.map((step) => step.role),
  subject_ref: (r) => r.subject.ref,
  subject_type: (r) => r.subject.type,
  title: (r) => r.title,
  updated: (r) => r.updatedAt,
  valid_from: (r) => r.validFrom,
  valid_until: (r) => r.validUntil,
  validity: (r) => daysUntilExpiry(r),
  validity_days: (r) => r.validityDays,
};

const DATE_WORDS = ['overdue', 'today', 'yesterday', 'last', 'next', 'this_week', 'this_month', 'this_quarter', 'this_year', 'expiring'];
const COMPARE = [':', '=', '!=', '>', '>=', '<', '<='];
const CONNECTORS = ['and', 'or', 'not'];

/** Tokenizer that keeps positions, used for suggestions and validation. */
export function tokenizeQuery(query) {
  const tokens = [];
  const expression = /"((?:\\.|[^"\\])*)("?)|(\.\.|!=|>=|<=|[():,=<>])|((?:(?!\.\.)[^\s():,=<>!"])+|!)/g;
  let match;
  while ((match = expression.exec(query))) {
    if (match[1] !== undefined) {
      tokens.push({ value: match[1].replace(/\\(["\\])/g, '$1'), quoted: true, closed: match[2] === '"', start: match.index, end: expression.lastIndex });
    } else {
      tokens.push({ value: match[3] ?? match[4], quoted: false, symbol: Boolean(match[3]), closed: true, start: match.index, end: expression.lastIndex });
    }
  }
  return tokens;
}

function parseValue(tokens, cursor) {
  const token = tokens[cursor.index];
  if (!token) return '';
  cursor.index += 1;
  const first = normalize(token.value);
  if (!token.quoted && ['last', 'next', 'expiring'].includes(first)) {
    const amount = tokens[cursor.index];
    if (amount && !CONNECTORS.includes(normalize(amount.value))) {
      cursor.index += 1;
      return `${first} ${amount.value}`;
    }
  }
  return token.value;
}

function dateMatches(value, keyword) {
  if (!value) return false;
  const delta = daysFromToday(value);
  if (delta === null) return false;
  const word = normalize(keyword);
  if (word === 'overdue') return delta < 0;
  if (word === 'today') return delta === 0;
  if (word === 'yesterday') return delta === -1;
  const period = word.match(/^(last|next|expiring)\s+(\d+)(d|m)?$/);
  if (period) {
    const [, direction, amount, unit] = period;
    const days = unit === 'm' ? Number(amount) * 30 : Number(amount);
    return direction === 'last' ? delta <= 0 && delta >= -days : delta >= 0 && delta <= days;
  }
  const [year, month] = String(value).slice(0, 7).split('-').map(Number);
  const [nowYear, nowMonth] = [2026, 11];
  return {
    this_week: () => delta >= -2 && delta <= 4, // prototype "today" is a Tuesday
    this_month: () => year === nowYear && month === nowMonth,
    this_quarter: () => year === nowYear && Math.ceil(month / 3) === Math.ceil(nowMonth / 3),
    this_year: () => year === nowYear,
  }[word]?.() ?? false;
}

function compare(actual, operator, expected, type) {
  if (type === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(expected)) {
    const left = String(actual ?? '').slice(0, 10);
    if (!left) return operator === '!=';
    return { '=': left === expected, '!=': left !== expected, '>': left > expected, '>=': left >= expected, '<': left < expected, '<=': left <= expected, ':': left.includes(expected) }[operator] ?? false;
  }
  if (type === 'date' && !COMPARE.slice(0, 3).includes(operator)) return dateMatches(actual, expected);
  if (operator === ':') return normalize(actual).includes(normalize(expected));
  const numeric = type === 'number' || (Number.isFinite(Number(actual)) && Number.isFinite(Number(expected)) && String(actual ?? '').trim() !== '');
  if (numeric && (actual === null || actual === undefined || actual === '')) return operator === '!=';
  const left = numeric ? Number(actual) : normalize(actual);
  const right = numeric ? Number(expected) : normalize(expected);
  return { '=': left === right, '!=': left !== right, '>': left > right, '>=': left >= right, '<': left < right, '<=': left <= right }[operator] ?? false;
}

function evaluate(request, fieldKey, operator, value, rangeEnd) {
  const field = fieldMap[fieldKey];
  const actual = getters[fieldKey](request);
  const values = Array.isArray(actual) ? actual : [actual];
  const blank = (item) => item === null || item === undefined || String(item).trim() === '';
  if (operator === 'is empty') return values.every(blank);
  if (operator === 'is set') return values.some((item) => !blank(item));
  if (operator === 'has' || (operator === '=' && Array.isArray(actual))) return values.some((item) => normalize(item) === normalize(value));
  if (operator === '!=' && Array.isArray(actual)) return values.every((item) => normalize(item) !== normalize(value));
  if (operator === 'in') return values.some((item) => value.some((candidate) => normalize(item) === normalize(candidate)));
  if (operator === 'between') {
    return values.some((item) => !blank(item) && compare(item, '>=', value, field.type) && compare(item, '<=', rangeEnd, field.type));
  }
  if (operator === 'date') return values.some((item) => dateMatches(item, value));
  return values.some((item) => compare(item, operator, value, field.type));
}

function freeText(request) {
  return normalize([
    request.ref, request.title, request.description, request.subject.ref, request.subject.label, request.subject.type,
    request.createdBy, ...request.steps.map((step) => `${stepDisplayName(step)} ${step.decidedBy ?? ''}`),
  ].join(' '));
}

function parsePredicate(tokens, cursor) {
  const first = tokens[cursor.index];
  if (!first) return () => true;
  const key = normalize(first.value);
  if (fieldMap[key] && !first.quoted) {
    const next = tokens[cursor.index + 1];
    const nextValue = normalize(next?.value);
    const isOperator = next && !next.quoted && (COMPARE.includes(next.value) || ['is', 'has', 'in', 'between'].includes(nextValue) || DATE_WORDS.includes(nextValue));
    if (isOperator) {
      cursor.index += 2;
      if (nextValue === 'is') {
        const condition = normalize(tokens[cursor.index]?.value);
        cursor.index += 1;
        return (request) => evaluate(request, key, condition === 'empty' ? 'is empty' : 'is set');
      }
      if (nextValue === 'has') {
        const value = parseValue(tokens, cursor);
        return (request) => evaluate(request, key, 'has', value);
      }
      if (nextValue === 'in') {
        const values = [];
        if (tokens[cursor.index]?.value === '(') cursor.index += 1;
        while (cursor.index < tokens.length && tokens[cursor.index].value !== ')') {
          if (tokens[cursor.index].value !== ',') values.push(parseValue(tokens, cursor));
          else cursor.index += 1;
        }
        if (tokens[cursor.index]?.value === ')') cursor.index += 1;
        return (request) => evaluate(request, key, 'in', values);
      }
      if (nextValue === 'between') {
        const start = parseValue(tokens, cursor);
        if (tokens[cursor.index]?.value === '..') cursor.index += 1;
        const end = parseValue(tokens, cursor);
        return (request) => evaluate(request, key, 'between', start, end);
      }
      if (DATE_WORDS.includes(nextValue)) {
        cursor.index -= 1;
        const value = parseValue(tokens, cursor);
        return (request) => evaluate(request, key, 'date', value);
      }
      const value = parseValue(tokens, cursor);
      return (request) => evaluate(request, key, next.value, value);
    }
  }
  const phrase = [];
  while (cursor.index < tokens.length) {
    const token = tokens[cursor.index];
    const value = normalize(token.value);
    if ((!token.quoted && (value === 'and' || value === 'or')) || token.value === ')') break;
    phrase.push(token.value);
    cursor.index += 1;
  }
  const needle = normalize(phrase.join(' '));
  return (request) => freeText(request).includes(needle);
}

function parseFactor(tokens, cursor) {
  if (normalize(tokens[cursor.index]?.value) === 'not' && !tokens[cursor.index].quoted) {
    cursor.index += 1;
    const nested = parseFactor(tokens, cursor);
    return (request) => !nested(request);
  }
  if (tokens[cursor.index]?.value === '(') {
    cursor.index += 1;
    const nested = parseOr(tokens, cursor);
    if (tokens[cursor.index]?.value === ')') cursor.index += 1;
    return nested;
  }
  return parsePredicate(tokens, cursor);
}

function parseAnd(tokens, cursor) {
  let left = parseFactor(tokens, cursor);
  while (normalize(tokens[cursor.index]?.value) === 'and') {
    cursor.index += 1;
    const right = parseFactor(tokens, cursor);
    const previous = left;
    left = (request) => previous(request) && right(request);
  }
  return left;
}

function parseOr(tokens, cursor) {
  let left = parseAnd(tokens, cursor);
  while (normalize(tokens[cursor.index]?.value) === 'or') {
    cursor.index += 1;
    const right = parseAnd(tokens, cursor);
    const previous = left;
    left = (request) => previous(request) || right(request);
  }
  return left;
}

/** Returns a predicate for the query (callers should validate first). */
export function compileApprovalQuery(query) {
  const tokens = tokenizeQuery(query.trim());
  if (!tokens.length) return () => true;
  const cursor = { index: 0 };
  const predicate = parseOr(tokens, cursor);
  if (cursor.index < tokens.length) return () => false;
  return predicate;
}

/** Client-side syntax checks. Returns an error message or ''. */
export function validateApprovalQuery(query) {
  const tokens = tokenizeQuery(query);
  if (!tokens.length) return '';
  if (tokens.some((token) => token.quoted && !token.closed)) return 'Close the quote — text values go inside "double quotes".';
  let depth = 0;
  for (const token of tokens) {
    if (token.value === '(' && !token.quoted) depth += 1;
    if (token.value === ')' && !token.quoted) depth -= 1;
    if (depth < 0) return 'A closing bracket has no opening bracket.';
  }
  if (depth > 0) return 'A bracket is missing its closing ")".';
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    const key = normalize(token.value);
    if (token.quoted) continue;
    const next = tokens[index + 1];
    if (CONNECTORS.slice(0, 2).includes(key) && (!next || normalize(next.value) === 'and' || normalize(next.value) === 'or')) {
      return `'${key}' needs a condition after it.`;
    }
    if (!fieldMap[key] || !next || next.quoted) continue;
    const op = next.value;
    const opKey = normalize(op);
    if (COMPARE.includes(op) || ['has', 'in', 'between'].includes(opKey)) {
      const valueToken = tokens[index + 2];
      const missing = !valueToken || (!valueToken.quoted && (CONNECTORS.includes(normalize(valueToken.value)) || valueToken.value === ')'));
      if (missing) return `'${key} ${op}' needs a value after it.`;
      const field = fieldMap[key];
      if (field.type === 'enum' && (op === '=' || op === '!=')) {
        const value = normalize(valueToken.value);
        if (!field.values.includes(value)) return `"${valueToken.value}" isn't a valid ${field.label.toLowerCase()} — try ${field.values.slice(0, 4).join(', ')}${field.values.length > 4 ? '…' : ''}.`;
      }
      if (field.type === 'number' && (COMPARE.slice(1).includes(op)) && !Number.isFinite(Number(valueToken.value))) {
        return `'${key}' compares numbers — try ${key} >= 30.`;
      }
    }
    if (opKey === 'is') {
      const condition = normalize(tokens[index + 2]?.value);
      if (condition !== 'empty' && condition !== 'set') return `'${key} is' must be followed by empty or set.`;
    }
  }
  return '';
}

const operatorOptions = {
  text: [[':', 'contains'], ['=', 'equals exactly'], ['!=', 'is not'], ['in (', 'is any of these'], ['is empty', 'blank'], ['is set', 'not blank']],
  ref: [['=', 'equals exactly'], [':', 'contains'], ['!=', 'is not'], ['in (', 'is any of these'], ['is empty', 'blank'], ['is set', 'not blank']],
  enum: [['=', 'equals exactly'], ['!=', 'is not'], ['in (', 'is any of these'], ['is empty', 'blank'], ['is set', 'not blank']],
  date: [['overdue', 'already in the past'], ['expiring 30', 'within the next 30 days'], ['next 7d', 'coming up in 7 days'], ['last 30d', 'within the last 30 days'], ['=', 'on this date'], ['>=', 'on or after'], ['<=', 'on or before'], ['between', 'in a range'], ['is empty', 'blank'], ['is set', 'not blank']],
  number: [['=', 'equals'], ['>=', 'at least'], ['<=', 'at most'], ['>', 'greater than'], ['<', 'less than'], ['between', 'in a range']],
};

const subjectLabels = Object.fromEntries(subjectTypes.map((type) => [type.value, type.label]));

/**
 * Works out what the search box should suggest for the text typed so far.
 * Returns { kind, heading, options: [{ value, label, insert }], from }
 * where `from` is the index the chosen option replaces from.
 */
export function getSuggestions(query) {
  const tokens = tokenizeQuery(query);
  const last = tokens.at(-1);
  const prev = tokens.at(-2);
  // A trailing operator or bracket behaves like a trailing space.
  const trailingSpace = query === '' || /\s$/.test(query) || Boolean(last?.symbol && ['(', ',', '=', '!='].includes(last.value));
  const atStart = (token, index = tokens.indexOf(token)) => !token || (!token.quoted && (CONNECTORS.includes(normalize(token.value))
    || (token.value === '(' && normalize(tokens[index - 1]?.value) !== 'in')));

  const fieldOptions = (prefix, from) => ({
    kind: 'field',
    heading: 'Pick a field, or type a word to search everywhere',
    from,
    options: approvalSearchFields
      .filter((field) => field.key.startsWith(normalize(prefix)))
      .map((field) => ({ value: field.key, label: field.label, insert: `${field.key} ` })),
  });

  if (!last || (trailingSpace && atStart(last))) return fieldOptions('', query.length);
  if (!trailingSpace && !last.quoted && !last.symbol && atStart(prev) && !fieldMap[normalize(last.value)]) {
    const result = fieldOptions(last.value, last.start);
    return result.options.length ? result : null;
  }

  if (trailingSpace && !last.quoted && fieldMap[normalize(last.value)] && atStart(prev)) {
    const field = fieldMap[normalize(last.value)];
    return {
      kind: 'operator',
      heading: 'How to compare',
      from: query.length,
      options: operatorOptions[field.type].map(([value, label]) => ({ value, label, insert: value === 'in (' ? 'in (' : `${value} ` })),
    };
  }

  // Value suggestions for enum fields: `status = ` or `status = "pe`
  const opToken = trailingSpace ? last : prev;
  const enumFieldToken = trailingSpace ? prev : tokens.at(-3);
  const typingValue = !trailingSpace && (last.quoted || (!last.symbol && opToken && ['=', '!=', '('].includes(opToken.value)));
  const afterOperator = opToken && (['=', '!=', ','].includes(opToken.value) || opToken.value === '(' || normalize(opToken.value) === 'in');
  let enumField = enumFieldToken && fieldMap[normalize(enumFieldToken.value)];
  if (!enumField) {
    const inIndex = tokens.findLastIndex((token) => normalize(token.value) === 'in' && !token.quoted);
    const closeIndex = tokens.findLastIndex((token) => token.value === ')');
    if (inIndex > 0 && closeIndex < inIndex) enumField = fieldMap[normalize(tokens[inIndex - 1].value)];
  }
  if (afterOperator && enumField?.type === 'enum' && (trailingSpace || typingValue || opToken.value === '(')) {
    const prefix = typingValue ? normalize(last.value) : '';
    const from = typingValue ? last.start : query.length;
    const options = enumField.values
      .filter((value) => value.startsWith(prefix))
      .map((value) => ({ value, label: enumField.key === 'subject_type' ? subjectLabels[value] : enumField.label, insert: `"${value}" ` }));
    return options.length ? { kind: 'value', heading: 'Which value', from, options } : null;
  }
  return null;
}
