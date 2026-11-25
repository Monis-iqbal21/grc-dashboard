import { boxTypes, orgTeams, platformUsers } from '../../data/orgChartData.js';

export function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

export const typeLabel = (kind) => boxTypes.find((type) => type.value === kind)?.label ?? kind;
export const teamName = (teamId) => orgTeams.find((team) => team.id === teamId)?.name ?? '';
export const userName = (userId) => platformUsers.find((user) => user.id === userId)?.name ?? '';

/** Holder shown on a box: a linked platform user wins over a typed name. */
export function holderOf(record) {
  if (record.holderUserId) return { name: userName(record.holderUserId), account: true };
  if (record.holderName?.trim()) return { name: record.holderName.trim(), account: false };
  return null;
}

export const isVacant = (record) => !record.archived && !holderOf(record);

/** Index records into parent/child maps (children keep record order). */
export function indexRecords(records) {
  const byId = new Map(records.map((record) => [record.id, record]));
  const children = new Map(records.map((record) => [record.id, []]));
  const roots = [];
  records.forEach((record) => {
    if (record.parentId && byId.has(record.parentId)) children.get(record.parentId).push(record.id);
    else roots.push(record.id);
  });
  const depth = new Map();
  const order = [];
  const walk = (id, level) => {
    depth.set(id, level);
    order.push(id);
    children.get(id).forEach((childId) => walk(childId, level + 1));
  };
  roots.forEach((id) => walk(id, 0));
  return { byId, children, roots, depth, order };
}

export function ancestorsOf(index, id) {
  const path = [];
  let current = index.byId.get(id)?.parentId;
  while (current && index.byId.has(current)) {
    path.unshift(current);
    current = index.byId.get(current).parentId;
  }
  return path;
}

export function descendantsOf(index, id) {
  const result = new Set();
  const walk = (current) => index.children.get(current)?.forEach((child) => { result.add(child); walk(child); });
  walk(id);
  return result;
}

export function computeStats(records) {
  const index = indexRecords(records);
  const levels = records.length ? Math.max(...index.depth.values()) + 1 : 0;
  return {
    total: records.length,
    levels,
    roots: index.roots.length,
    vacant: records.filter(isVacant).length,
    archived: records.filter((record) => record.archived).length,
  };
}

/** Text the search looks through for one box. */
export function searchText(record) {
  const holder = holderOf(record);
  return [
    record.name, holder?.name, typeLabel(record.kind), record.code, record.location,
    record.description, teamName(record.teamId), record.archived ? 'archived' : '', isVacant(record) ? 'vacant' : '',
  ].filter(Boolean).join(' ').toLowerCase();
}

export function matchSet(records, query, kind) {
  const needle = query.trim().toLowerCase();
  if (!needle && !kind) return null;
  return new Set(records
    .filter((record) => (!kind || record.kind === kind) && (!needle || searchText(record).includes(needle)))
    .map((record) => record.id));
}

/** Boxes that must be open so every match is visible. */
export function revealSet(index, matches) {
  const open = new Set();
  matches?.forEach((id) => ancestorsOf(index, id).forEach((ancestor) => open.add(ancestor)));
  return open;
}

/* ---------------------------------------------------------------------------
   Chart layout
   Keeps the tree compact: when every child of a box is a leaf, the children
   stack vertically under it instead of spreading sideways. This is what stops
   a deep reporting line with many individual contributors from turning into
   a 5000-pixel-wide row (the main problem found in the production audit).
--------------------------------------------------------------------------- */
export const NODE_W = 248;
export const NODE_H = 92;
const H_GAP = 32;
const V_GAP = 60;
const STACK_INDENT = 32;
const STACK_GAP = 12;
const STACK_TOP = 28;
const ROOT_GAP = 72;
export const WORLD_PAD = 48;

