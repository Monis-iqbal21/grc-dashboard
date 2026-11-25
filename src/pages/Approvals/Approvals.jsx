import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { CircleCheck, Clock3, FilterX, Info, Layers, PenLine, Plus, TriangleAlert, X } from 'lucide-react';
import { approvalStatuses, currentApprovalUser, initialApprovals } from '../../data/approvalsData.js';
import { compileApprovalQuery, validateApprovalQuery } from './approvalSearch.js';
import { countBy, cx, isOverdue, needsMyAction, prototypeNow, recalculateStatus, statusLabel } from './approvalModel.js';
import { exportCsv, exportHtml, exportPdf } from './approvalExport.js';
import { ApprovalSearchBar, ApprovalSearchHelp } from './ApprovalSearchBar.jsx';
import { ApprovalList } from './ApprovalList.jsx';
import { ApprovalDetail } from './ApprovalDetail.jsx';
import { NewApprovalForm } from './NewApprovalForm.jsx';
import { ExportColumnsDialog, ExportMenu } from './ApprovalExport.jsx';
import { ConfirmDialog } from './ApprovalUi.jsx';
import './Approvals.css';

const STATUS_FILTERS = [{ value: 'all', label: 'All' }, ...approvalStatuses];
const STATUS_VALUES = STATUS_FILTERS.map((item) => item.value);

/** Read-only register totals. Filtering lives in the toolbar below. */
function Summary({ requests }) {
  const counts = countBy(requests);
  const overdue = requests.filter(isOverdue).length;
  const items = [
    { key: 'all', label: 'Total requests', value: counts.all, caption: 'In this register', icon: Layers },
    { key: 'pending', label: 'Pending', value: counts.pending, caption: 'Awaiting decisions', icon: Clock3, tone: 'warning' },
    { key: 'approved', label: 'Approved', value: counts.approved, caption: 'Currently valid', icon: CircleCheck, tone: 'success' },
    { key: 'overdue', label: 'Overdue', value: overdue, caption: overdue ? 'Past approver due date' : 'Nothing past due', icon: TriangleAlert, tone: overdue ? 'danger' : 'muted' },
  ];
  return (
    <section className="apr-summary" aria-label="Approval summary">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.key} className={cx('apr-summary-item', item.tone && `is-${item.tone}`)}>
            <span className="apr-summary-icon"><Icon size={16} aria-hidden="true" /></span>
            <span className="apr-summary-text">
              <span className="apr-summary-label">{item.label}</span>
              <span className="apr-summary-value">
                <strong>{item.value}</strong>
                <small>{item.caption}</small>
              </span>
            </span>
          </div>
        );
      })}
    </section>
  );
}

