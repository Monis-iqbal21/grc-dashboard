import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, CircleHelp, Download, FileUp, FilterX, Plus, SearchX, ShieldCheck, Pencil, ShieldAlert, ClipboardPlus, Trash2, FileWarning, Upload } from 'lucide-react';
import '../Risks/Risks.css';
import './Vulnerabilities.css';
import { MenuButton, EmptyState } from '../Risks/RiskUi.jsx';
import { RiskSearchBar } from '../Risks/RiskSearchBar.jsx';
import { groupOptions } from '../../data/vulnerabilitiesData.js';
import { useVulnStore } from './vulnStore.js';
import { assetOf, criticalityOf, criticalityLabel, cx, groupKeyOf, plural, priorityOf, quickFilters, slaOf, sortFindings, summaryOf } from './vulnModel.js';
import { assetSearch, findingSearch } from './vulnSearch.js';
import { useVulnActions } from './VulnActions.jsx';
import { KevFlag, PriorityValue, RowMenu, SeverityChip, SlaPill, StatusChip } from './VulnUi.jsx';
import { VulnRunway } from './VulnRunway.jsx';
import { VulnProgramme } from './VulnProgramme.jsx';

const PAGE = 25;
const exportItems = [
  { value: 'csv', label: 'CSV', hint: 'Opens in Excel, Sheets and data tools' },
  { value: 'pdf', label: 'PDF', hint: 'For sharing and printing' },
  { value: 'html', label: 'HTML', hint: 'Opens in a browser, rows expand' },
];
/** Columns: key → [label, sort key, natural first direction]. */
const columns = [
  ['finding', 'Finding', 'ref', 'asc'], ['severity', 'Severity', 'severity', 'desc'], ['exploit', 'Exploit', null], ['asset', 'Asset', 'asset', 'asc'],
  ['ip', 'IP', 'ip', 'asc'], ['cvss', 'CVSS', 'cvss', 'desc'], ['priority', 'Priority', 'priority', 'desc'], ['sla', 'SLA', 'due', 'asc'], ['status', 'Status', 'status', 'asc'],
];

/** Mirrors a query box to the URL; incomplete queries keep showing the last complete result. */
function useQuery(params, key, engine) {
  const urlValue = params.get(key) ?? '';
  // `url` is the value this box last wrote; `seen` is the URL value last rendered.
  const [box, setBox] = useState({ text: urlValue, url: urlValue, seen: urlValue });
  if (urlValue !== box.seen) {
    // A URL change this box did not make (back/forward, a link, Clear filters): show it in the box.
    setBox(urlValue === box.url ? { ...box, seen: urlValue } : { text: urlValue, url: urlValue, seen: urlValue });
  }
  const text = urlValue !== box.seen && urlValue !== box.url ? urlValue : box.text;
  const compiled = useMemo(() => engine.compile(text), [engine, text]);
  const applied = useMemo(() => (compiled.ok ? compiled : engine.compile(urlValue)), [compiled, engine, urlValue]);
  return {
    text, compiled, applied,
    setText: (t) => setBox((b) => ({ ...b, text: t })),
    /** Records that the URL is about to carry this value, so typing (and its trailing space) is kept. */
    markUrl: (u) => setBox((b) => ({ ...b, url: u })),
  };
}

