import { useState } from 'react';
import { ArrowUpRight, Ban, Check, Copy, Info, ListOrdered, PenLine, Split, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { currentApprovalUser } from '../../data/approvalsData.js';
import {
  approverProgress, canCurrentUserSign, cx, formatDate, formatDateTime, isOverdue, outstandingReviewers,
  routingLabel, stepState, subjectModule, subjectTypeLabel, validityInfo, waitingOn,
} from './approvalModel.js';
import { Avatar, ApprovalModal, StatusBadge, SubjectIcon } from './ApprovalUi.jsx';

const REJECT_COMMENT_ERROR = 'A comment is required when rejecting: say why.';

function SignForm({ onCancel, onDecide }) {
  const [name, setName] = useState('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const ready = name.trim().length > 0;
  const decide = (decision) => {
    if (decision === 'rejected' && !comment.trim()) {
      setError(REJECT_COMMENT_ERROR);
      return;
    }
    onDecide(decision, name.trim(), comment.trim());
  };
  return (
    <div className="apr-sign-form" role="group" aria-label="Sign this step">
      <div className="apr-sign-form-head">
        <PenLine size={15} aria-hidden="true" />
        <div>
          <strong>Sign this step</strong>
          <span>Typing your full name is your e-signature for this decision.</span>
        </div>
      </div>
      <label className="apr-field">
        <span className="apr-field-label">Your full name <span className="apr-required" aria-hidden="true">*</span></span>
        <input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Type your full name to sign" autoComplete="name" />
      </label>
      {ready && <div className="apr-signature-preview" aria-hidden="true">{name}</div>}
      <label className="apr-field">
        <span className="apr-field-label">Comment <span className="apr-optional">· required to reject</span></span>
        <textarea
          rows={2}
          value={comment}
          onChange={(event) => { setComment(event.target.value); if (event.target.value.trim()) setError(''); }}
          placeholder="Comment (required to reject)"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'apr-sign-error' : undefined}
        />
        {error && <span className="apr-field-error" id="apr-sign-error" role="alert">{error}</span>}
      </label>
      <div className="apr-sign-actions">
        <button className="apr-button apr-button--ghost" type="button" onClick={onCancel}>Cancel</button>
        <span className="apr-sign-actions-spacer" />
        <button className="apr-button apr-button--danger-outline" type="button" disabled={!ready} onClick={() => decide('rejected')}><X size={14} aria-hidden="true" /> Reject</button>
        <button className="apr-button apr-button--success" type="button" disabled={!ready} onClick={() => decide('approved')}><Check size={14} aria-hidden="true" /> Approve &amp; sign</button>
      </div>
      {!ready && <span className="apr-field-hint">Enter your full name to enable Reject and Approve &amp; sign.</span>}
    </div>
  );
}

function ChainStep({ request, step, index, signing, onStartSign, onCancelSign, onDecide, onCopyLink }) {
  const state = stepState(request, step);
  const mine = canCurrentUserSign(request, step);
  const linkable = state === 'current' && !mine && step.assignee.kind === 'person';
  const parallel = request.routingOrder === 'parallel';
  const closed = !['pending', 'approved'].includes(request.status);
  return (
    <li className={cx('apr-step', `apr-step--${state}`)}>
      <div className="apr-step-rail">
        <Avatar assignee={step.assignee} state={state} />
        <span className="apr-step-index" aria-hidden="true">{parallel ? '∥' : index + 1}</span>
      </div>
      <div className="apr-step-card">
        <div className="apr-step-head">
          <div className="apr-step-who">
            <span className="apr-sr-only">{parallel ? 'Parallel step' : `Step ${index + 1}`}: </span>
            <strong>{step.assignee.name}</strong>
            {step.assignee.kind === 'role' && <span className="apr-step-kind">Role</span>}
            <span className={cx('apr-role-pill', `apr-role-pill--${step.role}`)}>{step.role === 'approver' ? 'Approver' : 'Reviewer'}</span>
          </div>
          {closed && step.decision === 'pending'
            ? <StatusBadge status="cancelled" size="sm" label="Not signed" />
            : <StatusBadge status={step.decision} size="sm" />}
        </div>

        {state === 'current' && <p className="apr-step-turn">{mine ? 'Your turn — your sign-off is needed' : `Their turn — waiting on ${step.assignee.name}`}</p>}
        {state === 'waiting' && !parallel && !closed && <p className="apr-step-muted">Waits for the earlier steps.</p>}
        {closed && step.decision === 'pending' && <p className="apr-step-muted">The request was {request.status} before this step was signed.</p>}

        {step.decidedAt && (
          <div className="apr-signoff">
            {step.signature && (
              <div className="apr-signoff-signature">
                <span className="apr-signoff-label">Signed</span>
                <span className="apr-signoff-name">{step.signature}</span>
              </div>
            )}
            <p className="apr-signoff-meta">
              {step.decision === 'approved' ? 'Approved' : 'Rejected'} by {step.decidedBy}{step.decidedAs ? ` as ${step.decidedAs}` : ''} · {formatDateTime(step.decidedAt)}
            </p>
            {step.comment && <blockquote className="apr-signoff-comment">{step.comment}</blockquote>}
          </div>
        )}

        {(mine || linkable) && !signing && (
          <div className="apr-step-actions">
            {mine && <button className="apr-button apr-button--primary apr-button--sm" type="button" onClick={onStartSign}><PenLine size={14} aria-hidden="true" /> Sign in-app</button>}
            {linkable && <button className="apr-button apr-button--sm" type="button" onClick={() => onCopyLink(request, step)}><Copy size={14} aria-hidden="true" /> Copy e-sign link</button>}
          </div>
        )}
        {signing && <SignForm onCancel={onCancelSign} onDecide={onDecide} />}
      </div>
    </li>
  );
}

function OverviewTile({ label, children, tone }) {
  return (
    <div className={cx('apr-overview-tile', tone && `is-${tone}`)}>
      <span className="apr-overview-label">{label}</span>
      <div className="apr-overview-value">{children}</div>
    </div>
  );
}

export function ApprovalDetail({ request, onClose, onDecide, onRequestCancel, onCopyLink }) {
  const [signingStepId, setSigningStepId] = useState(null);
  const progress = approverProgress(request);
  const validity = validityInfo(request);
  const overdue = isOverdue(request);
  const waiting = waitingOn(request);
  const reviewers = outstandingReviewers(request);
  const subjectLink = subjectModule(request.subject.type);
  const parallel = request.routingOrder === 'parallel';
  const myStep = request.steps.find((step) => canCurrentUserSign(request, step));
  const percent = progress.total ? Math.round((progress.approved / progress.total) * 100) : 0;

  return (
    <ApprovalModal
      variant="drawer"
      eyebrow={(
        <>
          <span className="apr-ref-chip">{request.ref}</span>
          <span>{subjectTypeLabel(request.subject.type)} approval</span>
        </>
      )}
      title={request.title}
      headerAside={<StatusBadge status={request.status} />}
      headerExtra={(
        <div className="apr-overview">
          <OverviewTile label="Approvers" tone={percent === 100 ? 'success' : undefined}>
            <strong>{progress.approved}<span>/{progress.total}</span></strong>
            <span className="apr-meter" aria-hidden="true"><i style={{ width: `${percent}%` }} /></span>
          </OverviewTile>
          <OverviewTile label="Due" tone={overdue ? 'danger' : undefined}>
            <strong>{request.dueDate ? formatDate(request.dueDate) : '—'}</strong>
            <small>{overdue ? 'Overdue' : request.dueDate ? (request.status === 'pending' ? 'Approvers due by' : 'Approvers were due by') : 'No due date'}</small>
          </OverviewTile>
          <OverviewTile label="Validity" tone={validity.tone === 'expired' ? 'danger' : undefined}>
            <strong>{request.validUntil && request.status !== 'pending' ? formatDate(request.validUntil) : request.validityDays ? `${request.validityDays} days` : 'No expiry'}</strong>
            <small>{validity.days !== null ? (validity.days >= 0 ? `${validity.days} days left` : `Expired ${Math.abs(validity.days)}d ago`) : request.validityDays ? 'Starts once approved' : 'Does not expire'}</small>
          </OverviewTile>
        </div>
      )}
      onClose={onClose}
      footer={(
        <>
          {request.status === 'pending' && (
            <button className="apr-button apr-button--danger-text" type="button" onClick={() => onRequestCancel(request)}>
              <Ban size={14} aria-hidden="true" /> Cancel request
            </button>
          )}
          <span className="apr-footer-spacer" />
          <button className="apr-button" type="button" onClick={onClose}>Close</button>
        </>
      )}
    >
      <div className="apr-detail">
        {myStep && !signingStepId && (
          <div className="apr-action-banner">
            <PenLine size={16} aria-hidden="true" />
            <div><strong>Your sign-off is needed</strong><span>You are a {myStep.role} on this request.</span></div>
            <button className="apr-button apr-button--primary apr-button--sm" type="button" onClick={() => setSigningStepId(myStep.id)}>Sign now</button>
          </div>
        )}

        {reviewers.length > 0 && (
          <div className="apr-callout" role="note">
            <Info size={16} aria-hidden="true" />
            <div>
              <strong>Approved — reviewer sign-off still open</strong>
              <p>
                The approval decision is complete ({progress.approved}/{progress.total} approvers). {reviewers.map((step) => step.assignee.name).join(', ')}
                {reviewers.length === 1 ? ' has' : ' have'} not signed off as reviewer yet. Reviewer steps don&apos;t change the overall status.
              </p>
            </div>
          </div>
        )}

        <section className="apr-detail-section" aria-labelledby="apr-detail-about">
          <h3 id="apr-detail-about">About this request</h3>
          {request.description
            ? <p className="apr-detail-description">{request.description}</p>
            : <p className="apr-detail-description is-empty">No description was given when this request was raised.</p>}
          <div className="apr-subject-card">
            <span className={cx('apr-subject-tile', `apr-subject-tile--${request.subject.type}`)}><SubjectIcon type={request.subject.type} /></span>
            <div className="apr-subject-card-text">
              <span className="apr-subject-card-type">{subjectTypeLabel(request.subject.type)} · <span className="apr-mono">{request.subject.ref}</span></span>
              <strong>{request.subject.label}</strong>
            </div>
            {subjectLink && (
              <Link className="apr-subject-link" to={subjectLink.path} onClick={onClose}>
                Open {subjectLink.label} <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            )}
          </div>
        </section>

        <section className="apr-detail-section" aria-labelledby="apr-detail-chain">
          <div className="apr-section-heading">
            <h3 id="apr-detail-chain">Approval chain</h3>
            <span className="apr-routing-chip">
              {parallel ? <Split size={13} aria-hidden="true" /> : <ListOrdered size={13} aria-hidden="true" />}
              {routingLabel(request)}
            </span>
          </div>
          {waiting && <p className="apr-chain-waiting">Waiting on <strong>{waiting}</strong></p>}
          <ol className={cx('apr-steps', parallel ? 'apr-steps--parallel' : 'apr-steps--sequential')}>
            {request.steps.map((step, index) => (
              <ChainStep
                key={step.id}
                request={request}
                step={step}
                index={index}
                signing={signingStepId === step.id}
                onStartSign={() => setSigningStepId(step.id)}
                onCancelSign={() => setSigningStepId(null)}
                onCopyLink={onCopyLink}
                onDecide={(decision, signature, comment) => {
                  onDecide(request, step, decision, signature, comment);
                  setSigningStepId(null);
                }}
              />
            ))}
          </ol>
          <p className="apr-chain-note">
            Signed in as {currentApprovalUser.name}. You can sign only steps assigned to you; segregation of duties stops you approving your own requests.
          </p>
        </section>

        <section className="apr-detail-section" aria-labelledby="apr-detail-record">
          <h3 id="apr-detail-record">Record</h3>
          <dl className="apr-record">
            <div><dt>Raised by</dt><dd>{request.createdBy}</dd></div>
            <div><dt>Created</dt><dd>{formatDateTime(request.createdAt)}</dd></div>
            <div><dt>Last updated</dt><dd>{formatDateTime(request.updatedAt)}</dd></div>
            <div><dt>Routing</dt><dd>{parallel ? 'Parallel — all at once' : 'Sequential — one after another'}</dd></div>
            <div><dt>Who must approve</dt><dd>{request.quorum === 'any' ? 'Any one approver' : 'All approvers'}</dd></div>
            <div><dt>Validity period</dt><dd>{request.validityDays ? `${request.validityDays} days` : 'No expiry'}</dd></div>
            <div><dt>Valid from</dt><dd>{request.validFrom ? formatDate(request.validFrom) : <span className="apr-muted">Once approved</span>}</dd></div>
            <div><dt>Valid until</dt><dd className={cx(validity.tone === 'expired' && 'apr-text-danger')}>{request.validUntil ? validity.long : <span className="apr-muted">—</span>}</dd></div>
          </dl>
        </section>
      </div>
    </ApprovalModal>
  );
}
