import { CalendarClock, Check, ChevronRight, FilterX, Inbox, Plus, SearchX, ShieldCheck, Trash2, TriangleAlert, X } from 'lucide-react';
import {
  approverProgress, cx, formatDate, isOverdue, needsMyAction, outstandingReviewers, stepDisplayName,
  stepState, stepStateLabel, subjectTypeLabel, validityInfo, waitingOn,
} from './approvalModel.js';
import { Avatar, StatusBadge, SubjectIcon } from './ApprovalUi.jsx';

/** Compact approval chain: one avatar per step, joined in routing order. */
export function ChainAvatars({ request }) {
  const parallel = request.routingOrder === 'parallel';
  return (
    <ol className={cx('apr-chain-mini', parallel && 'is-parallel')} aria-label="Approval chain">
      {request.steps.map((step, index) => {
        const state = stepState(request, step);
        const tip = `${stepDisplayName(step)} · ${step.role === 'approver' ? 'Approver' : 'Reviewer'} — ${stepStateLabel(state)}`;
        return (
          <li key={step.id} className={cx('apr-chain-mini-step', `is-${state}`)} data-tip={tip}>
            <Avatar assignee={step.assignee} state={state} size="sm" />
            {state === 'approved' && <span className="apr-chain-mini-mark is-approved"><Check size={8} strokeWidth={4} aria-hidden="true" /></span>}
            {state === 'rejected' && <span className="apr-chain-mini-mark is-rejected"><X size={8} strokeWidth={4} aria-hidden="true" /></span>}
            <span className="apr-sr-only">Step {index + 1}: {tip}</span>
          </li>
        );
      })}
    </ol>
  );
}

function ProgressSummary({ request }) {
  const progress = approverProgress(request);
  const waiting = waitingOn(request);
  const reviewers = outstandingReviewers(request);
  const done = progress.total > 0 && progress.approved >= progress.total;
  return (
    <div className="apr-row-progress">
      <ChainAvatars request={request} />
      <span className="apr-row-progress-text">
        <strong className={cx(done && 'is-done')}>{progress.approved}/{progress.total}</strong> approver{progress.total === 1 ? '' : 's'}
      </span>
      {waiting && <span className="apr-row-progress-sub is-waiting">Waiting on {waiting}</span>}
      {reviewers.length > 0 && <span className="apr-row-progress-sub is-info">Reviewer sign-off open</span>}
    </div>
  );
}

export function TimelineFacts({ request, compact = false }) {
  const overdue = isOverdue(request);
  const validity = validityInfo(request);
  const validityText = {
    valid: `Valid until ${formatDate(request.validUntil)}`,
    expiring: `Valid until ${formatDate(request.validUntil)}`,
    expired: `Expired ${formatDate(request.validUntil)}`,
  }[validity.tone] ?? (request.validityDays ? `${request.validityDays} days once approved` : 'No expiry');
  return (
    <div className={cx('apr-timeline-facts', compact && 'is-compact')}>
      <span className={cx('apr-fact-line', overdue && 'is-danger', !request.dueDate && 'is-muted')}>
        {overdue ? <TriangleAlert size={13} aria-hidden="true" /> : <CalendarClock size={13} aria-hidden="true" />}
        <span>
          {request.dueDate ? <>Due {formatDate(request.dueDate)}</> : 'No due date'}
          {overdue && <strong className="apr-overdue-tag">Overdue</strong>}
        </span>
      </span>
      <span className={cx('apr-fact-line', validity.tone === 'expired' && 'is-danger', validity.tone === 'expiring' && 'is-warning', validity.tone === 'muted' && 'is-muted')}>
        <ShieldCheck size={13} aria-hidden="true" />
        <span>
          {validityText}
          {validity.days !== null && validity.days >= 0 && <span className="apr-fact-aside"> · {validity.days}d left</span>}
        </span>
      </span>
    </div>
  );
}

