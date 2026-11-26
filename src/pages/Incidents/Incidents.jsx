import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, BellRing, ChevronDown, ChevronRight, CircleHelp, Database, Download, FilterX, FlaskConical, Plus, SearchX } from 'lucide-react';
import '../Risks/Risks.css';
import '../Vulnerabilities/Vulnerabilities.css';
import './Incidents.css';
import { MenuButton, Toast } from '../Risks/RiskUi.jsx';
import { RiskSearchBar } from '../Risks/RiskSearchBar.jsx';
import { groupOptions } from '../../data/incidentsData.js';
import { incidentStore, useIncidentStore } from './incidentStore.js';
import { assetOf, cx, formatDate, groupKey, incidentSearch, nextRef, plural, sortIncidents } from './incidentModel.js';
import { exportIncidents } from './incidentExport.js';
import { ExportDialog, HelpDialog, NewIncidentForm } from './IncidentDialogs.jsx';
import { ClockTag, SeverityTag, StatusTag } from './IncidentUi.jsx';
import { IncidentClockBoard } from './IncidentClockBoard.jsx';

const exportItems = [
  { value: 'csv', label: 'CSV', hint: 'Opens in Excel, Sheets and data tools' },
  { value: 'pdf', label: 'PDF', hint: 'For sharing and printing' },
  { value: 'html', label: 'HTML', hint: 'Opens in a browser, rows expand' },
];
const columns = [['incident', 'Incident', 'ref', 'asc'], ['severity', 'Severity', 'severity', 'desc'], ['status', 'Status', 'status', 'asc'], ['owner', 'Owner', 'owner', 'asc'], ['asset', 'Affected asset', null], ['clock', 'Reporting clock', 'deadline', 'asc'], ['logged', 'Logged', 'logged', 'desc']];

