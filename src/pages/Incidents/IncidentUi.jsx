import { AlarmClock, CircleCheck, CircleDot, Clock3, FileCheck2, FlaskConical, ScanEye, TimerOff } from 'lucide-react';
import { clockOf, cx, statusLabel } from './incidentModel.js';

/** Severity always carries its word. Production values are upper-case; shown as written. */
export function SeverityTag({ severity }) {
  return <span className={cx('vn-sev', `vn-sev--${severity.toLowerCase()}`)}><i aria-hidden="true" />{severity}</span>;
}

const statusIcon = { OPEN: CircleDot, IN_PROGRESS: Clock3, RESOLVED: CircleCheck, CLOSED: CircleCheck };
export function StatusTag({ status }) {
  const Icon = statusIcon[status] ?? CircleDot;
  return <span className={cx('in-status', `in-status--${status.toLowerCase()}`)}><Icon size={12} aria-hidden="true" />{statusLabel(status)}</span>;
}

export function ClockTag({ incident }) {
  const c = clockOf(incident);
  const Icon = c.state === 'none' ? TimerOff : c.state === 'reported' ? FileCheck2 : AlarmClock;
  return <span className={cx('in-clock', `in-clock--${c.state}`)}><Icon size={12} aria-hidden="true" />{c.text}</span>;
}

/**
 * Where a piece of UI comes from, so reviewers never mistake a proposal for audited behaviour.
 * form = field on production's New Incident form; stored = column in production's export (entry UI not
 * observed); proposal = design assumption.
 */
const provenance = {
  form: { icon: ScanEye, label: 'Production form field' },
  stored: { icon: FileCheck2, label: 'Stored in production · UI not observed' },
  proposal: { icon: FlaskConical, label: 'Design proposal' },
};
export function Provenance({ kind }) {
  const p = provenance[kind];
  return <span className={cx('in-prov', `in-prov--${kind}`)}><p.icon size={12} aria-hidden="true" />{p.label}</span>;
}