export function computeLayout(index, isOpen) {
  const visibleKids = (id) => (isOpen(id) ? index.children.get(id) ?? [] : []);
  const size = new Map();

  const measure = (id) => {
    const kids = visibleKids(id);
    if (!kids.length) {
      size.set(id, { w: NODE_W, h: NODE_H, mode: 'leaf' });
      return;
    }
    kids.forEach(measure);
    const allLeaves = kids.every((kid) => !visibleKids(kid).length);
    if (allLeaves && kids.length >= 2) {
      size.set(id, { w: NODE_W + STACK_INDENT, h: NODE_H + STACK_TOP + kids.length * NODE_H + (kids.length - 1) * STACK_GAP, mode: 'stack' });
      return;
    }
    const rowW = kids.reduce((sum, kid) => sum + size.get(kid).w, 0) + H_GAP * (kids.length - 1);
    const rowH = Math.max(...kids.map((kid) => size.get(kid).h));
    size.set(id, { w: Math.max(NODE_W, rowW), h: NODE_H + V_GAP + rowH, mode: 'row', rowW });
  };

  const nodes = [];
  const edges = [];
  const place = (id, x, y) => {
    const s = size.get(id);
    const kids = visibleKids(id);
    if (s.mode === 'stack') {
      nodes.push({ id, x, y });
      const spineX = x + 18;
      kids.forEach((kid, i) => {
        const cy = y + NODE_H + STACK_TOP + i * (NODE_H + STACK_GAP);
        nodes.push({ id: kid, x: x + STACK_INDENT, y: cy });
        edges.push({ id: `${id}>${kid}`, from: id, to: kid, d: `M${spineX},${y + NODE_H} V${cy + NODE_H / 2 - 8} Q${spineX},${cy + NODE_H / 2} ${spineX + 8},${cy + NODE_H / 2} H${x + STACK_INDENT}` });
      });
      return;
    }
    const nodeX = x + (s.w - NODE_W) / 2;
    nodes.push({ id, x: nodeX, y });
    if (s.mode !== 'row') return;
    let childX = x + (s.w - s.rowW) / 2;
    const parentCx = nodeX + NODE_W / 2;
    const midY = y + NODE_H + V_GAP / 2;
    kids.forEach((kid) => {
      const ks = size.get(kid);
      place(kid, childX, y + NODE_H + V_GAP);
      const kidNode = nodes.find((node) => node.id === kid);
      const kidCx = kidNode.x + NODE_W / 2;
      const childY = y + NODE_H + V_GAP;
      if (Math.abs(kidCx - parentCx) < 1) {
        edges.push({ id: `${id}>${kid}`, from: id, to: kid, d: `M${parentCx},${y + NODE_H} V${childY}` });
      } else {
        const dir = kidCx > parentCx ? 1 : -1;
        const r = Math.min(10, Math.abs(kidCx - parentCx) / 2);
        edges.push({
          id: `${id}>${kid}`,
          from: id,
          to: kid,
          d: `M${parentCx},${y + NODE_H} V${midY - r} Q${parentCx},${midY} ${parentCx + dir * r},${midY} H${kidCx - dir * r} Q${kidCx},${midY} ${kidCx},${midY + r} V${childY}`,
        });
      }
      childX += ks.w + H_GAP;
    });
  };

  index.roots.forEach(measure);
  let cursor = WORLD_PAD;
  let maxH = 0;
  index.roots.forEach((root) => {
    place(root, cursor, WORLD_PAD);
    cursor += size.get(root).w + ROOT_GAP;
    maxH = Math.max(maxH, size.get(root).h);
  });
  const width = index.roots.length ? cursor - ROOT_GAP + WORLD_PAD : WORLD_PAD * 2;
  return { nodes, edges, width, height: maxH + WORLD_PAD * 2, positions: new Map(nodes.map((node) => [node.id, node])) };
}

/** Visible boxes in reading order (depth-first), for keyboard navigation and the list. */
export function visibleOrder(index, isOpen) {
  const out = [];
  const walk = (id) => {
    out.push(id);
    if (isOpen(id)) index.children.get(id)?.forEach(walk);
  };
  index.roots.forEach(walk);
  return out;
}

/* ---------------------------------------------------------------------------
   CSV
--------------------------------------------------------------------------- */
const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
export const FULL_COLUMNS = ['name', 'type', 'reports_to', 'code', 'head', 'head_username', 'email', 'location', 'description', 'team'];
const PEOPLE_COLUMNS = ['name', 'title', 'line1', 'line2', 'head', 'group head'];

