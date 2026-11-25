import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Archive, ChevronDown, CircleDashed, MapPin, Plus, UserRoundCheck } from 'lucide-react';
import { NODE_H, NODE_W, ancestorsOf, cx, holderOf, typeLabel, visibleOrder } from './orgModel.js';
import { TypeBadge, TypeIcon } from './OrgUi.jsx';

const ZOOM_STEPS = [0.3, 0.4, 0.5, 0.65, 0.8, 0.9, 1, 1.15, 1.3, 1.5];
const MIN_K = 0.25;
const MAX_K = 1.6;
const COMPACT_BELOW = 0.62;
const clampK = (k) => Math.min(MAX_K, Math.max(MIN_K, k));

/** Line shown under the name: the holder, or the title when the holder *is* the box (production Position boxes). */
function secondLine(record) {
  const holder = holderOf(record);
  if (holder && holder.name.toLowerCase() === record.name.toLowerCase()) return { text: record.description, title: true, account: holder.account };
  if (holder) return { text: holder.name, account: holder.account };
  return null;
}

function nodeLabel(record, childCount) {
  const holder = holderOf(record);
  const parts = [record.name, typeLabel(record.kind)];
  if (record.archived) parts.push('archived');
  else if (!holder) parts.push('vacant');
  else if (holder.name !== record.name) parts.push(`held by ${holder.name}`);
  if (record.description && holder?.name === record.name) parts.push(record.description);
  if (childCount) parts.push(`${childCount} direct report${childCount === 1 ? '' : 's'}`);
  return parts.join(', ');
}

function OrgNode({ record, pos, level, setSize, posInSet, childCount, open, selected, focused, onPath, dim, match, activeMatch, compact, onSelect, onToggle, onAddReport, onFocus, onKeyDown }) {
  const line = secondLine(record);
  const vacant = !record.archived && !holderOf(record);
  return (
    <div
      id={`org-node-${record.id}`}
      role="treeitem"
      aria-level={level}
      aria-setsize={setSize}
      aria-posinset={posInSet}
      aria-expanded={childCount ? open : undefined}
      aria-selected={selected}
      aria-label={nodeLabel(record, childCount)}
      tabIndex={focused ? 0 : -1}
      data-node={record.id}
      className={cx(
        'org-node', `org-node--${record.kind}`, compact && 'is-compact', selected && 'is-selected', onPath && 'is-on-path',
        vacant && 'is-vacant', record.archived && 'is-archived', dim && 'is-dim', match && 'is-match', activeMatch && 'is-active-match',
      )}
      style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
      onClick={() => onSelect(record.id)}
      onFocus={() => onFocus(record.id)}
      onKeyDown={(event) => onKeyDown(event, record.id)}
    >
      <span className="org-node-rail" aria-hidden="true" />
      <div className="org-node-top" aria-hidden="true">
        <span className="org-node-icon"><TypeIcon kind={record.kind} size={compact ? 20 : 15} /></span>
        <span className="org-node-name">{record.name}</span>
        {record.archived && <Archive className="org-node-flag" size={14} />}
      </div>
      {!compact && (
        <div className="org-node-line" aria-hidden="true">
          {record.archived ? <span className="org-node-muted">Archived box</span>
            : vacant ? <span className="org-node-vacant"><CircleDashed size={13} /> Vacant</span>
              : line?.text ? <span className={cx('org-node-holder', line.title && 'is-title')}>{line.account && <UserRoundCheck size={13} className="org-node-account" />}{line.text}</span>
                : <span className="org-node-muted">{childCount ? `Manages ${childCount} ${childCount === 1 ? 'person' : 'people'}` : 'No title recorded'}</span>}
        </div>
      )}
      {!compact && (
        <div className="org-node-meta" aria-hidden="true">
          <TypeBadge kind={record.kind} size="sm" />
          {record.code && <span className="org-node-code">{record.code}</span>}
          {record.location && <span className="org-node-loc"><MapPin size={11} />{record.location}</span>}
        </div>
      )}
      {childCount > 0 && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className={cx('org-node-toggle', !open && 'is-collapsed')}
          onClick={(event) => { event.stopPropagation(); onToggle(record.id); }}
        >
          {childCount}<ChevronDown size={13} />
        </button>
      )}
      {!record.archived && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="org-node-add"
          title={`Add a report under ${record.name}`}
          onClick={(event) => { event.stopPropagation(); onAddReport(record.id); }}
        >
          <Plus size={13} />
        </button>
      )}
    </div>
  );
}