export default function Incidents() {
  const { incidents, demoLoaded } = useIncidentStore();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const urlQ = params.get('q') ?? '';
  const [box, setBox] = useState({ text: urlQ, url: urlQ, seen: urlQ });
  if (urlQ !== box.seen) setBox(urlQ === box.url ? { ...box, seen: urlQ } : { text: urlQ, url: urlQ, seen: urlQ });
  const text = box.text;
  const sort = params.get('sort') ?? '';
  const group = params.get('group_by') ?? '';
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [collapsed, setCollapsed] = useState(() => new Set());
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); }, [toast]);

  const update = (patch) => setParams((p) => { const n = new URLSearchParams(p); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); return n; }, { replace: true });
  const compiled = useMemo(() => incidentSearch.compile(text), [text]);
  const applied = useMemo(() => (compiled.ok ? compiled : incidentSearch.compile(urlQ)), [compiled, urlQ]);
  const onQuery = (v) => { setBox((b) => ({ ...b, text: v })); if (incidentSearch.compile(v).ok) { setBox((b) => ({ ...b, url: v.trim() })); update({ q: v.trim() }); } };
  const clearSearch = () => { setBox({ text: '', url: '', seen: box.seen }); update({ q: '' }); };

  const filtered = useMemo(() => incidents.filter((i) => applied.test(i)), [incidents, applied]);
  const sorted = useMemo(() => sortIncidents(filtered, sort), [filtered, sort]);
  const groups = useMemo(() => {
    if (!group) return null;
    const map = new Map();
    sorted.forEach((i) => { const k = groupKey(i, group); map.set(k, [...(map.get(k) ?? []), i]); });
    return [...map.entries()];
  }, [group, sorted]);
  const from = location.search.replace(/^\?/, '');
  const searching = Boolean(urlQ);

  const toggleSort = (key, natural) => {
    const cur = sort.replace(/^-/, '');
    const next = cur === key ? (sort.startsWith('-') ? key : `-${key}`) : natural === 'desc' ? `-${key}` : key;
    update({ sort: next });
  };
  const create = (incident) => {
    const id = incidentStore.create({ ...incident, ref: nextRef(incidents) });
    setDialog(null);
    navigate(`/incidents/${id}${from ? `?from=${encodeURIComponent(from)}` : ''}`, { state: { justLogged: true } });
  };

  const renderRow = (i) => {
    const a = assetOf(i.linkedAsset);
    return (
      <tr key={i.id}>
        <th scope="row" className="in-col-incident">
          <span className="vn-ref">{i.ref}</span>
          <Link className="vn-title-link" to={`/incidents/${i.id}${from ? `?from=${encodeURIComponent(from)}` : ''}`}>{i.title}</Link>
          <span className="vn-sub">{[i.domain, i.affectedSystem].filter(Boolean).join(' · ') || 'No domain or system recorded'}{i.demo && <em className="in-demo-flag">demo</em>}</span>
        </th>
        <td data-label="Severity"><SeverityTag severity={i.severity} /></td>
        <td data-label="Status"><StatusTag status={i.status} /></td>
        <td data-label="Owner" className="in-col-owner">{i.owner || <span className="vn-dash">Unassigned</span>}</td>
        <td data-label="Affected asset" className="in-col-asset">{a ? <><span className="vn-asset-name">{a.name}</span><span className="vn-sub">{a.ref} · {a.criticality}</span></> : <span className="vn-dash">—</span>}</td>
        <td data-label="Reporting clock"><ClockTag incident={i} /></td>
        <td data-label="Logged" className="in-col-logged">{formatDate(i.loggedAt)}</td>
      </tr>
    );
  };

  const head = (
    <thead><tr>
      {columns.map(([key, label, sortKey, natural]) => {
        const on = sortKey && sort.replace(/^-/, '') === sortKey;
        const dir = on ? (sort.startsWith('-') ? 'descending' : 'ascending') : undefined;
        const Icon = on ? (dir === 'ascending' ? ArrowUp : ArrowDown) : ArrowUpDown;
        return <th key={key} scope="col" aria-sort={sortKey ? (dir ?? 'none') : undefined} className={`in-col-${key}`}>{sortKey ? <button type="button" className={cx('vn-sort', on && 'is-on')} onClick={() => toggleSort(sortKey, natural)}>{label}<Icon size={13} aria-hidden="true" /></button> : label}</th>;
      })}
    </tr></thead>
  );

  return (
    <div className="rk-page vn-page in-page">
      <header className="rk-head">
        <div className="rk-head-text">
          <h2 className="rk-title" tabIndex={-1}>Incidents</h2>
          <p className="rk-subtitle">{plural(incidents.length, 'incident')}{demoLoaded ? ' · includes demo records' : ''}</p>
        </div>
        <div className="rk-head-actions">
          <MenuButton label="Export" icon={Download} items={exportItems} onSelect={(format) => setDialog({ type: 'export', format, rows: sorted })} />
          <button type="button" className="rk-button rk-button--primary" onClick={() => setDialog({ type: 'new' })}><Plus size={15} aria-hidden="true" />New Incident</button>
        </div>
      </header>

      <div className="in-demo-switch" role="group" aria-label="Prototype data">
        <span className="in-demo-label"><FlaskConical size={14} aria-hidden="true" />Prototype data</span>
        <button type="button" aria-pressed={!demoLoaded} className={cx('in-seg', !demoLoaded && 'is-on')} onClick={() => incidentStore.clearDemo()}><Database size={14} aria-hidden="true" />Production state (no incidents)</button>
        <button type="button" aria-pressed={demoLoaded} className={cx('in-seg', demoLoaded && 'is-on')} onClick={() => incidentStore.loadDemo()}><FlaskConical size={14} aria-hidden="true" />Demo incidents (fictional)</button>
      </div>

      {incidents.length > 0 && <IncidentClockBoard incidents={incidents} search={from} />}

      <section className="vn-workspace" aria-label="Incident register">
        <div className="vn-toolbar">
          <RiskSearchBar label="Search incidents" placeholder='Search — try status = "OPEN", or just a word' value={text} onChange={onQuery} matchCount={filtered.length} pending={!compiled.ok ? compiled.error : null} onOpenHelp={() => setDialog({ type: 'help' })} getSuggestions={incidentSearch.suggest} />
          <div className="vn-toolbar-row">
            <label className="rk-group" htmlFor="in-group">Group by
              <span className="rk-select">
                <select id="in-group" value={group} onChange={(e) => { update({ group_by: e.target.value }); setCollapsed(new Set()); }}>{groupOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                <ChevronDown size={14} aria-hidden="true" />
              </span>
            </label>
            <p className="vn-result" aria-live="polite">{searching ? `${plural(filtered.length, 'match', 'matches')} of ${incidents.length}` : plural(incidents.length, 'incident')}{groups ? ` · ${plural(groups.length, 'group')}` : ''}</p>
            {searching && <span className="in-query-tools">This query<MenuButton label="Download results" icon={Download} items={exportItems} onSelect={(format) => setDialog({ type: 'export', format, rows: sorted })} /></span>}
            <button type="button" className="vn-help-link" onClick={() => setDialog({ type: 'help' })}><CircleHelp size={14} aria-hidden="true" />How to search</button>
          </div>
        </div>

        {!incidents.length ? (
          <div className="in-empty">
            <span className="in-empty-icon"><BellRing size={26} aria-hidden="true" /></span>
            <h3>No incidents found</h3>
            <p>Log your first incident to start tracking your security events.</p>
            <div className="in-empty-actions">
              <button type="button" className="rk-button rk-button--primary" onClick={() => setDialog({ type: 'new' })}><Plus size={15} aria-hidden="true" />New Incident</button>
              <button type="button" className="rk-button" onClick={() => incidentStore.loadDemo()}><FlaskConical size={15} aria-hidden="true" />Explore with demo incidents</button>
            </div>
            <ul className="in-empty-hints">
              <li><strong>Only the title is required.</strong> Severity, status and owner can be set now or later.</li>
              <li><strong>CRITICAL and HIGH start a reporting clock</strong> of 3 and 7 days, shown at the top of this page.</li>
              <li><strong>Link the affected asset</strong> to see the incident’s blast radius.</li>
            </ul>
          </div>
        ) : !filtered.length ? (
          <div className="in-empty in-empty--filter" role="status">
            <span className="in-empty-icon"><SearchX size={24} aria-hidden="true" /></span>
            <h3>No incidents match this search</h3>
            <p>{plural(incidents.length, 'incident')} exist; none match <code>{urlQ}</code>.</p>
            <div className="in-empty-actions"><button type="button" className="rk-button" onClick={clearSearch}><FilterX size={15} aria-hidden="true" />Clear search</button></div>
          </div>
        ) : (
          <div className="vn-table-wrap">
            <table className="vn-table in-table">
              <caption className="rk-sr-only">Incidents{group ? `, grouped by ${groupOptions.find(([v]) => v === group)?.[1]}` : ''}{sort ? `, sorted by ${sort.replace(/^-/, '')} ${sort.startsWith('-') ? 'descending' : 'ascending'}` : ', open and most urgent first'}</caption>
              {head}
              {groups ? groups.map(([label, rows]) => {
                const open = !collapsed.has(label);
                return (
                  <tbody key={label} className="vn-group">
                    <tr className="vn-group-row"><th colSpan={columns.length} scope="colgroup">
                      <button type="button" aria-expanded={open} onClick={() => setCollapsed((s) => { const n = new Set(s); if (n.has(label)) n.delete(label); else n.add(label); return n; })}>
                        {open ? <ChevronDown size={15} aria-hidden="true" /> : <ChevronRight size={15} aria-hidden="true" />}
                        <span className="vn-group-label">{label}</span>
                        <span className="vn-group-bar" aria-hidden="true"><i style={{ width: `${(rows.length / filtered.length) * 100}%` }} /></span>
                        <span className="vn-group-meta">{plural(rows.length, 'incident')}</span>
                      </button>
                    </th></tr>
                    {open && rows.map(renderRow)}
                  </tbody>
                );
              }) : <tbody>{sorted.map(renderRow)}</tbody>}
            </table>
          </div>
        )}
      </section>

      {dialog?.type === 'new' && <NewIncidentForm onClose={() => setDialog(null)} onCreate={create} />}
      {dialog?.type === 'help' && <HelpDialog onClose={() => setDialog(null)} onUse={(q) => { setDialog(null); setBox({ text: q, url: q, seen: box.seen }); update({ q }); }} />}
      {dialog?.type === 'export' && <ExportDialog format={dialog.format} count={dialog.rows.length} onClose={() => setDialog(null)} onExport={(cols) => { const name = exportIncidents(dialog.format, dialog.rows, cols); setDialog(null); setToast({ tone: 'success', message: `Exported ${name}.` }); }} />}
      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  );
}
