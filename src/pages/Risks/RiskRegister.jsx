import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, Download, Gauge, Info, ListOrdered, Plus, RotateCcw, SearchX, ShieldAlert, Trash2, Upload, CircleCheck } from 'lucide-react';
import { groupByOptions } from '../../data/risksData.js';
import { useRiskStore, riskStore } from './riskStore.js';
import { appetiteOf, cx, groupRisks, nextRiskId, overview, plural, priorityFeed, scoreOf, todayIso } from './riskModel.js';
import { compileRiskQuery, riskSearchFields, searchExamples } from './riskSearch.js';
import { exportRisks } from './riskExport.js';
import { AppetiteBadge, EmptyState, MenuButton, RiskModal, ScoreBadge, StatusChip, Toast } from './RiskUi.jsx';
import { RiskSearchBar } from './RiskSearchBar.jsx';
import { RiskPosture } from './RiskPosture.jsx';
import { AppetiteDialog, ImportDialog, RiskActionDialog } from './RiskDialogs.jsx';
import { RiskWizard } from './RiskWizard.jsx';
import './Risks.css';
import './RiskRegister.design.css';

const VIEWS = [
  { key: 'register', label: 'Risk Register', icon: ListOrdered },
  { key: 'priority', label: 'Priority Feed', icon: Gauge },
];

function SearchHelp({ onClose, onPick }) {
  return (
    <RiskModal title="How to search" size="md" onClose={onClose}
      description="A search is a field, a symbol and a value — status = &quot;OPEN&quot;. Text goes in quotes; numbers and dates do not. Type a word on its own to search titles and descriptions.">
      <h3 className="rk-h3">Risks — try one</h3>
      <ul className="rk-chips">{searchExamples.map((q) => <li key={q}><button type="button" className="rk-chip-button" onClick={() => onPick(q)}><code>{q}</code></button></li>)}</ul>
      <h3 className="rk-h3">Symbols</h3>
      <table className="rk-help-table">
        <caption className="rk-sr-only">Search symbols</caption>
        <thead><tr><th scope="col">Symbol</th><th scope="col">Means</th><th scope="col">Example</th></tr></thead>
        <tbody>
          {[[':', 'contains', 'owner : "dummy"'], ['=', 'equals exactly', 'status = "OPEN"'], ['!=', 'is not', 'status != "CLOSED"'], ['in ( … )', 'is any of these', 'status in ("OPEN", "MITIGATING")'], ['> >= < <=', 'greater / less than', 'impact >= 4'], ['between a..b', 'in a range', 'score between 6..12'], ['has', 'list contains', 'tags has "PCI"'], ['is empty / is set', 'blank / not blank', 'review_date is empty'], ['overdue', 'date in the past', 'review_date overdue'], ['and / or / not ( … )', 'combine', '(status = "OPEN" or status = "MITIGATING") and impact >= 4']].map(([s, m, e]) => (
            <tr key={s}><td><code>{s}</code></td><td>{m}</td><td><code>{e}</code></td></tr>
          ))}
        </tbody>
      </table>
      <h3 className="rk-h3">Fields</h3>
      <ul className="rk-field-list">{riskSearchFields.map((f) => <li key={f.key}><code>{f.key}</code>{f.hint && <span>{f.hint}</span>}</li>)}</ul>
    </RiskModal>
  );
}

function RowActions({ risk, onAction }) {
  const reopen = risk.status === 'Accepted' || risk.status === 'Closed';
  return (
    <div className="rk-row-actions">
      {reopen
        ? <button type="button" className="rk-action" onClick={() => onAction('reopen', risk.id)} title={risk.status === 'Accepted' ? 'Reopen (withdraws the acceptance)' : 'Reopen'} aria-label={`Reopen ${risk.id}${risk.status === 'Accepted' ? ', withdraws the acceptance' : ''}`}><RotateCcw size={14} aria-hidden="true" /><span>Reopen</span></button>
        : <button type="button" className="rk-action" onClick={() => onAction('close', risk.id)} title="Close" aria-label={`Close ${risk.id}`}><CircleCheck size={14} aria-hidden="true" /><span>Close</span></button>}
      <button type="button" className="rk-action rk-action--danger" onClick={() => onAction('delete', risk.id)} title="Delete" aria-label={`Delete ${risk.id}`}><Trash2 size={14} aria-hidden="true" /><span>Delete</span></button>
    </div>
  );
}

