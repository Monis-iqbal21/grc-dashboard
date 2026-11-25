import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BellRing, Building2, CalendarDays, Check, ChevronDown, Rocket, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { systemRoles } from '../../data/rolesData.js';
import { initialUsers } from '../../data/usersData.js';
import { reminderOptions, reviewerModes } from '../../data/accessGovernanceData.js';
import { CampaignStatus, ErrorSummary, Field, GovModal } from './GovUi.jsx';
import { Progress } from './ReviewsPanel.jsx';
import { campaignStatus, cx, describedBy, dueText, estimateAccounts, formatDate, formatTime, plural, roleName, scopeSummary, todayIso, unitTree } from './govModel.js';

const addDays = (n) => {
  const d = new Date(`${todayIso()}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const SCOPES = [
  { value: 'all', label: 'All active users', icon: Users, hint: 'Every account in the organisation.' },
  { value: 'roles', label: 'Specific roles', icon: ShieldCheck, hint: 'Everyone who holds the roles you pick.' },
  { value: 'units', label: 'Organisation units', icon: Building2, hint: 'Everyone in the units you pick, including sub-units.' },
];

const Proposed = () => <span className="gov-proposed" title="A proposed improvement. Production asks only for a campaign name.">Proposed</span>;

export function CampaignForm({ units, people, onClose, onLaunch }) {
  const [step, setStep] = useState('setup');
  const [name, setName] = useState(`Access review ${new Date().getFullYear()}`);
  const [scopeType, setScopeType] = useState('roles');
  const [roleIds, setRoleIds] = useState([]);
  const [unitIds, setUnitIds] = useState([]);
  const [reviewerMode, setReviewerMode] = useState('managers');
  const [reviewers, setReviewers] = useState([]);
  const [dueDate, setDueDate] = useState(addDays(14));
  const [reminder, setReminder] = useState('weekly');
  const [instructions, setInstructions] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const tree = useMemo(() => unitTree(units), [units]);
  const firstRender = useRef(true);
  // Moving between steps replaces the footer buttons, so put focus on the new step heading.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    document.querySelector('.gov-modal h2')?.focus();
  }, [step]);

  const scope = { type: scopeType, ids: scopeType === 'roles' ? roleIds : scopeType === 'units' ? unitIds : [] };
  const accounts = estimateAccounts(scope, units, initialUsers.length);
  const errors = {
    name: !name.trim() ? 'Enter a campaign name.' : '',
    scope: scopeType === 'roles' && !roleIds.length ? 'Pick at least one role to review.' : scopeType === 'units' && !unitIds.length ? 'Pick at least one organisation unit to review.' : '',
    reviewers: reviewerMode === 'people' && !reviewers.length ? 'Pick at least one named reviewer.' : '',
    dueDate: !dueDate ? 'Choose a due date.' : dueDate <= todayIso() ? 'Choose a due date after today.' : '',
  };
  const fields = { name: 'camp-name', scope: scopeType === 'units' ? 'camp-scope-list' : 'camp-scope-list', reviewers: 'camp-reviewer-list', dueDate: 'camp-due' };
  const show = (key) => (submitted ? errors[key] : '');
  const toggleIn = (list, setList, id) => setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const next = (event) => {
    event.preventDefault();
    setSubmitted(true);
    const first = Object.keys(errors).find((key) => errors[key]);
    if (first) { document.getElementById(fields[first])?.focus(); return; }
    setStep('review');
  };
  const launch = () => onLaunch({ name: name.trim(), scope, reviewerMode, reviewers: reviewerMode === 'people' ? reviewers : [], dueDate, reminder, instructions: instructions.trim(), total: accounts });

  const reviewerText = reviewerMode === 'people' ? reviewers.join(', ') : reviewerModes.find((m) => m.value === reviewerMode).label;

  return (
    <GovModal
      title={step === 'setup' ? 'Launch access review' : 'Review and launch'}
      description={step === 'setup' ? 'Choose who is reviewed, who reviews them and when it is due.' : 'Check the campaign before it starts.'}
      size="lg"
      onClose={onClose}
      eyebrow={<ol className="gov-steps" aria-label="Steps"><li className={cx(step === 'setup' && 'is-current')} aria-current={step === 'setup' ? 'step' : undefined}>1. Set up</li><li className={cx(step === 'review' && 'is-current')} aria-current={step === 'review' ? 'step' : undefined}>2. Review and launch</li></ol>}
      footer={step === 'setup' ? <>
        <button type="button" className="gov-button" onClick={onClose}>Cancel</button>
        <button type="submit" form="camp-form" className="gov-button gov-button--primary">Continue to review</button>
      </> : <>
        <button type="button" className="gov-button gov-button--ghost gov-foot-start" onClick={() => setStep('setup')}><ArrowLeft size={15} aria-hidden="true" />Back to set-up</button>
        <button type="button" className="gov-button" onClick={onClose}>Cancel</button>
        <button type="button" className="gov-button gov-button--primary" onClick={launch} data-autofocus><Rocket size={15} aria-hidden="true" />Launch campaign</button>
      </>}
    >
      {step === 'setup' ? (
        <form id="camp-form" className="gov-form" noValidate onSubmit={next}>
          {submitted && <ErrorSummary errors={errors} fields={fields} />}
          <Field id="camp-name" label="Campaign name" required error={show('name')} hint="Shown to reviewers in their task list.">
            <input id="camp-name" value={name} onChange={(e) => setName(e.target.value)} data-autofocus aria-required="true" aria-invalid={show('name') ? 'true' : 'false'} aria-describedby={describedBy('camp-name', true, show('name'))} />
          </Field>

          <fieldset className="gov-fieldset">
            <legend className="gov-field-label">Who is reviewed<span className="gov-req" aria-hidden="true">*</span><Proposed /></legend>
            <div className="gov-choices gov-choices--three">
              {SCOPES.map((s) => {
                const disabled = s.value === 'units' && !units.length;
                const Icon = s.icon;
                return (
                  <label key={s.value} className={cx('gov-choice', scopeType === s.value && 'is-selected', disabled && 'is-disabled')}>
                    <input type="radio" name="camp-scope" value={s.value} checked={scopeType === s.value} disabled={disabled} onChange={() => setScopeType(s.value)} />
                    <span className="gov-choice-top"><Icon size={15} aria-hidden="true" />{s.label}</span>
                    <span className="gov-choice-hint">{disabled ? 'Create an organisation unit first.' : s.hint}</span>
                  </label>
                );
              })}
            </div>
            {scopeType !== 'all' && (
              <div className={cx('gov-picklist', show('scope') && 'has-error')} id="camp-scope-list" tabIndex={-1} role="group" aria-label={scopeType === 'roles' ? 'Roles to review' : 'Units to review'} aria-describedby={show('scope') ? 'camp-scope-error' : undefined}>
                {scopeType === 'roles'
                  ? systemRoles.map((r) => (
                    <label key={r.id} className="gov-pick">
                      <input type="checkbox" checked={roleIds.includes(r.id)} onChange={() => toggleIn(roleIds, setRoleIds, r.id)} />
                      <span>{r.name}</span><span className="gov-pick-meta">{plural(r.usersAssigned, 'user')}</span>
                    </label>
                  ))
                  : tree.order.map((id) => (
                    <label key={id} className="gov-pick" style={{ '--depth': tree.depth.get(id) }}>
                      <input type="checkbox" checked={unitIds.includes(id)} onChange={() => toggleIn(unitIds, setUnitIds, id)} />
                      <span>{tree.byId.get(id).name}</span>{tree.byId.get(id).members != null && <span className="gov-pick-meta">{plural(tree.byId.get(id).members, 'member')}</span>}
                    </label>
                  ))}
              </div>
            )}
            {show('scope') && <span className="gov-field-error" id="camp-scope-error">{errors.scope}</span>}
            <span className="gov-field-hint">About <strong>{plural(accounts, 'account')}</strong> in scope, based on the prototype’s role assignments.</span>
          </fieldset>

          <fieldset className="gov-fieldset">
            <legend className="gov-field-label">Who reviews<span className="gov-req" aria-hidden="true">*</span><Proposed /></legend>
            <div className="gov-choices gov-choices--three">
              {reviewerModes.map((m) => (
                <label key={m.value} className={cx('gov-choice', reviewerMode === m.value && 'is-selected')}>
                  <input type="radio" name="camp-reviewers" value={m.value} checked={reviewerMode === m.value} onChange={() => setReviewerMode(m.value)} />
                  <span className="gov-choice-top">{m.label}</span>
                  <span className="gov-choice-hint">{m.hint}</span>
                </label>
              ))}
            </div>
            {reviewerMode === 'people' && (
              <div className={cx('gov-picklist', show('reviewers') && 'has-error')} id="camp-reviewer-list" tabIndex={-1} role="group" aria-label="Named reviewers" aria-describedby={show('reviewers') ? 'camp-reviewer-error' : undefined}>
                {people.map((p) => (
                  <label key={p} className="gov-pick">
                    <input type="checkbox" checked={reviewers.includes(p)} onChange={() => toggleIn(reviewers, setReviewers, p)} />
                    <span>{p}</span>
                  </label>
                ))}
              </div>
            )}
            {show('reviewers') && <span className="gov-field-error" id="camp-reviewer-error">{errors.reviewers}</span>}
          </fieldset>

          <div className="gov-form-grid">
            <Field id="camp-due" label={<>Due date <Proposed /></>} required error={show('dueDate')} hint="Reviewers get until the end of this day.">
              <input id="camp-due" type="date" min={addDays(1)} value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-required="true" aria-invalid={show('dueDate') ? 'true' : 'false'} aria-describedby={describedBy('camp-due', true, show('dueDate'))} />
              <span className="gov-quick">
                {[[14, '2 weeks'], [30, '30 days'], [90, '90 days']].map(([n, label]) => (
                  <button key={n} type="button" className={cx('gov-chip-button', dueDate === addDays(n) && 'is-active')} aria-pressed={dueDate === addDays(n)} onClick={() => setDueDate(addDays(n))}>{label}</button>
                ))}
              </span>
            </Field>
            <Field id="camp-reminder" label={<>Reminders <Proposed /></>} hint="How often reviewers with pending decisions would be reminded. The prototype does not send messages.">
              <span className="gov-select">
                <select id="camp-reminder" value={reminder} onChange={(e) => setReminder(e.target.value)} aria-describedby="camp-reminder-hint">
                  {reminderOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </span>
            </Field>
          </div>
          <Field id="camp-notes" label={<>Instructions for reviewers <Proposed /></>} optional>
            <textarea id="camp-notes" rows={2} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="e.g. Revoke anything not used in the last 90 days." />
          </Field>
          <p className="gov-local-hint"><Sparkles size={13} aria-hidden="true" />Fields marked Proposed are design improvements. The production page asks only for a campaign name.</p>
        </form>
      ) : (
        <div className="gov-review">
          <dl className="gov-dl">
            <div><dt>Campaign</dt><dd>{name.trim()}</dd></div>
            <div><dt>Who is reviewed</dt><dd>{scopeSummary(scope, units)}<span className="gov-sub">About {plural(accounts, 'account')}</span></dd></div>
            <div><dt>Who reviews</dt><dd>{reviewerText}</dd></div>
            <div><dt>Due</dt><dd>{formatDate(dueDate)}</dd></div>
            <div><dt>Reminders</dt><dd>{reminderOptions.find((o) => o.value === reminder).label}</dd></div>
            {instructions.trim() && <div><dt>Instructions</dt><dd>{instructions.trim()}</dd></div>}
          </dl>
          <div className="gov-callout gov-callout--info">
            <strong>When you launch</strong>
            <p>The campaign appears in Access reviews with no decisions yet, and an “Access review launched” event is added to the access audit trail. In this prototype nobody is actually notified.</p>
          </div>
        </div>
      )}
    </GovModal>
  );
}

export function CampaignDetail({ campaign, units, isDemo, onClose, onRemind }) {
  const status = campaignStatus(campaign);
  const pending = campaign.total - campaign.certified - campaign.revoked;
  const scopeItems = campaign.scope.type === 'all' ? ['All active users'] : campaign.scope.ids.map((id) => (campaign.scope.type === 'roles' ? roleName(id) : units.find((u) => u.id === id)?.name ?? 'Removed unit'));
  return (
    <GovModal
      variant="drawer"
      title={campaign.name}
      eyebrow={<CampaignStatus status={status} />}
      description={`Created ${formatDate(campaign.createdAt)} at ${formatTime(campaign.createdAt)} by ${campaign.createdBy}`}
      onClose={onClose}
      footer={status !== 'completed' ? <button type="button" className="gov-button" onClick={onRemind} disabled={!pending}><BellRing size={15} aria-hidden="true" />Log a reminder</button> : null}
    >
      <div className="gov-detail">
        <section aria-labelledby="camp-progress-h">
          <h3 id="camp-progress-h" className="gov-h3">Progress</h3>
          <Progress campaign={campaign} />
          <ul className="gov-legend">
            <li><span className="gov-dot gov-dot--cert" aria-hidden="true" />Certified <strong>{campaign.certified}</strong></li>
            <li><span className="gov-dot gov-dot--rev" aria-hidden="true" />Revoked <strong>{campaign.revoked}</strong></li>
            <li><span className="gov-dot gov-dot--pend" aria-hidden="true" />Pending <strong>{pending}</strong></li>
          </ul>
          <p className="gov-local-hint">Logging a reminder only adds an entry to the access audit trail. No email or notification is sent.</p>
          <p className="gov-local-hint">{isDemo ? 'Synthetic demo progress. No real reviewer made these decisions.' : 'No decisions yet. This campaign is temporary and disappears if you leave or refresh the page.'}</p>
        </section>
        <section aria-labelledby="camp-details-h">
          <h3 id="camp-details-h" className="gov-h3">Details</h3>
          <dl className="gov-dl">
            <div><dt>Due</dt><dd><span className="gov-inline"><CalendarDays size={14} aria-hidden="true" />{formatDate(campaign.dueDate)}</span><span className={cx('gov-sub', status === 'overdue' && 'is-overdue')}>{dueText(campaign)}</span></dd></div>
            <div><dt>Who is reviewed</dt><dd><ul className="gov-tags">{scopeItems.map((s) => <li key={s}>{s}</li>)}</ul></dd></div>
            <div><dt>Who reviews</dt><dd>{reviewerModes.find((m) => m.value === campaign.reviewerMode)?.label}{campaign.reviewers.length > 0 && <ul className="gov-tags">{campaign.reviewers.map((r) => <li key={r}>{r}</li>)}</ul>}</dd></div>
            <div><dt>Reminders</dt><dd>{reminderOptions.find((o) => o.value === campaign.reminder)?.label}</dd></div>
            {campaign.instructions && <div><dt>Instructions</dt><dd>{campaign.instructions}</dd></div>}
          </dl>
        </section>
        {status === 'completed' && <p className="gov-done"><Check size={15} aria-hidden="true" />Finished on {formatDate(campaign.completedAt)}.</p>}
      </div>
    </GovModal>
  );
}
