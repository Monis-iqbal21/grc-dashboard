import { useState } from 'react';
import { ArrowRight, Power, PowerOff } from 'lucide-react';
import { permissionLabels, sodCatalogue } from '../../data/accessGovernanceData.js';
import { ErrorSummary, Field, GovModal, SeverityBadge } from './GovUi.jsx';
import { ConflictPair } from './SodPanel.jsx';
import { cx, describedBy } from './govModel.js';

const MIN_REASON = 15;

function consequence(rule, turningOn) {
  const [a, b] = rule.permissions.map((p) => `“${permissionLabels[p] ?? p}”`);
  if (turningOn) {
    return rule.severity === 'block'
      ? `New assignments that would give one person both ${a} and ${b} will be blocked. People who already hold both are not changed by this prototype.`
      : `New assignments that give one person both ${a} and ${b} will go through, but each one is flagged with a warning.`;
  }
  return rule.severity === 'block'
    ? `One person will be able to hold both ${a} and ${b} with no block and no warning. This removes a preventive control.`
    : `Assignments that give one person both ${a} and ${b} will no longer be flagged. Conflicts will only be visible by reviewing roles by hand.`;
}

export function RuleChangeDialog({ ruleId, enabled, onClose, onConfirm }) {
  const rule = sodCatalogue.find((r) => r.id === ruleId);
  const turningOn = !enabled;
  const [reason, setReason] = useState('');
  const [ack, setAck] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const trimmed = reason.trim();
  const errors = {
    reason: !trimmed ? 'Give a reason for this change.' : trimmed.length < MIN_REASON ? `Add a little more detail (at least ${MIN_REASON} characters) so reviewers understand the change.` : '',
    ack: ack ? '' : 'Confirm that you understand the effect of this change.',
  };
  const showReason = submitted && errors.reason;
  const showAck = submitted && errors.ack;

  const submit = (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (errors.reason) { document.getElementById('rule-reason')?.focus(); return; }
    if (errors.ack) { document.getElementById('rule-ack')?.focus(); return; }
    onConfirm(trimmed);
  };

  const stateLabel = (on) => (on ? 'Enforced' : 'Off');
  return (
    <GovModal
      title={turningOn ? `Turn on ${rule.id}?` : `Turn off ${rule.id}?`}
      eyebrow={<><SeverityBadge severity={rule.severity} /><span className="gov-shipped">Shipped</span></>}
      description={rule.name}
      onClose={onClose}
      footer={<>
        <button type="button" className="gov-button" onClick={onClose}>Cancel</button>
        <button type="submit" form="rule-form" className={cx('gov-button', turningOn ? 'gov-button--primary' : 'gov-button--danger')}>
          {turningOn ? <Power size={15} aria-hidden="true" /> : <PowerOff size={15} aria-hidden="true" />}{turningOn ? 'Turn on rule' : 'Turn off rule'}
        </button>
      </>}
    >
      <form id="rule-form" className="gov-form" noValidate onSubmit={submit}>
        {submitted && <ErrorSummary errors={errors} fields={{ reason: 'rule-reason', ack: 'rule-ack' }} />}
        <ConflictPair permissions={rule.permissions} severity={rule.severity} />
        <div className="gov-state-change" aria-label={`Changes from ${stateLabel(enabled)} to ${stateLabel(!enabled)}`}>
          <div><span>Now</span><strong className={cx('gov-rule-state', enabled ? 'is-on' : 'is-off')}>{stateLabel(enabled)}</strong></div>
          <ArrowRight size={16} aria-hidden="true" />
          <div><span>After</span><strong className={cx('gov-rule-state', !enabled ? 'is-on' : 'is-off')}>{stateLabel(!enabled)}</strong></div>
        </div>
        <div className={cx('gov-callout', !turningOn && rule.severity === 'block' ? 'gov-callout--danger' : 'gov-callout--info')}>
          <strong>What changes</strong>
          <p>{consequence(rule, turningOn)}</p>
        </div>
        <Field id="rule-reason" label="Reason for this change" required error={showReason ? errors.reason : ''}
          hint="Recorded in the access audit trail as the “Why” for this change.">
          <textarea id="rule-reason" rows={3} value={reason} data-autofocus onChange={(e) => setReason(e.target.value)} aria-required="true"
            aria-invalid={showReason ? 'true' : 'false'} aria-describedby={describedBy('rule-reason', true, showReason)}
            placeholder={turningOn ? 'e.g. Compensating control has ended; restoring enforcement.' : 'e.g. Single-person team until the January hire; weekly manual review agreed.'} />
          <span className="gov-char-count" aria-hidden="true">{trimmed.length < MIN_REASON ? `${MIN_REASON - trimmed.length} more characters needed` : `${trimmed.length} characters`}</span>
        </Field>
        <label className={cx('gov-check', showAck && 'has-error')}>
          <input id="rule-ack" type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} aria-invalid={showAck ? 'true' : 'false'} aria-describedby={showAck ? 'rule-ack-error' : undefined} />
          <span>I understand that {turningOn ? 'turning this rule on' : 'turning this rule off'} changes how conflicting access is handled for everyone.</span>
        </label>
        {showAck && <span className="gov-field-error" id="rule-ack-error">{errors.ack}</span>}
        <p className="gov-local-hint">Prototype: this updates local state only. Nothing is sent to production.</p>
      </form>
    </GovModal>
  );
}