function Meter({ value, label }) {
  return (
    <span className="rk-meter" aria-hidden="true">
      <span className="rk-meter-label">{label}</span>
      <span className={`rk-meter-steps rk-meter--${value}`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= value ? 'is-on' : undefined} />)}</span>
      <span className="rk-meter-value">{value}</span>
    </span>
  );
}

/** Score on a 0–25 track with the appetite threshold marked, so “how close to the line” reads at a glance. */
function ScoreBar({ risk, result }) {
  const pct = (v) => `${Math.min(100, (v / 25) * 100)}%`;
  return (
    <span className="rk-scorebar">
      <span className="rk-scorebar-top">
        <ScoreBadge score={scoreOf(risk)} compact />
        {result.breached ? <span className="rk-over-text">+{result.over} over appetite</span> : <span className="rk-within-text">{result.headroom} below line</span>}
      </span>
      <span className={cx('rk-scorebar-track', result.breached && 'is-over')} aria-hidden="true">
        <span className="rk-scorebar-fill" style={{ width: pct(result.residual) }} />
        <span className="rk-scorebar-mark" style={{ left: pct(result.threshold) }} />
      </span>
    </span>
  );
}

function RegisterTable({ groups, appetite, onAction, grouped }) {
  return (
    <div className="rk-table-wrap">
      <table className="rk-table rk-table--register">
        <caption className="rk-sr-only">Risk register{grouped ? ', grouped' : ''}. Each row shows category and owner under the title.</caption>
        <thead>
          <tr>
            <th scope="col">Risk</th>
            <th scope="col">Likelihood × impact</th>
            <th scope="col">Score vs appetite</th>
            <th scope="col">Status</th>
            <th scope="col" className="rk-col-review">Review</th>
            <th scope="col"><span className="rk-sr-only">Actions</span></th>
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.key || 'all'}>
            {grouped && <tr className="rk-group-row"><th scope="rowgroup" colSpan={6}>{g.key}<span>{plural(g.risks.length, 'risk')}</span></th></tr>}
            {g.risks.map((r) => {
              const a = appetiteOf(r, appetite);
              return (
                <tr key={r.id} className={cx(a.breached && 'is-breached')}>
                  <th scope="row" data-label="Risk" className="rk-cell-risk">
                    <span className="rk-risk-head"><span className="rk-id-chip">{r.id}</span><Link to={`/risks/${r.id}`} className="rk-risk-link">{r.title}</Link></span>
                    <span className="rk-risk-meta">{r.category}<span aria-hidden="true"> · </span><span className="rk-sr-only">, owner </span>{r.owner}</span>
                  </th>
                  <td data-label="Likelihood × impact" className="rk-cell-li">
                    <span className="rk-sr-only">Likelihood {r.likelihood} of 5, impact {r.impact} of 5</span>
                    <Meter label="L" value={r.likelihood} />
                    <Meter label="I" value={r.impact} />
                  </td>
                  <td data-label="Score vs appetite"><ScoreBar risk={r} result={a} /></td>
                  <td data-label="Status"><StatusChip status={r.status} /></td>
                  <td data-label="Review" className="rk-col-review">{r.reviewDate ?? <span className="rk-muted">Not set</span>}</td>
                  <td className="rk-cell-actions"><RowActions risk={r} onAction={onAction} /></td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}

function PriorityList({ items, excluded }) {
  return (
    <>
      <p className="rk-panel-note"><Info size={14} aria-hidden="true" /><span>Ranked by residual risk — breached risks first, then by score descending. Accepted risks are excluded{excluded.length ? ` (${excluded.join(', ')})` : ''}. Used by Audit and Compliance to prioritise what to test and fix. Ties are broken by risk ID in this prototype.</span></p>
      <div className="rk-table-wrap">
        <table className="rk-table rk-table--feed">
          <caption className="rk-sr-only">Priority feed, highest priority first</caption>
          <thead><tr><th scope="col" className="rk-num">#</th><th scope="col">Risk</th><th scope="col">Residual</th><th scope="col">Appetite</th><th scope="col">Controls</th><th scope="col">State</th></tr></thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={it.risk.id} className={cx(it.breached && 'is-breached')}>
                <td data-label="Rank" className="rk-num rk-rank">{i + 1}</td>
                <th scope="row" data-label="Risk" className="rk-cell-risk">
                  <Link to={`/risks/${it.risk.id}`} className="rk-risk-link">{it.risk.title}</Link>
                  <span className="rk-id">{it.risk.id} · {it.risk.category}</span>
                </th>
                <td data-label="Residual"><span className="rk-score-cell"><ScoreBadge score={it.residual} compact /><span className="rk-formula">L{it.risk.likelihood} × I{it.risk.impact}</span></span></td>
                <td data-label="Appetite"><AppetiteBadge result={it} /></td>
                <td data-label="Controls">{plural(it.risk.controls.length, 'control')} mapped</td>
                <td data-label="State"><StatusChip status={it.risk.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function RiskRegister() {
  const { risks, appetite } = useRiskStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get('view') === 'priority' ? 'priority' : 'register';
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const [applied, setApplied] = useState(() => searchParams.get('q') ?? '');
  const [groupBy, setGroupBy] = useState('');
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const tabRefs = useRef({});
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const notify = useCallback((message, tone = 'success') => {
    setToast({ message, tone });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 6000);
  }, []);
  const setParam = useCallback((key, value, push = false) => {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value); else next.delete(key);
    setSearchParams(next, { replace: !push });
  }, [setSearchParams]);

  const compiled = useMemo(() => compileRiskQuery(applied), [applied]);
  const draft = useMemo(() => compileRiskQuery(query), [query]);
  const filtered = useMemo(() => (compiled.ok ? risks.filter((r) => compiled.test(r, appetite)) : risks), [risks, compiled, appetite]);
  const stats = useMemo(() => overview(risks, appetite), [risks, appetite]);
  const groups = useMemo(() => groupRisks(filtered, groupBy, appetite), [filtered, groupBy, appetite]);
  const feed = useMemo(() => priorityFeed(filtered, appetite), [filtered, appetite]);
  const excluded = filtered.filter((r) => r.status === 'Accepted').map((r) => r.id);
  const searching = !compiled.empty && compiled.ok;

  const runSearch = (q = query) => { setQuery(q); setApplied(q); setParam('q', q.trim()); };
  const clearSearch = () => runSearch('');
  const activeCell = useMemo(() => { const m = applied.trim().match(/^likelihood = ([1-5]) and impact = ([1-5])$/); return m ? `${m[1]}-${m[2]}` : null; }, [applied]);
  const pickCell = (l, i) => runSearch(activeCell === `${l}-${i}` ? '' : `likelihood = ${l} and impact = ${i}`);
  const quick = useMemo(() => [
    { label: 'Open', query: 'status in ("OPEN", "REOPENED")' },
    { label: 'Above appetite', query: 'breach_state = "breached"' },
    { label: 'Mitigating', query: 'status = "MITIGATING"' },
    { label: 'Accepted', query: 'status = "ACCEPTED"' },
    { label: 'Not reviewed', query: 'review_date is empty' },
  ].map((q) => { const c = compileRiskQuery(q.query); return { ...q, count: risks.filter((r) => c.test(r, appetite)).length }; }), [risks, appetite]);
  // Live search, like production: every complete query applies as you type; an unfinished one keeps the last results.
  const onQueryChange = (q) => {
    setQuery(q);
    if (compileRiskQuery(q).ok) { setApplied(q); setParam('q', q.trim()); }
  };

  const selectView = (key, focus) => {
    if (key !== view) setParam('view', key === 'priority' ? 'priority' : '', true);
    if (focus) tabRefs.current[key]?.focus();
  };
  const onTabKey = (e) => {
    const i = VIEWS.findIndex((v) => tabRefs.current[v.key] === document.activeElement);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: VIEWS.length - 1 }[e.key];
    if (to === undefined || i < 0) return;
    e.preventDefault();
    selectView(VIEWS[(to + VIEWS.length) % VIEWS.length].key, true);
  };

  const onAction = (action, id) => setModal({ type: 'action', action, id });
  const confirmAction = () => {
    const r = risks.find((x) => x.id === modal.id);
    if (modal.action === 'delete') { riskStore.deleteRisk(r.id); notify(`Deleted ${r.id} from the local register.`); }
    if (modal.action === 'close') { riskStore.updateRisk(r.id, { status: 'Closed' }, 'Closed in prototype'); notify(`${r.id} is now CLOSED.`); }
    if (modal.action === 'reopen') { riskStore.updateRisk(r.id, { status: 'Reopened' }, r.status === 'Accepted' ? 'Reopened in prototype (acceptance withdrawn)' : 'Reopened in prototype'); notify(`${r.id} is now REOPENED.`); }
    setModal(null);
  };
  const createRisk = (data) => {
    const id = nextRiskId(risks);
    riskStore.addRisk({ ...data, id, asset: null, linkedVendors: null, raisedFromIncident: null, controls: [], incidents: [], evidence: [], comments: [], createdBy: 'Demo Admin (local)', createdAt: todayIso(), updatedAt: null, productionPath: null, history: { verified: false, events: [] } });
    setModal(null);
    notify(`Created ${id} in the local register.`);
  };
  const runExport = (format) => {
    const name = exportRisks(filtered, appetite, format);
    if (name) notify(`Downloaded ${name} with ${plural(filtered.length, 'risk')}.`);
  };

  const actionRisk = modal?.type === 'action' ? risks.find((r) => r.id === modal.id) : null;

  return (
    <div className="rk-page">
      <header className="rk-head">
        <div className="rk-head-text">
          <h2 className="rk-title" tabIndex={-1}>Risk Register</h2>
          <p className="rk-subtitle">Every risk the organisation carries, scored by likelihood × impact and checked against the risk appetite.</p>
        </div>
        <div className="rk-head-actions">
          <button type="button" className="rk-button rk-button--ghost" onClick={() => setModal({ type: 'appetite' })}><ShieldAlert size={15} aria-hidden="true" />Risk Appetite</button>
          <button type="button" className="rk-button rk-button--ghost" onClick={() => setModal({ type: 'import' })}><Upload size={15} aria-hidden="true" />Import CSV</button>
          <MenuButton label="Export" icon={Download} onSelect={runExport}
            items={[{ value: 'csv', label: 'CSV', hint: 'Opens in Excel, Sheets and data tools' }, { value: 'pdf', label: 'PDF', hint: 'Uses your browser’s print dialog' }, { value: 'html', label: 'HTML', hint: 'Opens in a browser' }]} />
          <button type="button" className="rk-button rk-button--primary" onClick={() => setModal({ type: 'new' })}><Plus size={16} aria-hidden="true" />New Risk</button>
        </div>
      </header>

      <RiskPosture risks={risks} threshold={appetite.global} stats={stats} activeCell={activeCell} onPickCell={pickCell} />

      <section className="rk-workspace" aria-label="Risk register workspace">
        <div className="rk-toolbar">
          <RiskSearchBar value={query} onChange={onQueryChange} matchCount={filtered.length} pending={query.trim() && !draft.ok ? draft.error : ''} onOpenHelp={() => setModal({ type: 'help' })} />
          <div className="rk-quick" role="group" aria-label="Quick filters">
            {quick.map((q) => (
              <button key={q.label} type="button" className={cx('rk-quick-chip', applied.trim() === q.query && 'is-active')} aria-pressed={applied.trim() === q.query} onClick={() => runSearch(applied.trim() === q.query ? '' : q.query)}>
                {q.label}<span>{q.count}</span>
              </button>
            ))}
          </div>
          {searching && (
            <div className="rk-search-status" aria-live="polite">
              <span>{plural(filtered.length, 'row')} matched</span>
              {filtered.length > 0 && <button type="button" className="rk-link" onClick={() => runExport('csv')}>Download these {filtered.length}</button>}
            </div>
          )}
        </div>

        <div className="rk-subbar">
          <div className="rk-tabs" role="tablist" aria-label="Risk views" onKeyDown={onTabKey}>
            {VIEWS.map((v) => {
              const Icon = v.icon;
              return (
                <button key={v.key} ref={(el) => { tabRefs.current[v.key] = el; }} type="button" role="tab" id={`rk-tab-${v.key}`} aria-controls={`rk-panel-${v.key}`}
                  aria-selected={view === v.key} tabIndex={view === v.key ? 0 : -1} className={cx('rk-tab', view === v.key && 'is-active')} onClick={() => selectView(v.key)}>
                  <Icon size={15} aria-hidden="true" />{v.label}<span className="rk-tab-count">{v.key === 'priority' ? feed.length : filtered.length}</span>
                </button>
              );
            })}
          </div>
          {view === 'register' && (
            <label className="rk-group">
              <span>Group by</span>
              <span className="rk-select">
                <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
                  {groupByOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </span>
            </label>
          )}
        </div>

        <div role="tabpanel" id={`rk-panel-${view}`} aria-labelledby={`rk-tab-${view}`} className="rk-panel">
          {!risks.length ? (
            <EmptyState icon={ShieldAlert} title="The register is empty" actions={<button type="button" className="rk-button rk-button--primary" onClick={() => setModal({ type: 'new' })}><Plus size={15} aria-hidden="true" />New Risk</button>}>
              Every risk was deleted in this session. Refresh the page to restore the audited snapshot.
            </EmptyState>
          ) : searching && !filtered.length ? (
            <EmptyState icon={SearchX} tone="filter" title="No risks match this search" actions={<button type="button" className="rk-button" onClick={clearSearch}>Clear the search</button>}>
              Nothing in the register matches <code>{applied.trim()}</code>. Widen it or clear it to see everything.
            </EmptyState>
          ) : view === 'register' ? (
            <>
              <RegisterTable groups={groups} appetite={appetite} onAction={onAction} grouped={Boolean(groupBy)} />
              <p className="rk-pager">{filtered.length ? `1–${filtered.length} of ${filtered.length}` : ''}</p>
            </>
          ) : feed.length ? (
            <PriorityList items={feed} excluded={excluded} />
          ) : (
            <EmptyState icon={Gauge} tone="filter" title="Nothing to prioritise">Every matching risk is accepted, and accepted risks are excluded from the Priority Feed.</EmptyState>
          )}
        </div>
      </section>

      <p className="rk-local-note"><Info size={13} aria-hidden="true" />Audited snapshot of production (25 Nov 2026) with four dummy risks. Changes here are demo-only: they stay on these pages until you refresh, and nothing is sent to production.</p>

      {modal?.type === 'help' && <SearchHelp onClose={() => setModal(null)} onPick={(q) => { setModal(null); runSearch(q); }} />}
      {modal?.type === 'appetite' && <AppetiteDialog appetite={appetite} risks={risks} onClose={() => setModal(null)} onSave={(next) => { riskStore.setAppetite(next); setModal(null); notify('Saved risk appetite thresholds locally.'); }} />}
      {modal?.type === 'import' && <ImportDialog risks={risks} onClose={() => setModal(null)} onImport={(rows) => { riskStore.importRisks(rows); setModal(null); notify(`Imported ${plural(rows.length, 'risk')} into the local register.`); }} />}
      {modal?.type === 'new' && <RiskWizard appetite={appetite} onClose={() => setModal(null)} onSave={createRisk} />}
      {actionRisk && <RiskActionDialog action={modal.action} risk={actionRisk} appetite={appetite} onClose={() => setModal(null)} onConfirm={confirmAction} />}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
