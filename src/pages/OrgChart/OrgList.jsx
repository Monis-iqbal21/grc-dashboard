import { useMemo, useState } from 'react';
import { ChevronRight, MapPin, Plus, UserRoundCheck } from 'lucide-react';
import { ancestorsOf, cx, holderOf, statusOf, visibleOrder } from './orgModel.js';
import { StatusBadge, TypeBadge, TypeIcon } from './OrgUi.jsx';

export function OrgList({ index, isOpen, onToggle, matches, selectedId, onSelect, onAddReport }) {
  const [focusedId, setFocusedId] = useState(null);

  const { rows, context } = useMemo(() => {
    if (!matches) return { rows: visibleOrder(index, isOpen), context: new Set() };
    const keep = new Set();
    const ctx = new Set();
    matches.forEach((id) => {
      keep.add(id);
      ancestorsOf(index, id).forEach((ancestor) => { keep.add(ancestor); if (!matches.has(ancestor)) ctx.add(ancestor); });
    });
    return { rows: index.order.filter((id) => keep.has(id)), context: ctx };
  }, [index, isOpen, matches]);

  const active = focusedId && rows.includes(focusedId) ? focusedId : (selectedId && rows.includes(selectedId) ? selectedId : rows[0]);
  const focusRow = (id) => {
    setFocusedId(id);
    requestAnimationFrame(() => document.getElementById(`org-row-${id}`)?.focus());
  };

  const onKeyDown = (event, id) => {
    const i = rows.indexOf(id);
    const kids = index.children.get(id) ?? [];
    const filtering = Boolean(matches);
    const open = filtering || isOpen(id);
    const parentId = index.byId.get(id)?.parentId;
    const handled = {
      ArrowDown: () => rows[i + 1] && focusRow(rows[i + 1]),
      ArrowUp: () => rows[i - 1] && focusRow(rows[i - 1]),
      Home: () => focusRow(rows[0]),
      End: () => focusRow(rows.at(-1)),
      ArrowRight: () => { if (kids.length && !open) onToggle(id); else if (kids.length && rows.includes(kids[0])) focusRow(kids[0]); },
      ArrowLeft: () => { if (kids.length && open && !filtering) onToggle(id); else if (parentId && rows.includes(parentId)) focusRow(parentId); },
      Enter: () => onSelect(id),
      ' ': () => onSelect(id),
      a: () => !index.byId.get(id)?.archived && onAddReport(id),
    }[event.key];
    if (!handled || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    handled();
  };

  return (
    <div className="org-list-wrap">
      <table className="org-list" role="treegrid" aria-label="Organisation hierarchy as a list" aria-describedby="org-list-help">
        <thead>
          <tr>
            <th scope="col">Box</th>
            <th scope="col" className="org-col-type">Type</th>
            <th scope="col" className="org-col-holder">Held by</th>
            <th scope="col" className="org-col-parent">Reports to</th>
            <th scope="col" className="org-col-reports">Reports</th>
            <th scope="col" className="org-col-loc">Location</th>
            <th scope="col" className="org-col-status">Status</th>
            <th scope="col" className="org-col-actions"><span className="org-sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((id) => {
            const record = index.byId.get(id);
            const level = index.depth.get(id) ?? 0;
            const kids = index.children.get(id) ?? [];
            const open = matches ? true : isOpen(id);
            const holder = holderOf(record);
            const parent = record.parentId ? index.byId.get(record.parentId) : null;
            const isContext = context.has(id);
            const title = holder && holder.name === record.name ? record.description : record.description && !holder ? record.description : '';
            return (
              <tr
                key={id}
                id={`org-row-${id}`}
                role="row"
                aria-level={level + 1}
                aria-expanded={kids.length ? open : undefined}
                aria-selected={selectedId === id}
                tabIndex={active === id ? 0 : -1}
                className={cx(selectedId === id && 'is-selected', isContext && 'is-context', record.archived && 'is-archived', matches?.has(id) && 'is-match')}
                onClick={() => { setFocusedId(id); onSelect(id); }}
                onKeyDown={(event) => onKeyDown(event, id)}
                onFocus={() => setFocusedId(id)}
              >
                <td role="gridcell" className="org-list-name">
                  <div className="org-list-name-inner" style={{ '--depth': level }}>
                    {kids.length > 0 && !matches ? (
                      <button type="button" tabIndex={-1} aria-hidden="true" className={cx('org-list-toggle', open && 'is-open')} onClick={(event) => { event.stopPropagation(); onToggle(id); }}>
                        <ChevronRight size={14} />
                      </button>
                    ) : <span className="org-list-toggle-spacer" aria-hidden="true" />}
                    <span className={cx('org-list-icon', `org-list-icon--${record.kind}`)}><TypeIcon kind={record.kind} size={14} /></span>
                    <span className="org-list-name-text">
                      <strong>{record.name}</strong>
                      {title && <span className="org-list-sub">{title}</span>}
                      {isContext && <span className="org-list-sub org-list-context-note">Shown for context</span>}
                    </span>
                  </div>
                </td>
                <td role="gridcell" className="org-col-type"><TypeBadge kind={record.kind} size="sm" /></td>
                <td role="gridcell" className="org-col-holder">
                  {holder ? <span className="org-list-holder">{holder.account && <UserRoundCheck size={13} aria-label="Platform account" />}{holder.name}</span> : <span className="org-list-muted">Nobody named</span>}
                </td>
                <td role="gridcell" className="org-col-parent">{parent ? parent.name : <span className="org-list-muted">Top of the chart</span>}</td>
                <td role="gridcell" className="org-col-reports">{kids.length || <span className="org-list-muted">0</span>}</td>
                <td role="gridcell" className="org-col-loc">{record.location ? <span className="org-list-loc"><MapPin size={12} aria-hidden="true" />{record.location}</span> : <span className="org-list-muted">Not set</span>}</td>
                <td role="gridcell" className="org-col-status"><StatusBadge status={statusOf(record)} /></td>
                <td role="gridcell" className="org-col-actions">
                  {!record.archived && (
                    <button type="button" tabIndex={-1} aria-hidden="true" title={`Add a report under ${record.name}`} className="org-row-action" onClick={(event) => { event.stopPropagation(); onAddReport(id); }}>
                      <Plus size={14} />
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p id="org-list-help" className="org-sr-only">Use the up and down arrow keys to move between boxes, right and left to open or close a branch, Enter to open details and A to add a report.</p>
    </div>
  );
}