export function recordsToCsv(records) {
  const index = indexRecords(records);
  const rows = index.order.map((id) => {
    const record = index.byId.get(id);
    const parent = record.parentId ? index.byId.get(record.parentId) : null;
    return [
      record.name, record.kind, parent ? (parent.code || parent.name) : '', record.code,
      record.holderUserId ? '' : record.holderName, record.holderUserId ? userName(record.holderUserId) : '',
      record.email, record.location, record.description, teamName(record.teamId),
    ];
  });
  return [FULL_COLUMNS, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(cell); cell = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += char;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((value) => value.trim()));
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Simulates the production dry run: reads either CSV layout, checks each row
 * and works out what would be added, updated or removed. Nothing is applied.
 */
export function previewImport(text, records, mode) {
  const raw = parseCsv(text.replace(new RegExp(`^${String.fromCharCode(0xfeff)}`), ''));
  const headerIndex = raw.findIndex((row) => row.some((value) => value.trim().toLowerCase() === 'name'));
  if (headerIndex < 0) return { fatal: 'No header row found. The file needs a "name" column.' };
  const header = raw[headerIndex].map((value) => value.trim().toLowerCase());
  const body = raw.slice(headerIndex + 1);
  const people = PEOPLE_COLUMNS.every((column) => header.includes(column));
  const full = header.includes('name') && header.includes('type');
  if (!people && !full) {
    return { fatal: 'Columns not recognised. Use the template, or the six columns Name, Title, Line1, Line2, Head and Group Head.' };
  }
  const col = (row, name) => (row[header.indexOf(name)] ?? '').trim();
  const index = indexRecords(records);
  const existing = mode === 'merge' ? records : [];
  const findExisting = (key) => existing.find((record) => record.name.toLowerCase() === key.toLowerCase() || (record.code && record.code.toLowerCase() === key.toLowerCase()));

  const errors = [];
  const warnings = [];
  const planned = new Map();

  const addPlanned = (rowNo, item) => {
    const key = item.name.toLowerCase();
    const previous = planned.get(key);
    if (previous && previous.reportsTo && item.reportsTo && previous.reportsTo.toLowerCase() !== item.reportsTo.toLowerCase()) {
      errors.push({ row: rowNo, message: `${item.name} is given two different managers (${previous.reportsTo} and ${item.reportsTo}).` });
      return;
    }
    planned.set(key, { ...previous, ...item, rowNo: previous?.rowNo ?? rowNo });
  };

  body.forEach((row, i) => {
    const rowNo = headerIndex + i + 2;
    if (people) {
      const chain = [col(row, 'name'), col(row, 'line1'), col(row, 'line2'), col(row, 'head'), col(row, 'group head')].filter(Boolean);
      const title = col(row, 'title');
      if (!col(row, 'name')) { errors.push({ row: rowNo, message: 'Name is missing.' }); return; }
      if (!title && chain.length < 2) { errors.push({ row: rowNo, message: `${col(row, 'name')} needs a title or a manager.` }); return; }
      if (chain.some((name, n) => chain.indexOf(name) !== n)) { errors.push({ row: rowNo, message: `${col(row, 'name')} appears in its own management line.` }); return; }
      chain.forEach((name, n) => addPlanned(rowNo, { name, kind: 'position', holderName: name, reportsTo: chain[n + 1] ?? '', ...(n === 0 && title ? { description: title } : {}) }));
      return;
    }
    const name = col(row, 'name');
    const kind = col(row, 'type').toLowerCase();
    if (!name) { errors.push({ row: rowNo, message: 'Name is missing.' }); return; }
    if (!boxTypes.some((type) => type.value === kind)) { errors.push({ row: rowNo, message: `${name}: type "${col(row, 'type') || 'blank'}" is not one of Unit, Division, Department, Team or Position.` }); return; }
    const email = col(row, 'email');
    if (email && !EMAIL.test(email)) { errors.push({ row: rowNo, message: `${name}: "${email}" is not a valid email address.` }); return; }
    const user = platformUsers.find((candidate) => candidate.name.toLowerCase() === col(row, 'head_username').toLowerCase());
    if (col(row, 'head_username') && !user) warnings.push({ row: rowNo, message: `${name}: no platform user called "${col(row, 'head_username')}"; the head was left as a typed name.` });
    const team = orgTeams.find((candidate) => candidate.name.toLowerCase() === col(row, 'team').toLowerCase());
    if (col(row, 'team') && !team) warnings.push({ row: rowNo, message: `${name}: team "${col(row, 'team')}" was not found and is not linked.` });
    if (col(row, 'reports_to').toLowerCase() === name.toLowerCase()) { errors.push({ row: rowNo, message: `${name} is listed as its own manager.` }); return; }
    addPlanned(rowNo, {
      name, kind, reportsTo: col(row, 'reports_to'), code: col(row, 'code'), email, location: col(row, 'location'), description: col(row, 'description'),
      holderName: user ? '' : (col(row, 'head') || col(row, 'head_username')), holderUserId: user?.id ?? '', teamId: kind === 'team' ? team?.id ?? '' : '',
    });
  });

  // Every manager must exist in the file or (when merging) on the chart. Repeat
  // until stable, because rejecting a manager also orphans its reports.
  let changed = true;
  while (changed) {
    changed = false;
    const plannedKeys = new Set([...planned.values()].flatMap((item) => [item.name.toLowerCase(), ...(item.code ? [item.code.toLowerCase()] : [])]));
    for (const item of [...planned.values()]) {
      if (item.reportsTo && !plannedKeys.has(item.reportsTo.toLowerCase()) && !findExisting(item.reportsTo)) {
        errors.push({ row: item.rowNo, message: `${item.name}: manager "${item.reportsTo}" is not on the chart or in the file.` });
        planned.delete(item.name.toLowerCase());
        changed = true;
      }
    }
  }

  const rows = [...planned.values()].map((item) => {
    const match = findExisting(item.name) ?? (item.code ? findExisting(item.code) : null);
    return { ...item, action: match ? 'update' : 'add', matchId: match?.id ?? null };
  });
  return {
    layout: people ? 'people' : 'full',
    rows,
    errors,
    warnings,
    toAdd: rows.filter((row) => row.action === 'add').length,
    toUpdate: rows.filter((row) => row.action === 'update').length,
    toRemove: mode === 'replace' ? index.order.length : 0,
  };
}

/** Applies a preview to the local records and returns the new list. */
export function applyImport(preview, records, mode) {
  let next = mode === 'replace' ? [] : records.map((record) => ({ ...record }));
  const stamp = Date.now();
  const idFor = new Map();
  preview.rows.forEach((row, i) => {
    if (row.action === 'update' && mode === 'merge') {
      next = next.map((record) => {
        if (record.id !== row.matchId) return record;
        const patch = { kind: row.kind };
        ['code', 'email', 'location', 'description', 'holderName', 'holderUserId', 'teamId'].forEach((key) => { if (row[key]) patch[key] = row[key]; });
        return { ...record, ...patch };
      });
      idFor.set(row.name.toLowerCase(), row.matchId);
    } else {
      const id = `imp-${stamp}-${i}`;
      idFor.set(row.name.toLowerCase(), id);
      if (row.code) idFor.set(row.code.toLowerCase(), id);
      next.push({
        id, parentId: null, kind: row.kind, name: row.name, holderName: row.holderName ?? '', holderUserId: row.holderUserId ?? '',
        code: row.code ?? '', email: row.email ?? '', location: row.location ?? '', description: row.description ?? '', teamId: row.teamId ?? '', archived: false,
      });
    }
  });
  const resolve = (key) => idFor.get(key.toLowerCase()) ?? next.find((record) => record.name.toLowerCase() === key.toLowerCase() || (record.code && record.code.toLowerCase() === key.toLowerCase()))?.id ?? null;
  preview.rows.forEach((row) => {
    if (!row.reportsTo) return;
    const id = idFor.get(row.name.toLowerCase());
    const parentId = resolve(row.reportsTo);
    next = next.map((record) => (record.id === id && parentId !== id ? { ...record, parentId } : record));
  });
  return next;
}

/** A small synthetic CSV that exercises adds, an update and two rejected rows. */
export function sampleCsv(records) {
  const index = indexRecords(records);
  const root = index.byId.get(index.roots[0]);
  const leaf = index.order.map((id) => index.byId.get(id)).find((record) => !index.children.get(record.id).length && !record.archived);
  const rows = [
    FULL_COLUMNS,
    ['Demo Privacy Office', 'department', root?.code || root?.name || '', 'PRIV', 'Demo Privacy Lead', '', '', 'Karachi HQ', 'Synthetic row from the sample file.', ''],
    ['Demo Data Protection Analyst', 'position', 'PRIV', '', '', '', '', '', 'Synthetic row from the sample file.', ''],
    ...(leaf ? [[leaf.name, leaf.kind, '', '', '', '', '', 'Lahore Ops Centre', '', '']] : []),
    ['Demo Records Clerk', 'intern', root?.name ?? '', '', '', '', '', '', '', ''],
    ['Demo Floating Role', 'position', 'Demo Unknown Manager', '', '', '', '', '', '', ''],
  ];
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export const statusOf = (record) => (record.archived ? 'archived' : isVacant(record) ? 'vacant' : 'active');