const fromInteractive = (event) => event.target.closest('button, a, summary, input, label');

function SkeletonRows() {
  return (
    <div className="apr-skeleton" role="status" aria-label="Loading approval requests">
      {Array.from({ length: 4 }, (_, index) => (
        <div className="apr-skeleton-row" key={index}>
          <i className="is-tile" />
          <span><i style={{ width: '62%' }} /><i style={{ width: '38%' }} /></span>
          <i style={{ width: '12%' }} /><i style={{ width: '14%' }} /><i style={{ width: '8%' }} />
        </div>
      ))}
    </div>
  );
}

function EmptyState({ kind, onClearFilters, onNew }) {
  const register = kind === 'register';
  return (
    <div className="apr-empty">
      <span className="apr-empty-icon">{register ? <Inbox size={20} aria-hidden="true" /> : <SearchX size={20} aria-hidden="true" />}</span>
      <strong>{register ? 'No approval requests' : 'No requests match your search or filters.'}</strong>
      <span>
        {register
          ? 'Route a request to approvers and collect e-signatures.'
          : kind === 'status' ? 'Nothing has this status yet. Try another status, or show all requests.' : 'Try a different search, or clear it to see every request.'}
      </span>
      {register
        ? <button className="apr-button apr-button--primary" type="button" onClick={onNew}><Plus size={15} aria-hidden="true" /> New Approval</button>
        : <button className="apr-button" type="button" onClick={onClearFilters}><FilterX size={15} aria-hidden="true" /> Clear filters</button>}
    </div>
  );
}

export function ApprovalList({ rows, loading, emptyKind, activeRef, onOpen, onDelete, onClearFilters, onNew }) {
  if (loading) return <SkeletonRows />;
  if (!rows.length) return <EmptyState kind={emptyKind} onClearFilters={onClearFilters} onNew={onNew} />;

  return (
    <div className="apr-list">
      <div className="apr-list-head" aria-hidden="true">
        <span>Request</span>
        <span>Approval chain</span>
        <span>Deadline &amp; validity</span>
        <span>Status</span>
        <span />
      </div>
      <ul className="apr-list-rows" aria-label="Approval requests">
        {rows.map((request) => (
          <li
            key={request.id}
            className={cx('apr-row', activeRef === request.ref && 'is-active', isOverdue(request) && 'is-overdue')}
            onClick={(event) => !fromInteractive(event) && onOpen(request)}
          >
            <span className={cx('apr-subject-tile', `apr-subject-tile--${request.subject.type}`)}>
              <SubjectIcon type={request.subject.type} />
            </span>

            <div className="apr-row-main">
              <div className="apr-row-titleline">
                <button className="apr-row-title" type="button" onClick={() => onOpen(request)}>{request.title}</button>
                {needsMyAction(request) && <span className="apr-my-turn">Your sign-off</span>}
              </div>
              <p className="apr-row-subject">
                <span className="apr-ref">{request.ref}</span>
                <span className="apr-dot" aria-hidden="true" />
                <span>{subjectTypeLabel(request.subject.type)} <span className="apr-mono">{request.subject.ref}</span> · {request.subject.label}</span>
              </p>
              {request.description && <p className="apr-row-description">{request.description}</p>}
              <p className="apr-row-meta">Raised by {request.createdBy} · {formatDate(request.createdAt)}</p>
            </div>

            <ProgressSummary request={request} />
            <TimelineFacts request={request} />

            <div className="apr-row-status"><StatusBadge status={request.status} /></div>

            <div className="apr-row-actions">
              <button className="apr-row-icon-button apr-row-delete" type="button" aria-label={`Delete ${request.ref}`} data-tip="Delete" onClick={() => onDelete(request)}>
                <Trash2 size={15} aria-hidden="true" />
              </button>
              <button className="apr-row-icon-button apr-row-open" type="button" aria-label={`Open ${request.ref}`} data-tip="Open details" onClick={() => onOpen(request)}>
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