export default function Approvals() {
  const [requests, setRequests] = useState(initialApprovals);
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  // The query lives in local state so typing stays instant; it is mirrored to
  // ?q= (router navigations run in a transition and would lag a controlled input).
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const statusParam = searchParams.get('status') ?? 'all';
  const status = STATUS_VALUES.includes(statusParam) ? statusParam : 'all';
  // Quick filters combine with the status tab (e.g. Pending + Overdue).
  const mineOnly = searchParams.get('mine') === '1' || statusParam === 'mine';
  const overdueOnly = searchParams.get('overdue') === '1';
  const openRef = searchParams.get('open');

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 450);
    return () => window.clearTimeout(timer);
  }, []);

  // Mark the status tab strip when tabs are scrolled out of view so CSS can fade that edge.
  const tabsRef = useRef(null);
  useEffect(() => {
    const tabs = tabsRef.current;
    if (!tabs) return undefined;
    const update = () => {
      tabs.classList.toggle('is-clipped-start', tabs.scrollLeft > 1);
      tabs.classList.toggle('is-clipped-end', tabs.scrollLeft + tabs.clientWidth < tabs.scrollWidth - 1);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(tabs);
    tabs.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      tabs.removeEventListener('scroll', update);
    };
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const notify = useCallback((message, tone = 'success') => {
    setToast({ message, tone });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 6500);
  }, []);

  const setParam = useCallback((key, value) => {
    // Read the live URL so quick successive updates never overwrite each other.
    const next = new URLSearchParams(window.location.search);
    if (value && value !== 'all') next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  }, [setSearchParams]);

  useEffect(() => {
    if ((new URLSearchParams(window.location.search).get('q') ?? '') !== query) setParam('q', query);
  }, [query, setParam]);

  const queryError = useMemo(() => validateApprovalQuery(query), [query]);
  const queryMatches = useMemo(() => {
    if (queryError || !query.trim()) return requests;
    return requests.filter(compileApprovalQuery(query));
  }, [query, queryError, requests]);
  const rows = useMemo(() => queryMatches.filter((request) => {
    if (status !== 'all' && request.status !== status) return false;
    if (mineOnly && !needsMyAction(request)) return false;
    if (overdueOnly && !isOverdue(request)) return false;
    return true;
  }), [queryMatches, status, mineOnly, overdueOnly]);

  const counts = useMemo(() => countBy(requests), [requests]);
  const overdueCount = useMemo(() => requests.filter(isOverdue).length, [requests]);
  const visiblePending = rows.filter((request) => request.status === 'pending').length;
  const detail = openRef ? requests.find((request) => request.ref === openRef) : null;
  const emptyKind = !requests.length ? 'register' : query.trim() ? 'search' : 'status';

  const clearFilters = () => {
    setQuery('');
    const next = new URLSearchParams(window.location.search);
    ['status', 'mine', 'overdue'].forEach((key) => next.delete(key));
    setSearchParams(next, { replace: true });
  };
  const toggleFlag = (key, on) => {
    const next = new URLSearchParams(window.location.search);
    if (statusParam === 'mine') next.delete('status');
    if (on) next.set(key, '1');
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const openDetail = (request) => setParam('open', request.ref);
  const closeDetail = () => setParam('open', '');

  const createRequest = (form) => {
    const next = Math.max(0, ...requests.map((request) => Number(request.ref.replace('APR-', '')) || 0)) + 1;
    const ref = `APR-${String(next).padStart(3, '0')}`;
    const now = prototypeNow();
    const request = {
      id: `apr-${next}-${Date.now()}`,
      ref,
      title: form.title,
      description: form.description,
      subject: { type: form.subjectType, ref: form.subject.ref, label: form.subject.label },
      createdBy: currentApprovalUser.name,
      createdAt: now,
      updatedAt: now,
      status: 'pending',
      routingOrder: form.routingOrder,
      quorum: form.quorum,
      validityDays: form.validityDays,
      validFrom: '',
      validUntil: '',
      dueDate: form.dueDate,
      steps: form.steps.map((step, index) => ({ id: `${ref}-${index + 1}`, ...step, decision: 'pending' })),
    };
    setRequests((current) => [request, ...current]);
    setModal(null);
    notify(`${ref} created and routed to ${form.steps.map((step) => step.assignee.name).join(', ')}. Local prototype only — no request was sent.`);
  };

  const decideStep = (request, step, decision, signature, comment) => {
    const now = prototypeNow();
    setRequests((current) => current.map((item) => {
      if (item.id !== request.id) return item;
      const steps = item.steps.map((entry) => (entry.id === step.id ? {
        ...entry, decision, decidedBy: currentApprovalUser.name, decidedAt: now, signature, comment,
      } : entry));
      return recalculateStatus({ ...item, steps, updatedAt: now });
    }));
    notify(`${decision === 'approved' ? 'Approved and signed' : 'Rejected'} ${request.ref} as ${signature}. Saved in this session only.`);
  };

  const cancelRequest = (request) => {
    setRequests((current) => current.map((item) => (item.id === request.id ? { ...item, status: 'cancelled', updatedAt: prototypeNow() } : item)));
    setConfirm(null);
    notify(`${request.ref} was cancelled. Approvers can no longer sign it. Local prototype only.`);
  };

  const deleteRequest = (request) => {
    setRequests((current) => current.filter((item) => item.id !== request.id));
    setConfirm(null);
    if (openRef === request.ref) closeDetail();
    notify(`${request.ref} was deleted from this session's sample data.`);
  };

  const copyLink = async (request, step) => {
    const link = `${window.location.origin}/approvals?open=${request.ref}`;
    try {
      await navigator.clipboard.writeText(link);
      notify(`Mock e-sign link for ${step.assignee.name} copied. In this prototype it only reopens ${request.ref}; nothing was sent.`, 'info');
    } catch {
      notify(`Copying isn't available in this browser. The mock link is ${link}`, 'info');
    }
  };

  const runExport = (format) => {
    if (format !== 'csv' && !rows.length) notify('Nothing to export — no requests match the current view.', 'info');
    else if (format === 'csv') setModal({ type: 'export-csv' });
    else if (format === 'html') notify(`Downloaded ${exportHtml(rows)} — ${rows.length} rows from the current view.`);
    else exportPdf();
  };

  const filtered = Boolean(query.trim()) || status !== 'all' || mineOnly || overdueOnly;
  const activeFilters = [
    query.trim() && !queryError && { key: 'q', label: 'Search', onRemove: () => setQuery('') },
    status !== 'all' && { key: 'status', label: statusLabel(status), onRemove: () => setParam('status', '') },
    mineOnly && { key: 'mine', label: 'Needs my action', onRemove: () => toggleFlag('mine', false) },
    overdueOnly && { key: 'overdue', label: 'Overdue', onRemove: () => toggleFlag('overdue', false) },
  ].filter(Boolean);

  return (
    <div className="approvals-page">
      <header className="apr-intro">
        <div className="apr-intro-text">
          <span className="apr-eyebrow">Governance · Sign-offs</span>
          <h2 className="apr-page-title">Approvals</h2>
          <p className="apr-intro-description">Route policies, risks and other records to approvers and collect typed-name e-signatures.</p>
        </div>
        <div className="apr-page-actions">
          <ExportMenu disabled={loading} onSelect={runExport} />
          <button className="apr-button apr-button--primary" type="button" onClick={() => setModal({ type: 'new' })}>
            <Plus size={16} aria-hidden="true" /> New Approval
          </button>
        </div>
      </header>

      <Summary requests={requests} />

      <section className="apr-workspace" aria-label="Approval requests">
        <div className="apr-toolbar">
          <ApprovalSearchBar
            value={query}
            onChange={setQuery}
            matchCount={rows.length}
            error={queryError}
            onOpenHelp={() => setModal({ type: 'help' })}
          />
          <div className="apr-toolbar-row">
            <div className="apr-filter-block">
              <span className="apr-filter-label" id="apr-status-filter-label">Status</span>
              <div className="apr-tabs" role="group" aria-labelledby="apr-status-filter-label" ref={tabsRef}>
                {STATUS_FILTERS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={status === item.value}
                    className={cx('apr-tab', `apr-tab--${item.value}`, status === item.value && 'is-active', !counts[item.value] && item.value !== 'all' && 'is-empty')}
                    onClick={() => setParam('status', item.value)}
                  >
                    {item.value !== 'all' && <span className="apr-tab-dot" aria-hidden="true" />}
                    {item.label}
                    <span className="apr-tab-count" aria-label={`${counts[item.value]} requests`}>{counts[item.value]}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="apr-filter-block apr-filter-block--quick">
              <span className="apr-filter-label" id="apr-quick-filter-label">Quick filters</span>
              <div className="apr-quick" role="group" aria-labelledby="apr-quick-filter-label">
                <button
                  type="button"
                  aria-pressed={mineOnly}
                  className={cx('apr-quick-chip apr-quick-chip--mine', mineOnly && 'is-on')}
                  onClick={() => toggleFlag('mine', !mineOnly)}
                >
                  <PenLine size={14} aria-hidden="true" />
                  Needs my action
                  <span className="apr-quick-count">{counts.mine}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={overdueOnly}
                  className={cx('apr-quick-chip apr-quick-chip--overdue', overdueOnly && 'is-on')}
                  onClick={() => toggleFlag('overdue', !overdueOnly)}
                >
                  <TriangleAlert size={14} aria-hidden="true" />
                  Overdue
                  <span className="apr-quick-count">{overdueCount}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="apr-results-bar">
          <p aria-live="polite">
            <strong>{rows.length}</strong> {rows.length === 1 ? 'request' : 'requests'}
            {visiblePending ? <> · <span className="apr-results-pending">{visiblePending} pending</span></> : null}
            {filtered && <span className="apr-results-scope"> of {requests.length}</span>}
          </p>
          {activeFilters.length > 0 && (
            <div className="apr-active-chips" aria-label="Active filters">
              {activeFilters.map((item) => (
                <button key={item.key} type="button" className="apr-active-chip" aria-label={`Remove ${item.label} filter`} onClick={item.onRemove}>
                  {item.label}<X size={12} aria-hidden="true" />
                </button>
              ))}
              <button type="button" className="apr-link-button" onClick={clearFilters}><FilterX size={13} aria-hidden="true" /> Clear all</button>
            </div>
          )}
        </div>

        <ApprovalList
          rows={rows}
          loading={loading}
          emptyKind={emptyKind}
          activeRef={openRef}
          onOpen={openDetail}
          onDelete={(request) => setConfirm({ type: 'delete', request })}
          onClearFilters={clearFilters}
          onNew={() => setModal({ type: 'new' })}
        />
      </section>

      <p className="apr-local-note">
        <Info size={13} aria-hidden="true" />
        Sample approval data is local to this prototype and is calculated as of 24 Nov 2026. Nothing is sent to the production application.
      </p>

      {detail && !loading && (
        <ApprovalDetail
          key={detail.id}
          request={detail}
          onClose={closeDetail}
          onDecide={decideStep}
          onRequestCancel={(request) => setConfirm({ type: 'cancel', request })}
          onCopyLink={copyLink}
        />
      )}
      {modal?.type === 'new' && <NewApprovalForm onClose={() => setModal(null)} onCreate={createRequest} />}
      {modal?.type === 'help' && (
        <ApprovalSearchHelp
          onClose={() => setModal(null)}
          onUseExample={(example) => { clearFilters(); setQuery(example); setModal(null); }}
        />
      )}
      {modal?.type === 'export-csv' && (
        <ExportColumnsDialog
          rowCount={rows.length}
          onClose={() => setModal(null)}
          onExport={(columns) => { const name = exportCsv(rows, columns); setModal(null); notify(`Downloaded ${name} — ${rows.length} rows, ${columns.length} columns.`); }}
        />
      )}
      {confirm?.type === 'delete' && (
        <ConfirmDialog
          title="Delete approval request?"
          message={`Delete "${confirm.request.title}" (${confirm.request.ref})? This cannot be undone.`}
          detail="Its approval chain and any signatures are removed. In this prototype only the local sample record is affected."
          confirmLabel="Delete request"
          onCancel={() => setConfirm(null)}
          onConfirm={() => deleteRequest(confirm.request)}
        />
      )}
      {confirm?.type === 'cancel' && (
        <ConfirmDialog
          title="Cancel this request?"
          message={`${confirm.request.ref} will stop collecting signatures and move to Cancelled.`}
          detail="Approvers who haven't signed yet will no longer be able to. Existing signatures stay in the approval chain."
          confirmLabel="Cancel request"
          onCancel={() => setConfirm(null)}
          onConfirm={() => cancelRequest(confirm.request)}
        />
      )}

      {toast && createPortal(
        <div className={cx('apr-toast', `apr-toast--${toast.tone}`)} role="status" aria-live="polite">
          {toast.tone === 'success' ? <CircleCheck size={17} aria-hidden="true" /> : <Info size={17} aria-hidden="true" />}
          <span>{toast.message}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setToast(null)}><X size={14} aria-hidden="true" /></button>
        </div>,
        document.body,
      )}
    </div>
  );
}
