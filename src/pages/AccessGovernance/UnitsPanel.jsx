import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ChevronDown, Info, Network, Pencil, Plus, Search, SearchX, Trash2, X } from 'lucide-react';
import { unitKinds } from '../../data/accessGovernanceData.js';
import { EmptyState, KindBadge, KindIcon } from './GovUi.jsx';
import { cx, plural, unitTree } from './govModel.js';

export function UnitsPanel({ units, onCreate, onEdit, onRemove }) {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const tree = useMemo(() => unitTree(units), [units]);
  const hasMembers = units.some((u) => u.members != null);
  const query = q.trim().toLowerCase();
  const matches = useMemo(() => new Set(units.filter((u) => (!query || u.name.toLowerCase().includes(query)) && (!kind || u.kind === kind)).map((u) => u.id)), [units, query, kind]);
  const filtering = Boolean(query || kind);
  // Keep ancestors of matches visible so filtered rows keep their place in the tree.
  const visible = useMemo(() => {
    if (!filtering) return tree.order;
    const keep = new Set();
    matches.forEach((id) => { let cur = tree.byId.get(id); while (cur) { keep.add(cur.id); cur = cur.parentId ? tree.byId.get(cur.parentId) : null; } });
    return tree.order.filter((id) => keep.has(id));
  }, [filtering, matches, tree]);

  const scopeNote = (
    <p className="gov-panel-note">
      <Info size={14} aria-hidden="true" />
      <span>Units are the boundaries a role can be limited to. A scope on a parent covers everything beneath it. Reporting lines are separate and live in <Link to="/org-hierarchy" className="gov-link">Org Hierarchy</Link>.</span>
    </p>
  );

  if (!units.length) {
    return (
      <>
        {scopeNote}
        <EmptyState
          icon={Building2}
          title="No organisation units yet"
          actions={<button type="button" className="gov-button gov-button--primary" onClick={onCreate}><Plus size={15} aria-hidden="true" />Create unit</button>}
        >
          Create departments, business units or asset groups, then limit roles to them. Until a unit exists, every role grant applies across the whole organisation.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <div className="gov-toolbar">
        <div className="gov-search">
          <Search size={15} aria-hidden="true" />
          <input type="search" aria-label="Search units by name" placeholder="Search units…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape' && q) { e.preventDefault(); setQ(''); } }} />
          {q && <button type="button" className="gov-icon-button" aria-label="Clear search" onClick={() => setQ('')}><X size={14} aria-hidden="true" /></button>}
        </div>
        <span className="gov-select">
          <select aria-label="Filter by kind" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">All kinds</option>
            {unitKinds.map((k) => <option key={k.value} value={k.value}>{k.plural}</option>)}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </span>
        <span className="gov-count" aria-live="polite">{filtering ? `${matches.size} of ${plural(units.length, 'unit')}` : plural(units.length, 'unit')}</span>
        <button type="button" className="gov-button gov-button--primary gov-toolbar-end" onClick={onCreate}><Plus size={15} aria-hidden="true" />Create unit</button>
      </div>
      {scopeNote}

      {filtering && !matches.size ? (
        <EmptyState icon={SearchX} tone="filter" title="No units match" actions={<button type="button" className="gov-button" onClick={() => { setQ(''); setKind(''); }}>Clear search and filter</button>}>
          Nothing called “{q.trim() || '…'}”{kind ? ` among ${unitKinds.find((k) => k.value === kind).plural.toLowerCase()}` : ''}. Search looks at unit names.
        </EmptyState>
      ) : (
        <div className="gov-table-wrap">
          <table className="gov-table gov-table--units">
            <caption className="gov-sr-only">Organisation units, shown as a tree</caption>
            <thead>
              <tr>
                <th scope="col">Unit</th>
                <th scope="col">Kind</th>
                <th scope="col">Parent</th>
                <th scope="col" className="gov-num">Sub-units</th>
                {hasMembers && <th scope="col" className="gov-num">Members</th>}
                <th scope="col"><span className="gov-sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((id) => {
                const unit = tree.byId.get(id);
                const parent = unit.parentId ? tree.byId.get(unit.parentId) : null;
                const kids = tree.children.get(id).length;
                const context = filtering && !matches.has(id);
                return (
                  <tr key={id} className={cx(context && 'is-context')}>
                    <td data-label="Unit" className="gov-cell-primary">
                      <span className="gov-tree-name" style={{ '--depth': tree.depth.get(id) }}>
                        <span className={cx('gov-kind-dot', `gov-kind-dot--${unit.kind}`)}><KindIcon kind={unit.kind} size={14} /></span>
                        <strong>{unit.name}</strong>
                        {context && <span className="gov-context">Parent of a match</span>}
                      </span>
                    </td>
                    <td data-label="Kind"><KindBadge kind={unit.kind} /></td>
                    <td data-label="Parent">{parent ? parent.name : <span className="gov-muted">Top level</span>}</td>
                    <td data-label="Sub-units" className="gov-num">{kids || <span className="gov-muted">0</span>}</td>
                    {hasMembers && <td data-label="Members" className="gov-num">{unit.members ?? <span className="gov-muted">—</span>}</td>}
                    <td className="gov-cell-actions">
                      <button type="button" className="gov-icon-button" aria-label={`Edit ${unit.name}`} title="Edit" onClick={() => onEdit(id)}><Pencil size={15} aria-hidden="true" /></button>
                      <button type="button" className="gov-icon-button gov-icon-button--danger" aria-label={`Remove ${unit.name}`} title="Remove" onClick={() => onRemove(id)}><Trash2 size={15} aria-hidden="true" /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {hasMembers && <p className="gov-foot-note"><Network size={13} aria-hidden="true" />Member counts are synthetic and include everyone in sub-units.</p>}
    </>
  );
}