export default function Vulnerabilities() {
  const { findings, policy } = useVulnStore();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const view = params.get('view') === 'programme' ? 'programme' : 'register';
  const sort = params.get('sort') ?? '-priority';
  const group = params.get('group_by') ?? '';
  const card = params.get('card') ?? '';
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(() => new Set());
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = window.setTimeout(() => setLoading(false), 350); return () => window.clearTimeout(t); }, []);

  const update = (patch) => setParams((p) => {
    const n = new URLSearchParams(p);
    Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    return n;
  }, { replace: true });

  const q = useQuery(params, 'q', findingSearch);
  const aq = useQuery(params, 'asset_q', assetSearch);
  const onQuery = (box, key) => (value) => {
    box.setText(value);
    const c = (key === 'q' ? findingSearch : assetSearch).compile(value);
    if (c.ok) { box.markUrl(value.trim()); update({ [key]: value.trim() }); setPage(0); }
  };

  const summary = useMemo(() => summaryOf(findings, policy), [findings, policy]);
  const activeCard = quickFilters.find((c) => c.key === card);
  const filtered = useMemo(() => findings.filter((f) => q.applied.test(f, policy) && aq.applied.test(f, policy) && (!activeCard || activeCard.test(f, policy))), [findings, policy, q.applied, aq.applied, activeCard]);
  const sorted = useMemo(() => sortFindings(filtered, sort, policy), [filtered, sort, policy]);
  const pageRows = group ? sorted : sorted.slice(page * PAGE, page * PAGE + PAGE);
  const groups = useMemo(() => {
    if (!group) return null;
    const map = new Map();
    sorted.forEach((f) => { const k = groupKeyOf(f, group, policy); map.set(k, [...(map.get(k) ?? []), f]); });
    return [...map.entries()];
  }, [group, sorted, policy]);
  const filtersActive = Boolean(q.text.trim() || aq.text.trim() || card);
  const visibleIds = pageRows.map((f) => f.id);
  const chosen = [...selected].filter((id) => findings.some((f) => f.id === id));
  const allOnPage = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  const someOnPage = visibleIds.some((id) => selected.has(id));
  const selectAllRef = useRef(null);
  useEffect(() => { if (selectAllRef.current) selectAllRef.current.indeterminate = someOnPage && !allOnPage; }, [someOnPage, allOnPage]);

  const clearAll = () => { q.setText(''); q.markUrl(''); aq.setText(''); aq.markUrl(''); update({ q: '', asset_q: '', card: '' }); setPage(0); };
  const actions = useVulnActions({
    findings, policy, exportSet: chosen.length ? findings.filter((f) => chosen.includes(f.id)) : sorted,
    onDeleted: (ids) => setSelected((s) => new Set([...s].filter((id) => !ids.includes(id)))),
    onUseExample: (ex) => { q.setText(ex); q.markUrl(ex); update({ q: ex }); },
  });
  const from = location.search.replace(/^\?/, '');

  const toggleSort = (key, natural) => {
    const current = sort.replace(/^-/, '');
    const next = current === key ? (sort.startsWith('-') ? key : `-${key}`) : natural === 'desc' ? `-${key}` : key;
    update({ sort: next === '-priority' ? '' : next });
  };
  const toggleRow = (id) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const rowItems = (f) => [
    ...(!f.task ? [{ value: 'task', label: 'Raise remediation task', icon: ClipboardPlus }] : []),
    { value: 'exception', label: 'Raise exception', icon: FileWarning, hint: f.exception ? `Linked: ${f.exception}` : undefined },
    { value: 'risk', label: 'Add to the risk register', icon: ShieldAlert, hint: f.risk ? `Linked: ${f.risk}` : undefined },
    { value: 'edit', label: 'Edit', icon: Pencil },
    { divider: true, key: 'd' },
    { value: 'delete', label: 'Delete', icon: Trash2, danger: true },
  ];
  const onRow = (f, value) => actions.open(value, value === 'delete' ? [f.id] : f);

  const renderRow = (f) => {
    const sla = slaOf(f, policy);
    const asset = assetOf(f);
    const crit = criticalityOf(f);
    const pr = priorityOf(f);
    return (
      <tr key={f.id} className={cx(sla.state === 'breached' && 'is-breached', selected.has(f.id) && 'is-selected')}>
        <td className="vn-col-check"><label className="vn-hit"><input type="checkbox" aria-label={`Select ${f.ref}`} checked={selected.has(f.id)} onChange={() => toggleRow(f.id)} /></label></td>
        <th scope="row" className="vn-col-finding">
          <span className="vn-ref">{f.ref}</span>
          <Link className="vn-title-link" to={`/vulnerabilities/${f.id}${from ? `?from=${encodeURIComponent(from)}` : ''}`}>{f.title}</Link>
          {f.cve && <span className="vn-cve">{f.cve}</span>}
          {(f.kev || f.epss != null) && <span className="vn-compact"><KevFlag kev={f.kev} epss={f.epss} /></span>}
        </th>
        <td data-label="Severity"><SeverityChip severity={f.severity} /></td>
        <td data-label="Exploit" className="vn-col-exploit"><KevFlag kev={f.kev} epss={f.epss} /></td>
        <td data-label="Asset" className="vn-col-asset">
          {asset?.id ? <Link className="vn-asset-link" to={`/asset-inventory?ref=${asset.ref}`}>{f.asset}</Link> : <span className="vn-asset-name">{f.asset}</span>}
          <span className="vn-sub">{asset?.ref ? `${asset.ref} · ` : ''}{crit.value ? criticalityLabel(crit.value) : 'unclassified'}</span>
          {f.ip && <span className="vn-sub vn-compact vn-mono">{f.ip}{f.port ? `:${f.port}` : ''}</span>}
        </td>
        <td data-label="IP" className="vn-col-ip"><span className="vn-ip" title="Reported by the scanner for this finding">{f.ip || '—'}{f.port && <span>:{f.port}</span>}</span></td>
        <td data-label="CVSS" className="vn-num">{f.cvss ?? '—'}</td>
        <td data-label="Priority" className="vn-num"><PriorityValue priority={pr} /></td>
        <td data-label="SLA"><SlaPill sla={sla} /></td>
        <td data-label="Status"><StatusChip status={f.status} /></td>
        <td className="vn-col-actions">
          <div className="vn-row-actions">
            <button type="button" className="vn-text-btn" onClick={() => actions.open('edit', f)} aria-label={`Edit ${f.ref}`}><Pencil size={14} aria-hidden="true" /><span>Edit</span></button>
            <RowMenu label={`More actions for ${f.ref}`} items={rowItems(f)} onSelect={(v) => onRow(f, v)} />
          </div>
        </td>
      </tr>
    );
  };

  const head = (
    <thead>
      <tr>
        <th scope="col" className="vn-col-check"><label className="vn-hit"><input ref={selectAllRef} type="checkbox" aria-label="Select all findings on this page" checked={allOnPage} onChange={() => setSelected((s) => { const n = new Set(s); visibleIds.forEach((id) => (allOnPage ? n.delete(id) : n.add(id))); return n; })} /></label></th>
        {columns.map(([key, label, sortKey, natural]) => {
          const activeKey = sort.replace(/^-/, '');
          const on = sortKey && activeKey === sortKey;
          const dir = on ? (sort.startsWith('-') ? 'descending' : 'ascending') : undefined;
          const Icon = on ? (dir === 'ascending' ? ArrowUp : ArrowDown) : ArrowUpDown;
          return (
            <th key={key} scope="col" aria-sort={sortKey ? (dir ?? 'none') : undefined} className={cx(`vn-col-${key}`, ['cvss', 'priority'].includes(key) && 'vn-num')}>
              {sortKey ? <button type="button" className={cx('vn-sort', on && 'is-on')} onClick={() => toggleSort(sortKey, natural)}>{label}<Icon size={13} aria-hidden="true" /></button> : label}
            </th>
          );
        })}
        <th scope="col" className="vn-col-actions"><span className="rk-sr-only">Actions</span></th>
      </tr>
    </thead>
  );

  return (
    <div className="rk-page vn-page">
      <header className="rk-head">
        <div className="rk-head-text">
          <h2 className="rk-title" tabIndex={-1}>Vulnerabilities</h2>
          <p className="rk-subtitle">{summary.active} active · {summary.breached} SLA breached · {summary.kev} known exploited</p>
        </div>
        <div className="rk-head-actions">
          <MenuButton label="Export" icon={Download} items={exportItems} onSelect={(format) => actions.open('export', { format })} />
          <button type="button" className="rk-button" onClick={() => actions.open('import')}><Upload size={15} aria-hidden="true" />Import</button>
          <button type="button" className="rk-button rk-button--primary" onClick={() => actions.open('new')}><Plus size={15} aria-hidden="true" />New</button>
        </div>
      </header>

      <div className="vn-tabs" role="tablist" aria-label="Vulnerabilities views">
        {[['register', 'Register'], ['programme', 'Programme']].map(([key, label]) => (
          <button key={key} type="button" role="tab" id={`vn-tab-${key}`} aria-selected={view === key} aria-controls={`vn-panel-${key}`} tabIndex={view === key ? 0 : -1} className={cx('vn-tab', view === key && 'is-active')}
            onClick={() => update({ view: key === 'programme' ? 'programme' : '' })}
            onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const nextView = view === 'register' ? 'programme' : 'register'; update({ view: nextView === 'programme' ? 'programme' : '' }); requestAnimationFrame(() => document.getElementById(`vn-tab-${nextView}`)?.focus()); } }}>
            {label}
          </button>
        ))}
      </div>

      {view === 'programme' ? (
        <div role="tabpanel" id="vn-panel-programme" aria-labelledby="vn-tab-programme">
          <VulnProgramme findings={findings} policy={policy} params={params} update={update} />
        </div>
      ) : (
        <div role="tabpanel" id="vn-panel-register" aria-labelledby="vn-tab-register" className="vn-register">
          <VulnRunway findings={findings} policy={policy} summary={summary} search={from} />

          <section className="vn-workspace" aria-label="Findings">
            <div className="vn-toolbar">
              <div className="vn-searches">
                <RiskSearchBar visibleLabel="Vulnerabilities" label="Filter the findings" placeholder='Filter the findings — e.g. severity = "high"' value={q.text} onChange={onQuery(q, 'q')} matchCount={filtered.length} pending={!q.compiled.ok ? q.compiled.error : null} onOpenHelp={() => actions.open('help')} getSuggestions={findingSearch.suggest} />
                <RiskSearchBar visibleLabel="Assets" label="Narrow by asset" placeholder='Narrow by asset — e.g. criticality = "critical"' value={aq.text} onChange={onQuery(aq, 'asset_q')} matchCount={filtered.length} pending={!aq.compiled.ok ? aq.compiled.error : null} onOpenHelp={() => actions.open('help')} getSuggestions={assetSearch.suggest} />
              </div>
              <div className="vn-quick" role="group" aria-label="Quick filters">
                {quickFilters.map((c) => (
                  <button key={c.key} type="button" aria-pressed={card === c.key} className={cx('vn-quick-chip', `vn-quick-chip--${c.tone}`, card === c.key && 'is-active', !summary[c.count] && 'is-zero')}
                    onClick={() => { update({ card: card === c.key ? '' : c.key }); setPage(0); }}>
                    <strong>{summary[c.count]}</strong><span>{c.label}</span>
                  </button>
                ))}
              </div>
              <div className="vn-toolbar-row">
                <label className="rk-group" htmlFor="vn-group">Group by
                  <span className="rk-select">
                    <select id="vn-group" value={group} onChange={(e) => { update({ group_by: e.target.value }); setCollapsed(new Set()); }}>
                      {groupOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                    <ChevronDown size={14} aria-hidden="true" />
                  </span>
                </label>
                <p className="vn-result" aria-live="polite">{plural(filtered.length, 'finding')}{filtersActive ? ` of ${findings.length}` : ''}{group && groups ? ` in ${plural(groups.length, 'group')}` : ''}</p>
                {filtersActive && <button type="button" className="rk-button rk-button--sm rk-button--ghost" onClick={clearAll}><FilterX size={14} aria-hidden="true" />Clear filters</button>}
                <button type="button" className="vn-help-link" onClick={() => actions.open('help')}><CircleHelp size={14} aria-hidden="true" />How to search</button>
              </div>
            </div>

            {chosen.length > 0 && (
              <div className="vn-bulk" role="region" aria-label="Bulk actions">
                <strong>{chosen.length} selected</strong>
                <div className="vn-bulk-actions">
                  <button type="button" className="rk-button rk-button--sm" onClick={() => actions.open('assign', chosen)}>Assign</button>
                  <button type="button" className="rk-button rk-button--sm" onClick={() => actions.open('status', chosen)}>Change status</button>
                  <button type="button" className="rk-button rk-button--sm" onClick={() => actions.open('tag', chosen)}>Tag</button>
                  <MenuButton label="Export" icon={Download} items={exportItems} onSelect={(format) => actions.open('export', { format, rows: findings.filter((f) => chosen.includes(f.id)) })} />
                  <button type="button" className="rk-button rk-button--sm rk-button--ghost" onClick={() => setSelected(new Set())}>Clear</button>
                </div>
              </div>
            )}

            {loading ? (
              <div className="vn-skeleton" aria-busy="true" aria-label="Loading findings">{[0, 1, 2].map((i) => <span key={i} />)}</div>
            ) : !findings.length ? (
              <EmptyState icon={ShieldCheck} title="No vulnerabilities" actions={<><button type="button" className="rk-button rk-button--primary" onClick={() => actions.open('import')}><FileUp size={15} aria-hidden="true" />Import findings</button><button type="button" className="rk-button" onClick={() => actions.open('new')}><Plus size={15} aria-hidden="true" />Add one manually</button></>}>
                Import scanner findings (Tenable/Qualys/Rapid7 or CSV) or add one manually.
              </EmptyState>
            ) : !filtered.length ? (
              <EmptyState icon={SearchX} tone="filter" title="Nothing matches these filters" actions={<button type="button" className="rk-button" onClick={clearAll}><FilterX size={15} aria-hidden="true" />Clear filters</button>}>
                {findings.length} findings exist; none match {[q.text.trim() && 'the search', aq.text.trim() && 'the asset search', activeCard && `“${activeCard.label}”`].filter(Boolean).join(' and ')}.
              </EmptyState>
            ) : (
              <div className="vn-table-wrap">
                <table className="vn-table">
                  <caption className="rk-sr-only">Vulnerability findings{group ? `, grouped by ${groupOptions.find(([v]) => v === group)?.[1]}` : ''}, sorted by {sort.replace(/^-/, '')} {sort.startsWith('-') ? 'descending' : 'ascending'}</caption>
                  {head}
                  {groups ? groups.map(([label, rows]) => {
                    const open = !collapsed.has(label);
                    return (
                      <tbody key={label} className="vn-group">
                        <tr className="vn-group-row">
                          <th colSpan={columns.length + 2} scope="colgroup">
                            <button type="button" aria-expanded={open} onClick={() => setCollapsed((s) => { const n = new Set(s); if (n.has(label)) n.delete(label); else n.add(label); return n; })}>
                              {open ? <ChevronDown size={15} aria-hidden="true" /> : <ChevronRight size={15} aria-hidden="true" />}
                              <span className="vn-group-label">{label}</span>
                              <span className="vn-group-bar" aria-hidden="true"><i style={{ width: `${(rows.length / filtered.length) * 100}%` }} /></span>
                              <span className="vn-group-meta">{plural(rows.length, 'finding')} · {Math.round((rows.length / filtered.length) * 1000) / 10}%</span>
                            </button>
                          </th>
                        </tr>
                        {open && rows.map(renderRow)}
                      </tbody>
                    );
                  }) : <tbody>{pageRows.map(renderRow)}</tbody>}
                </table>
              </div>
            )}
            {!loading && !group && filtered.length > 0 && (
              <nav className="vn-pager" aria-label="Pagination">
                <span>{page * PAGE + 1}–{Math.min(filtered.length, page * PAGE + PAGE)} of {filtered.length}</span>
                <button type="button" className="rk-button rk-button--sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</button>
                <button type="button" className="rk-button rk-button--sm" disabled={(page + 1) * PAGE >= filtered.length} onClick={() => setPage((p) => p + 1)}>Next</button>
              </nav>
            )}
          </section>
        </div>
      )}
      {actions.ui}
    </div>
  );
}
