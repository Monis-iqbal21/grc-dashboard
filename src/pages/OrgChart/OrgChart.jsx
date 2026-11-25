import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpToLine, ChevronDown, ChevronUp, ChevronsDownUp, ChevronsUpDown, CircleCheck, CircleDashed, Info, LayoutGrid,
  ListTree, Maximize, Minus, Network, Plus, Search, SearchX, Upload, Workflow, X,
} from 'lucide-react';
import { boxTypes, orgDatasets } from '../../data/orgChartData.js';
import { applyImport, computeLayout, computeStats, cx, holderOf, indexRecords, matchSet, revealSet, typeLabel } from './orgModel.js';
import { exportCsv, exportHtml, exportPdf } from './orgExport.js';
import { OrgCanvas } from './OrgCanvas.jsx';
import { OrgList } from './OrgList.jsx';
import { OrgDetail } from './OrgDetail.jsx';
import { OrgForm } from './OrgForm.jsx';
import { ExportMenu, ImportDialog, RemoveDialog } from './OrgDialogs.jsx';
import './OrgChart.css';

function Stats({ stats }) {
  const items = [
    { key: 'total', label: 'Boxes', value: stats.total, icon: Network, hint: 'On the chart' },
    { key: 'levels', label: 'Levels', value: stats.levels, icon: ListTree, hint: 'Deepest reporting line' },
    { key: 'roots', label: 'Top-level', value: stats.roots, icon: ArrowUpToLine, hint: stats.roots > 1 ? 'More than one box reports to nobody' : 'Single top of the chart', warn: stats.roots > 1 },
    { key: 'vacant', label: 'Vacant', value: stats.vacant, icon: CircleDashed, hint: stats.vacant ? 'Boxes with nobody named' : 'Every box has a holder', warn: stats.vacant > 0 },
  ];
  return (
    <dl className="org-stats" aria-label="Chart overview">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.key} className={cx('org-stat', item.warn && 'is-warn')}>
            <span className="org-stat-icon"><Icon size={16} aria-hidden="true" /></span>
            <dt>{item.label}</dt>
            <dd><strong>{item.value}</strong><span>{item.hint}</span></dd>
          </div>
        );
      })}
    </dl>
  );
}

function PrintOutline({ index }) {
  const row = (id) => {
    const record = index.byId.get(id);
    const holder = holderOf(record);
    return (
      <li key={id}>
        <strong>{record.name}</strong> <em>{typeLabel(record.kind)}{holder && holder.name !== record.name ? `, ${holder.name}` : ''}{record.description ? `, ${record.description}` : ''}{!holder && !record.archived ? ', vacant' : ''}{record.archived ? ', archived' : ''}</em>
        {index.children.get(id).length > 0 && <ul>{index.children.get(id).map(row)}</ul>}
      </li>
    );
  };
  return <div className="org-print" aria-hidden="true"><h1>Organisation Hierarchy</h1><ul>{index.roots.map(row)}</ul></div>;
}

