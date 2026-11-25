import { APPROVALS_TODAY, approvalStatuses, currentApprovalUser, subjectTypes } from '../../data/approvalsData.js';

const DAY = 86400000;

export function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

function dayStart(value) {
  const text = String(value ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const [year, month, day] = text.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

export const todayValue = () => dayStart(APPROVALS_TODAY);

/** Whole days from the prototype's "today" to the given date (negative = past). */
export function daysFromToday(value) {
  const target = dayStart(value);
  return target === null ? null : Math.round((target - todayValue()) / DAY);
}

export function addDays(dateText, days) {
  const start = dayStart(dateText);
  return new Date(start + days * DAY).toISOString().slice(0, 10);
}

/** Current time on the prototype's fixed calendar day. */
export function prototypeNow() {
  return `${APPROVALS_TODAY}T${new Date().toTimeString().slice(0, 8)}`;
}

export function statusLabel(status) {
  return approvalStatuses.find((item) => item.value === status)?.label ?? status;
}

export function subjectTypeLabel(type) {
  return subjectTypes.find((item) => item.value === type)?.label ?? type;
}

export function subjectModule(type) {
  return subjectTypes.find((item) => item.value === type)?.module ?? null;
}

export function formatShortDate(value) {
  if (!value) return '';
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  return `${month}/${day}/${year}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-23" → "23 Nov 2026" */
export function formatDate(value) {
  if (!value) return '';
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-US', {
    month: 'numeric', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit',
  });
}

export function routingLabel(request) {
  const order = request.routingOrder === 'parallel' ? 'Parallel' : 'Sequential';
  const quorum = request.quorum === 'any' ? 'Any one approves' : 'All must approve';
  return `${order} · ${quorum}`;
}

export function approverSteps(request) {
  return request.steps.filter((step) => step.role === 'approver');
}

export function approverProgress(request) {
  const approvers = approverSteps(request);
  const approved = approvers.filter((step) => step.decision === 'approved').length;
  const total = request.quorum === 'any' ? Math.min(1, approvers.length) : approvers.length;
  return { approved: Math.min(approved, total), total };
}

const isOpenRequest = (request) => request.status === 'pending' || request.status === 'approved';

/**
 * Steps whose turn it is. Sequential routing: the first undecided step only.
 * Parallel routing: every undecided step. Approved requests keep any
 * outstanding reviewer sign-off open, as production does for APR-001.
 */
export function activeSteps(request) {
  if (!isOpenRequest(request)) return [];
  const undecided = request.steps.filter((step) => step.decision === 'pending');
  if (request.status === 'approved') return undecided.filter((step) => step.role === 'reviewer').slice(0, request.routingOrder === 'parallel' ? undefined : 1);
  if (request.routingOrder === 'parallel') return undecided;
  return undecided.slice(0, 1);
}

export function isStepActive(request, step) {
  return activeSteps(request).some((item) => item.id === step.id);
}

export function stepState(request, step) {
  if (step.decision === 'approved') return 'approved';
  if (step.decision === 'rejected') return 'rejected';
  if (isStepActive(request, step)) return 'current';
  return 'waiting';
}

export function stepDisplayName(step) {
  return step.assignee.kind === 'role' ? `${step.assignee.name} (role)` : step.assignee.name;
}

export function waitingOn(request) {
  if (request.status !== 'pending') return '';
  return activeSteps(request).map((step) => step.assignee.name).join(', ');
}

export function canCurrentUserSign(request, step) {
  return step.assignee.kind === 'person' && step.assignee.id === currentApprovalUser.id && isStepActive(request, step);
}

export function needsMyAction(request) {
  return request.steps.some((step) => canCurrentUserSign(request, step));
}

export function outstandingReviewers(request) {
  return request.status === 'approved' ? request.steps.filter((step) => step.role === 'reviewer' && step.decision === 'pending') : [];
}

export function isOverdue(request) {
  return request.status === 'pending' && Boolean(request.dueDate) && daysFromToday(request.dueDate) < 0;
}

export function daysUntilExpiry(request) {
  return request.status === 'approved' || request.status === 'expired' ? daysFromToday(request.validUntil) : null;
}

/** Validity cell/detail presentation. */
export function validityInfo(request) {
  if ((request.status === 'approved' || request.status === 'expired') && request.validUntil) {
    const days = daysFromToday(request.validUntil);
    if (days < 0 || request.status === 'expired') {
      return { tone: 'expired', short: `expired ${request.validUntil}`, long: `Expired ${request.validUntil} (${Math.abs(days)}d ago)`, days };
    }
    return { tone: days <= 30 ? 'expiring' : 'valid', short: `until ${request.validUntil} (${days}d)`, long: `until ${request.validUntil} (${days}d left)`, days };
  }
  if (request.validityDays) {
    return { tone: 'muted', short: `${request.validityDays}d once approved`, long: `${request.validityDays} days once approved`, days: null };
  }
  if (request.validityDays === 0) return { tone: 'muted', short: 'No expiry', long: 'No expiry', days: null };
  return { tone: 'muted', short: '—', long: '—', days: null };
}

/**
 * Recalculate the overall status after a step decision.
 * "All": every approver must approve; one rejection stops the request.
 * "Any one": the first approval completes it; it is rejected only when
 * every approver has rejected. Reviewer steps never change the status.
 */
export function recalculateStatus(request) {
  if (request.status !== 'pending') return request;
  const approvers = approverSteps(request);
  const approved = approvers.filter((step) => step.decision === 'approved').length;
  const rejected = approvers.filter((step) => step.decision === 'rejected').length;
  let status = 'pending';
  if (request.quorum === 'any') {
    if (approved > 0) status = 'approved';
    else if (approvers.length && rejected === approvers.length) status = 'rejected';
  } else if (rejected > 0) status = 'rejected';
  else if (approvers.length && approved === approvers.length) status = 'approved';
  if (status === 'approved') {
    const validFrom = APPROVALS_TODAY;
    return { ...request, status, validFrom, validUntil: request.validityDays ? addDays(validFrom, request.validityDays) : '' };
  }
  return { ...request, status };
}

export function chainSummary(request) {
  return request.steps.map((step) => {
    const decision = step.decision === 'pending' && isStepActive(request, step) ? 'Pending (their turn)' : statusLabel(step.decision);
    return `${stepDisplayName(step)}: ${decision}`;
  }).join('; ');
}

export function stepStateLabel(state) {
  return { approved: 'Approved', rejected: 'Rejected', current: 'Pending — their turn', waiting: 'Waiting for earlier steps' }[state];
}

export function countBy(requests) {
  const counts = { all: requests.length, mine: 0 };
  approvalStatuses.forEach(({ value }) => { counts[value] = 0; });
  requests.forEach((request) => {
    counts[request.status] = (counts[request.status] ?? 0) + 1;
    if (needsMyAction(request)) counts.mine += 1;
  });
  return counts;
}