export function OrgCanvas({ ref, index, layout, isOpen, onToggle, selectedId, onSelect, onAddReport, matches, activeMatchId, fitSignal, onZoomChange }) {
  const viewportRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [focusedId, setFocusedId] = useState(null);
  const [panning, setPanning] = useState(false);
  const viewRef = useRef(view);
  const sizeRef = useRef(size);
  const pointers = useRef(new Map());
  const pinch = useRef(null);
  const anchor = useRef(null);
  const placed = useRef(false);

  useEffect(() => { viewRef.current = view; onZoomChange?.(view.k); }, [view, onZoomChange]);
  useEffect(() => { sizeRef.current = size; }, [size]);

  useEffect(() => {
    const element = viewportRef.current;
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const zoomTo = useCallback((k, cx = sizeRef.current.w / 2, cy = sizeRef.current.h / 2) => {
    setView((current) => {
      const next = clampK(k);
      const wx = (cx - current.x) / current.k;
      const wy = (cy - current.y) / current.k;
      return { k: next, x: cx - wx * next, y: cy - wy * next };
    });
  }, []);

  const fit = useCallback(() => {
    const { w, h } = sizeRef.current;
    if (!w || !h) return;
    const k = clampK(Math.min((w - 24) / layout.width, (h - 24) / layout.height, 1));
    setView({ k, x: (w - layout.width * k) / 2, y: Math.max(8, (h - layout.height * k) / 2) });
  }, [layout.width, layout.height]);

  /** Centre a box. With `avoidDrawer`, centre it in the part of the canvas the detail drawer leaves visible. */
  const centerOn = useCallback((id, k, avoidDrawer = false) => {
    const pos = layout.positions.get(id);
    const { w, h } = sizeRef.current;
    if (!pos || !w) return;
    let visibleW = w;
    if (avoidDrawer && window.innerWidth >= 768) {
      const rect = viewportRef.current.getBoundingClientRect();
      const drawerLeft = window.innerWidth - Math.min(460, window.innerWidth);
      visibleW = Math.max(w * 0.4, Math.min(w, drawerLeft - rect.left));
    }
    setView((current) => {
      const nk = clampK(k ?? current.k);
      return { k: nk, x: visibleW / 2 - (pos.x + NODE_W / 2) * nk, y: Math.min(h / 3, h / 2) - (pos.y + NODE_H / 2) * nk };
    });
  }, [layout.positions]);

  /** Opening view: fit the whole chart when it stays readable, otherwise centre the root at a readable zoom. */
  const place = useCallback(() => {
    const { w, h } = sizeRef.current;
    if (!w || !h || !index.roots.length) return;
    const fitK = Math.min((w - 24) / layout.width, (h - 24) / layout.height, 1);
    if (fitK >= 0.45) { fit(); return; }
    const root = layout.positions.get(index.roots[0]);
    const k = 0.62;
    setView({ k, x: w / 2 - (root.x + NODE_W / 2) * k, y: 16 - (root.y - 48) * k });
  }, [fit, index.roots, layout]);

  useEffect(() => {
    if (!size.w || placed.current) return;
    placed.current = true;
    place();
  }, [size.w, place]);
  useEffect(() => { if (fitSignal) place(); }, [fitSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep a toggled box in the same place on screen while its branch opens or closes.
  useLayoutEffect(() => {
    const a = anchor.current;
    if (!a) return;
    anchor.current = null;
    const pos = layout.positions.get(a.id);
    if (!pos) return;
    setView((current) => ({ ...current, x: a.sx - pos.x * current.k, y: a.sy - pos.y * current.k }));
  }, [layout]);

  const toggleAnchored = useCallback((id) => {
    const pos = layout.positions.get(id);
    const current = viewRef.current;
    if (pos) anchor.current = { id, sx: current.x + pos.x * current.k, sy: current.y + pos.y * current.k };
    onToggle(id);
  }, [layout.positions, onToggle]);

  useImperativeHandle(ref, () => ({
    fit,
    center: place,
    zoomIn: () => zoomTo(ZOOM_STEPS.find((step) => step > viewRef.current.k + 0.001) ?? MAX_K),
    zoomOut: () => zoomTo([...ZOOM_STEPS].reverse().find((step) => step < viewRef.current.k - 0.001) ?? MIN_K),
    reset: () => zoomTo(1),
    centerOn,
    focusNode: (id) => { setFocusedId(id); requestAnimationFrame(() => document.getElementById(`org-node-${id}`)?.focus({ preventScroll: true })); },
  }), [fit, place, zoomTo, centerOn]);

  // Pan and zoom with the wheel (Ctrl/⌘ + wheel or trackpad pinch zooms).
  useEffect(() => {
    const element = viewportRef.current;
    const onWheel = (event) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      if (event.ctrlKey || event.metaKey) {
        zoomTo(viewRef.current.k * Math.exp(-event.deltaY * 0.0022), event.clientX - rect.left, event.clientY - rect.top);
      } else {
        const dx = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
        const dy = event.shiftKey && !event.deltaX ? 0 : event.deltaY;
        setView((current) => ({ ...current, x: current.x - dx, y: current.y - dy }));
      }
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [zoomTo]);

  // Drag to pan; two fingers to pinch-zoom.
  const onPointerDown = (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (event.target.closest('.org-node, .org-minimap, button')) return;
    viewportRef.current.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), k: viewRef.current.k };
    }
    setPanning(true);
  };
  const onPointerMove = (event) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const rect = viewportRef.current.getBoundingClientRect();
      zoomTo(pinch.current.k * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.dist), (a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top);
      return;
    }
    setView((current) => ({ ...current, x: current.x + event.clientX - previous.x, y: current.y + event.clientY - previous.y }));
  };
  const onPointerUp = (event) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (!pointers.current.size) setPanning(false);
  };

  // Tree keyboard model: one tab stop, arrows move, Enter opens.
  const order = useMemo(() => visibleOrder(index, isOpen), [index, isOpen]);
  const activeFocus = focusedId && layout.positions.has(focusedId) ? focusedId : (selectedId && layout.positions.has(selectedId) ? selectedId : order[0]);

  const ensureVisible = useCallback((id) => {
    const pos = layout.positions.get(id);
    const { w, h } = sizeRef.current;
    const v = viewRef.current;
    if (!pos) return;
    const left = v.x + pos.x * v.k;
    const top = v.y + pos.y * v.k;
    const right = left + NODE_W * v.k;
    const bottom = top + NODE_H * v.k;
    if (left < 16 || top < 16 || right > w - 16 || bottom > h - 16) centerOn(id);
  }, [layout.positions, centerOn]);

  const moveFocus = (id) => {
    setFocusedId(id);
    ensureVisible(id);
    requestAnimationFrame(() => document.getElementById(`org-node-${id}`)?.focus({ preventScroll: true }));
  };

  const onNodeKeyDown = (event, id) => {
    const i = order.indexOf(id);
    const kids = index.children.get(id) ?? [];
    const open = isOpen(id);
    const parentId = index.byId.get(id)?.parentId;
    const handled = {
      ArrowDown: () => order[i + 1] && moveFocus(order[i + 1]),
      ArrowUp: () => order[i - 1] && moveFocus(order[i - 1]),
      ArrowRight: () => { if (kids.length && !open) toggleAnchored(id); else if (kids.length) moveFocus(kids[0]); },
      ArrowLeft: () => { if (kids.length && open) toggleAnchored(id); else if (parentId && layout.positions.has(parentId)) moveFocus(parentId); },
      Home: () => moveFocus(order[0]),
      End: () => moveFocus(order.at(-1)),
      Enter: () => onSelect(id),
      ' ': () => onSelect(id),
      a: () => !index.byId.get(id)?.archived && onAddReport(id),
      '+': () => zoomTo(ZOOM_STEPS.find((step) => step > viewRef.current.k + 0.001) ?? MAX_K),
      '=': () => zoomTo(ZOOM_STEPS.find((step) => step > viewRef.current.k + 0.001) ?? MAX_K),
      '-': () => zoomTo([...ZOOM_STEPS].reverse().find((step) => step < viewRef.current.k - 0.001) ?? MIN_K),
      f: () => fit(),
    }[event.key];
    if (!handled || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    handled();
  };

  // Follow search: centre the active match.
  useEffect(() => {
    if (activeMatchId && layout.positions.has(activeMatchId)) centerOn(activeMatchId);
  }, [activeMatchId]); // eslint-disable-line react-hooks/exhaustive-deps

  const pathIds = useMemo(() => (selectedId ? new Set([selectedId, ...ancestorsOf(index, selectedId)]) : new Set()), [index, selectedId]);
  const compact = view.k < COMPACT_BELOW;
  const siblings = (id) => {
    const parentId = index.byId.get(id)?.parentId;
    return parentId && index.children.has(parentId) ? index.children.get(parentId) : index.roots;
  };

  const vpRect = size.w ? { x: -view.x / view.k, y: -view.y / view.k, w: size.w / view.k, h: size.h / view.k } : null;
  const onMinimapClick = (event) => {
    const svg = event.currentTarget;
    const rect = svg.getBoundingClientRect();
    const scale = Math.max(layout.width / rect.width, layout.height / rect.height);
    const wx = (event.clientX - rect.left) * scale - (rect.width * scale - layout.width) / 2;
    const wy = (event.clientY - rect.top) * scale - (rect.height * scale - layout.height) / 2;
    setView((current) => ({ ...current, x: size.w / 2 - wx * current.k, y: size.h / 2 - wy * current.k }));
  };

  return (
    <div
      ref={viewportRef}
      className={cx('org-canvas', panning && 'is-panning')}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="org-canvas-grid" style={{ backgroundPosition: `${view.x}px ${view.y}px`, backgroundSize: `${24 * view.k}px ${24 * view.k}px` }} aria-hidden="true" />
      <div
        className="org-world"
        style={{ width: layout.width, height: layout.height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}
      >
        <svg className="org-edges" width={layout.width} height={layout.height} aria-hidden="true">
          {layout.edges.map((edge) => (
            <path key={edge.id} d={edge.d} className={cx(pathIds.has(edge.to) && pathIds.has(edge.from) && 'is-on-path', matches && !(matches.has(edge.to)) && 'is-dim')} />
          ))}
        </svg>
        <div role="tree" aria-label="Organisation hierarchy" aria-describedby="org-tree-help" className="org-tree">
          {layout.nodes.map((pos) => {
            const record = index.byId.get(pos.id);
            const childCount = index.children.get(pos.id)?.length ?? 0;
            const sibs = siblings(pos.id);
            return (
              <OrgNode
                key={pos.id}
                record={record}
                pos={pos}
                level={(index.depth.get(pos.id) ?? 0) + 1}
                setSize={sibs.length}
                posInSet={sibs.indexOf(pos.id) + 1}
                childCount={childCount}
                open={isOpen(pos.id)}
                selected={selectedId === pos.id}
                focused={activeFocus === pos.id}
                onPath={pathIds.has(pos.id) && selectedId !== pos.id}
                dim={Boolean(matches) && !matches.has(pos.id)}
                match={Boolean(matches) && matches.has(pos.id)}
                activeMatch={activeMatchId === pos.id}
                compact={compact}
                onSelect={(id) => { setFocusedId(id); onSelect(id); }}
                onToggle={toggleAnchored}
                onAddReport={onAddReport}
                onFocus={setFocusedId}
                onKeyDown={onNodeKeyDown}
              />
            );
          })}
        </div>
      </div>
      <p id="org-tree-help" className="org-canvas-hint">
        Drag to move around. Ctrl + scroll or pinch to zoom. With a box focused, use the arrow keys, Enter to open, and A to add a report.
      </p>
      {vpRect && layout.nodes.length > 0 && (
        <svg className="org-minimap" viewBox={`0 0 ${layout.width} ${layout.height}`} preserveAspectRatio="xMidYMid meet" onClick={onMinimapClick} role="img" aria-label="Minimap. Select a point to move the chart there.">
          {layout.nodes.map((pos) => (
            <rect key={pos.id} x={pos.x} y={pos.y} width={NODE_W} height={NODE_H} rx="14" className={cx(`org-mini--${index.byId.get(pos.id)?.kind}`, selectedId === pos.id && 'is-selected', matches?.has(pos.id) && 'is-match')} />
          ))}
          <rect className="org-minimap-view" x={vpRect.x} y={vpRect.y} width={vpRect.w} height={vpRect.h} rx="12" />
        </svg>
      )}
    </div>
  );
}