export default function OrgChart() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [dataset, setDataset] = useState('snapshot');
  const [records, setRecords] = useState(() => orgDatasets.snapshot.records);
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const [selectedId, setSelectedId] = useState(null);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [fitSignal, setFitSignal] = useState(0);
  const [matchIndex, setMatchIndex] = useState(0);
  const canvasRef = useRef(null);
  const toastTimer = useRef(null);

  const view = searchParams.get('view') === 'list' ? 'list' : 'chart';
  const kindParam = searchParams.get('type') ?? '';
  const kind = boxTypes.some((type) => type.value === kindParam) ? kindParam : '';

  const setParam = useCallback((key, value) => {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  }, [setSearchParams]);
  useEffect(() => {
    if ((new URLSearchParams(window.location.search).get('q') ?? '') !== query) setParam('q', query);
  }, [query, setParam]);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const notify = useCallback((message, tone = 'success') => {
    setToast({ message, tone });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 6000);
  }, []);

  const index = useMemo(() => indexRecords(records), [records]);
  const stats = useMemo(() => computeStats(records), [records]);
  const matches = useMemo(() => matchSet(records, query, kind), [records, query, kind]);
  const reveal = useMemo(() => revealSet(index, matches), [index, matches]);
  const isOpen = useCallback((id) => reveal.has(id) || !collapsed.has(id), [reveal, collapsed]);
  const layout = useMemo(() => computeLayout(index, isOpen), [index, isOpen]);
  const matchOrder = useMemo(() => (matches ? index.order.filter((id) => matches.has(id)) : []), [index, matches]);
  const activeMatchId = matchOrder.length ? matchOrder[Math.min(matchIndex, matchOrder.length - 1)] : null;
  // "Collapse all" folds every branch below the top level, so the chart keeps its top two levels.
  const allParents = useMemo(() => index.order.filter((id) => index.children.get(id).length && !index.roots.includes(id)), [index]);
  const allCollapsed = allParents.length > 0 && allParents.every((id) => collapsed.has(id));
  const filtering = Boolean(matches);

  const toggle = useCallback((id) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const expandAll = () => { setCollapsed(new Set()); setFitSignal((n) => n + 1); };
  const collapseAll = () => {
    setCollapsed(new Set(allParents));
    setFitSignal((n) => n + 1);
  };

  const clearSearch = () => { setQuery(''); setParam('type', ''); setMatchIndex(0); };
  const stepMatch = (delta) => {
    if (!matchOrder.length) return;
    setMatchIndex((current) => (current + delta + matchOrder.length) % matchOrder.length);
  };

  const openForm = (recordId, parentId = null) => setModal({ type: 'form', recordId, parentId });

  const saveBox = (data) => {
    const editing = modal?.recordId;
    if (editing) {
      setRecords((current) => current.map((record) => (record.id === editing ? { ...record, ...data } : record)));
      notify(`Saved changes to ${data.name}.`);
    } else {
      const id = `box-${Date.now()}`;
      setRecords((current) => [...current, { id, archived: false, ...data }]);
      if (data.parentId) setCollapsed((current) => { const next = new Set(current); next.delete(data.parentId); return next; });
      const parentName = data.parentId ? index.byId.get(data.parentId)?.name : null;
      notify(`Added ${data.name}${parentName ? ` under ${parentName}` : ' at the top of the chart'}.`);
      requestAnimationFrame(() => requestAnimationFrame(() => canvasRef.current?.centerOn(id)));
    }
    setModal(null);
  };

  const removeBox = (id, mode) => {
    const record = index.byId.get(id);
    const below = new Set();
    const walk = (current) => index.children.get(current)?.forEach((child) => { below.add(child); walk(child); });
    walk(id);
    setRecords((current) => (mode === 'branch'
      ? current.filter((item) => item.id !== id && !below.has(item.id))
      : current.filter((item) => item.id !== id).map((item) => (item.parentId === id ? { ...item, parentId: record.parentId } : item))));
    setModal(null);
    setSelectedId(null);
    notify(mode === 'branch' && below.size ? `Removed ${record.name} and ${below.size} box${below.size === 1 ? '' : 'es'} under it.` : `Removed ${record.name}.${index.children.get(id).length ? ' Its reports moved up one level.' : ''}`);
  };

  const applyImportPreview = (preview, mode) => {
    setRecords((current) => applyImport(preview, current, mode));
    setModal(null);
    setSelectedId(null);
    setCollapsed(new Set());
    setFitSignal((n) => n + 1);
    notify(mode === 'replace' ? `Replaced the chart with ${preview.rows.length} boxes.` : `Imported ${preview.toAdd} new and ${preview.toUpdate} updated box${preview.toAdd + preview.toUpdate === 1 ? '' : 'es'}.`);
  };

  const switchDataset = (key) => {
    if (key === dataset) return;
    setDataset(key);
    setRecords(orgDatasets[key].records);
    setCollapsed(new Set());
    setSelectedId(null);
    setFitSignal((n) => n + 1);
    notify(`Showing the ${orgDatasets[key].label.toLowerCase()}. Local changes to the previous data were discarded.`, 'info');
  };

  const runExport = (format) => {
    if (format === 'csv') notify(`Downloaded ${exportCsv(records)}.`);
    else if (format === 'html') notify(`Downloaded ${exportHtml(records)}.`);
    else exportPdf();
  };

  const selectBox = (id) => {
    setSelectedId(id);
    if (view === 'chart') canvasRef.current?.centerOn(id, undefined, true);
  };
  const closeDetail = () => {
    const id = selectedId;
    setSelectedId(null);
    if (id && view === 'chart') canvasRef.current?.focusNode(id);
  };

  const zoomPercent = `${Math.round(zoom * 100)}%`;
  const noResults = filtering && matches.size === 0;
  const selected = selectedId && index.byId.has(selectedId) ? selectedId : null;

  return (
    <div className="org-page">
      <header className="org-head">
        <div className="org-head-text">
          <h2 className="org-title">Organisation Hierarchy</h2>
          <p className="org-subtitle">Who reports to whom, across units, departments, teams and positions.</p>
        </div>
        <div className="org-head-actions">
          <ExportMenu disabled={!records.length} onSelect={runExport} />
          <button type="button" className="org-button" onClick={() => setModal({ type: 'import' })}><Upload size={15} aria-hidden="true" /> Import CSV</button>
          <button type="button" className="org-button org-button--primary" onClick={() => openForm(null, null)}><Plus size={16} aria-hidden="true" /> Add box</button>
        </div>
      </header>

      <p className="org-access-note">
        <Info size={15} aria-hidden="true" />
        <span>Access still follows departments and teams. Pair them with boxes on this chart to switch over.</span>
        <span className="org-access-tag" title="The Org Structure page is not part of this prototype.">Switch-over happens in Org Structure</span>
      </p>

      <div className="org-overview">
        <Stats stats={stats} />
        <div className="org-dataset">
          <span id="org-dataset-label">Sample data</span>
          <div className="org-seg org-seg--sm" role="radiogroup" aria-labelledby="org-dataset-label">
            {Object.entries(orgDatasets).map(([key, value]) => (
              <button key={key} type="button" role="radio" aria-checked={dataset === key} className={cx(dataset === key && 'is-active')} title={value.note} onClick={() => switchDataset(key)}>{value.label}</button>
            ))}
          </div>
        </div>
      </div>

      <section className="org-workspace" aria-label="Organisation hierarchy workspace">
        <div className="org-toolbar">
          <div className={cx('org-search', noResults && 'has-none')}>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search boxes by name, holder, type, code, location, title or team"
              placeholder="Search names, titles, codes, teams…"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setMatchIndex(0); }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && matchOrder.length) { event.preventDefault(); stepMatch(event.shiftKey ? -1 : 1); }
                if (event.key === 'Escape' && query) { event.preventDefault(); setQuery(''); }
              }}
            />
            {filtering && (
              <span className="org-search-count" aria-live="polite">
                {matches.size === 0 ? 'No matches' : view === 'chart' && matchOrder.length > 1 ? `${matchOrder.indexOf(activeMatchId) + 1} of ${matches.size}` : `${matches.size} match${matches.size === 1 ? '' : 'es'}`}
              </span>
            )}
            {view === 'chart' && matchOrder.length > 1 && (
              <span className="org-search-step">
                <button type="button" className="org-icon-button" aria-label="Previous match" onClick={() => stepMatch(-1)}><ChevronUp size={15} aria-hidden="true" /></button>
                <button type="button" className="org-icon-button" aria-label="Next match" onClick={() => stepMatch(1)}><ChevronDown size={15} aria-hidden="true" /></button>
              </span>
            )}
            {query && <button type="button" className="org-icon-button" aria-label="Clear search" onClick={() => setQuery('')}><X size={15} aria-hidden="true" /></button>}
          </div>

          <span className="org-select org-type-filter">
            <select aria-label="Filter by box type" value={kind} onChange={(event) => { setParam('type', event.target.value); setMatchIndex(0); }}>
              <option value="">All types</option>
              {boxTypes.map((type) => <option key={type.value} value={type.value}>{type.plural}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </span>

          <div className="org-toolbar-end">
            <div className="org-seg" role="radiogroup" aria-label="View">
              <button type="button" role="radio" aria-checked={view === 'chart'} className={cx(view === 'chart' && 'is-active')} onClick={() => setParam('view', '')}><Workflow size={15} aria-hidden="true" /><span>Chart</span></button>
              <button type="button" role="radio" aria-checked={view === 'list'} className={cx(view === 'list' && 'is-active')} onClick={() => setParam('view', 'list')}><LayoutGrid size={15} aria-hidden="true" /><span>List</span></button>
            </div>
            <div className="org-tool-group" role="group" aria-label="Branches">
              <button type="button" className="org-tool" onClick={expandAll} disabled={!collapsed.size} title="Expand all"><ChevronsUpDown size={15} aria-hidden="true" /><span>Expand all</span></button>
              <button type="button" className="org-tool" onClick={collapseAll} disabled={allCollapsed || !allParents.length} title="Collapse all"><ChevronsDownUp size={15} aria-hidden="true" /><span>Collapse all</span></button>
            </div>
            {view === 'chart' && (
              <div className="org-tool-group org-zoom" role="group" aria-label="Zoom">
                <button type="button" className="org-tool org-tool--icon" aria-label="Zoom out" title="Zoom out" onClick={() => canvasRef.current?.zoomOut()}><Minus size={15} aria-hidden="true" /></button>
                <button type="button" className="org-tool org-zoom-value" aria-label={`Zoom ${zoomPercent}. Reset to 100%`} title="Reset to 100%" onClick={() => canvasRef.current?.reset()}>{zoomPercent}</button>
                <button type="button" className="org-tool org-tool--icon" aria-label="Zoom in" title="Zoom in" onClick={() => canvasRef.current?.zoomIn()}><Plus size={15} aria-hidden="true" /></button>
                <button type="button" className="org-tool" onClick={() => canvasRef.current?.fit()} title="Fit the chart to the workspace"><Maximize size={15} aria-hidden="true" /><span>Fit</span></button>
              </div>
            )}
          </div>
        </div>

        {!records.length ? (
          <div className="org-empty">
            <span className="org-empty-icon"><Network size={20} aria-hidden="true" /></span>
            <strong>No structure yet</strong>
            <span>Upload a CSV of what each team or position reports to, or add the first box by hand. Both end up in the same chart.</span>
            <div className="org-empty-actions">
              <button type="button" className="org-button org-button--primary" onClick={() => setModal({ type: 'import' })}><Upload size={15} aria-hidden="true" /> Upload CSV</button>
              <button type="button" className="org-button" onClick={() => openForm(null, null)}><Plus size={15} aria-hidden="true" /> Add manually</button>
            </div>
          </div>
        ) : (
          <div className={cx('org-stage', `org-stage--${view}`)}>
            {view === 'chart' ? (
              <OrgCanvas
                ref={canvasRef}
                index={index}
                layout={layout}
                isOpen={isOpen}
                onToggle={toggle}
                selectedId={selected}
                onSelect={selectBox}
                onAddReport={(id) => openForm(null, id)}
                matches={matches}
                activeMatchId={activeMatchId}
                fitSignal={fitSignal}
                onZoomChange={setZoom}
              />
            ) : (
              <OrgList index={index} isOpen={isOpen} onToggle={toggle} matches={matches} selectedId={selected} onSelect={setSelectedId} onAddReport={(id) => openForm(null, id)} />
            )}
            {noResults && (
              <div className="org-no-results" role="status">
                <SearchX size={20} aria-hidden="true" />
                <strong>No boxes match{query ? ` “${query.trim()}”` : ''}{kind ? ` in ${boxTypes.find((type) => type.value === kind).plural.toLowerCase()}` : ''}</strong>
                <span>Search looks at names, holders, titles, codes, locations and teams.</span>
                <button type="button" className="org-button" onClick={clearSearch}>Clear search and filter</button>
              </div>
            )}
          </div>
        )}
      </section>

      <p className="org-local-note"><Info size={13} aria-hidden="true" /> {orgDatasets[dataset].note} Changes stay in this browser tab and are never sent to production.</p>

      <PrintOutline index={index} />

      {selected && (
        <OrgDetail
          key={selected}
          index={index}
          id={selected}
          onClose={closeDetail}
          onSelect={selectBox}
          onEdit={(id) => openForm(id)}
          onAddReport={(id) => openForm(null, id)}
          onRemove={(id) => setModal({ type: 'remove', id })}
        />
      )}
      {modal?.type === 'form' && (
        <OrgForm
          index={index}
          records={records}
          record={modal.recordId ? index.byId.get(modal.recordId) : null}
          defaultParentId={modal.parentId}
          onClose={() => setModal(null)}
          onSave={saveBox}
        />
      )}
      {modal?.type === 'remove' && index.byId.has(modal.id) && (
        <RemoveDialog index={index} id={modal.id} onCancel={() => setModal(null)} onConfirm={(mode) => removeBox(modal.id, mode)} />
      )}
      {modal?.type === 'import' && <ImportDialog records={records} onCancel={() => setModal(null)} onApply={applyImportPreview} />}

      {toast && createPortal(
        <div className={cx('org-toast', `org-toast--${toast.tone}`)} role="status" aria-live="polite">
          {toast.tone === 'success' ? <CircleCheck size={17} aria-hidden="true" /> : <Info size={17} aria-hidden="true" />}
          <span>{toast.message}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setToast(null)}><X size={14} aria-hidden="true" /></button>
        </div>,
        document.body,
      )}
    </div>
  );
}
