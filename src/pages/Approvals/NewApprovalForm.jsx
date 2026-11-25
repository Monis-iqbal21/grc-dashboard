import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CalendarDays, ChevronDown, CircleAlert, ListOrdered, Plus, Search, ShieldCheck, Split, UserRoundCheck, UsersRound, X,
} from 'lucide-react';
import {
  approvalSubjects, assigneePeople, assigneeRoles, currentApprovalUser, subjectTypes, validityOptions,
} from '../../data/approvalsData.js';
import { cx } from './approvalModel.js';
import { ApprovalModal, RadioCards, SubjectIcon } from './ApprovalUi.jsx';

const newStep = (key) => ({ key, role: 'approver', who: '' });

// Segregation of duties: the requester can never be picked as an assignee.
const eligiblePeople = assigneePeople.filter((person) => person.value !== currentApprovalUser.id);
const assigneeName = (value) => [...assigneeRoles, ...eligiblePeople].find((item) => item.value === value)?.name ?? '';

function SubjectTypePicker({ value, onChange }) {
  const labelId = useId();
  const refs = useRef([]);
  const onKeyDown = (event, index) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + subjectTypes.length) % subjectTypes.length;
    onChange(subjectTypes[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div className="apr-field">
      <span className="apr-field-label" id={labelId}>Subject type <span className="apr-required" aria-hidden="true">*</span></span>
      <div className="apr-type-chips" role="radiogroup" aria-labelledby={labelId}>
        {subjectTypes.map((type, index) => {
          const checked = type.value === value;
          return (
            <button
              key={type.value}
              ref={(node) => { refs.current[index] = node; }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className={cx('apr-type-chip', checked && 'is-checked')}
              onClick={() => onChange(type.value)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <SubjectIcon type={type.value} size={14} />{type.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SubjectPicker({ type, value, onChange, error, describedBy, triggerId }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const typeLabel = subjectTypes.find((item) => item.value === type)?.label.toLowerCase() ?? 'record';
  const records = useMemo(() => approvalSubjects[type] ?? [], [type]);
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return records.filter((record) => `${record.ref} ${record.label}`.toLowerCase().includes(needle));
  }, [query, records]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    setQuery('');
    triggerRef.current?.focus();
  };
  const choose = (record) => {
    onChange(record);
    close();
  };
  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const count = matches.length;
      if (count) setActive((current) => (current + (event.key === 'ArrowDown' ? 1 : -1) + count) % count);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (matches[active]) choose(matches[active]);
    }
  };

  return (
    <div className="apr-picker" ref={rootRef}>
      <div className={cx('apr-picker-trigger', error && 'has-error', open && 'is-open', value && 'has-value')}>
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          aria-label={value ? `Subject: ${value.ref} ${value.label}` : 'Subject: pick a record'}
          onClick={() => { setActive(0); setOpen((current) => !current); }}
        >
          {value ? (
            <span className="apr-picker-value">
              <span className={cx('apr-subject-tile apr-subject-tile--sm', `apr-subject-tile--${type}`)}><SubjectIcon type={type} size={14} /></span>
              <span className="apr-picker-value-text"><span className="apr-mono">{value.ref}</span><strong>{value.label}</strong></span>
            </span>
          ) : (
            <span className="apr-picker-placeholder"><Search size={15} aria-hidden="true" /> Pick a record…</span>
          )}
          <ChevronDown size={15} aria-hidden="true" className="apr-picker-chevron" />
        </button>
        {value && (
          <button className="apr-picker-clear" type="button" aria-label="Clear subject" data-tip="Clear" onClick={() => onChange(null)}>
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>
      {open && (
        <div className="apr-picker-popover">
          <div className="apr-picker-search">
            <Search size={15} aria-hidden="true" />
            <input
              autoFocus
              role="combobox"
              aria-label={`Search ${typeLabel} by reference or name`}
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-activedescendant={matches[active] ? `${id}-option-${active}` : undefined}
              value={query}
              placeholder={`Search ${typeLabel} by reference or name`}
              onChange={(event) => { setQuery(event.target.value); setActive(0); }}
              onKeyDown={onKeyDown}
            />
          </div>
          <ul id={`${id}-list`} role="listbox" aria-label={`${typeLabel} records`}>
            {matches.map((record, index) => (
              <li
                key={record.id}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={value?.id === record.id}
                className={cx(index === active && 'is-active', value?.id === record.id && 'is-selected')}
                onMouseMove={() => setActive(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(record)}
              >
                <span className="apr-mono apr-picker-ref">{record.ref}</span>
                <span className="apr-picker-label">{record.label}</span>
                {record.demo && <span className="apr-demo-tag">Demo</span>}
              </li>
            ))}
          </ul>
          {!matches.length && <p className="apr-picker-empty">No {typeLabel} matches “{query.trim()}”.</p>}
          {records.some((record) => record.demo) && <p className="apr-picker-note">Demo records are synthetic examples for this prototype.</p>}
        </div>
      )}
    </div>
  );
}

function Section({ index, title, description, children }) {
  const headingId = useId();
  return (
    <section className="apr-form-section" aria-labelledby={headingId}>
      <header className="apr-form-section-head">
        <span className="apr-form-section-index" aria-hidden="true">{String(index).padStart(2, '0')}</span>
        <h3 id={headingId}>{title}</h3>
        {description && <p>{description}</p>}
      </header>
      <div className="apr-form-section-body">{children}</div>
    </section>
  );
}

function routingSentence(order, quorum) {
  const flow = order === 'sequential'
    ? 'Steps run one after another, in the order listed below.'
    : 'Every step is notified at once and can act in any order.';
  const rule = quorum === 'all'
    ? 'Every approver must approve — one rejection stops the request.'
    : 'The first approval completes the request; it continues past rejections until someone approves.';
  return `${flow} ${rule}`;
}

export function NewApprovalForm({ onClose, onCreate }) {
  const formId = useId();
  const dateRef = useRef(null);
  const [form, setForm] = useState({
    title: '', description: '', subjectType: 'policy', subject: null, validityDays: 90, dueDate: '', routingOrder: 'sequential', quorum: 'all',
  });
  const [steps, setSteps] = useState(() => [newStep('step-1')]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [rowErrors, setRowErrors] = useState({});
  const formErrorRef = useRef(null);
  useEffect(() => {
    if (formError) formErrorRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [formError]);
  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: '' }));
  };
  const updateStep = (key, patch) => {
    setSteps((current) => current.map((step) => (step.key === key ? { ...step, ...patch } : step)));
    setRowErrors((current) => ({ ...current, [key]: '' }));
    setFormError('');
  };

  const submit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Title is required.';
    if (!form.subject) nextErrors.subject = 'Pick the record this approval is about.';
    setErrors(nextErrors);
    setFormError('');
    setRowErrors({});
    if (Object.keys(nextErrors).length) {
      document.getElementById(nextErrors.title ? `${formId}-title` : `${formId}-subject`)?.focus();
      return;
    }
    const assigned = steps.filter((step) => step.who);
    if (!assigned.length) {
      setFormError('Add at least one approver.');
      return;
    }
    if (!assigned.some((step) => step.role === 'approver')) {
      setFormError('At least one approver is required.');
      return;
    }
    const seen = new Set();
    const duplicates = {};
    assigned.forEach((step) => {
      if (seen.has(step.who)) duplicates[step.key] = `${assigneeName(step.who)} is already in this chain.`;
      seen.add(step.who);
    });
    if (Object.keys(duplicates).length) {
      setRowErrors(duplicates);
      setFormError('Check the approver rows marked below.');
      return;
    }
    onCreate({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      steps: assigned.map((step) => ({
        role: step.role,
        assignee: step.who.startsWith('r:')
          ? { kind: 'role', id: step.who, name: assigneeName(step.who) }
          : { kind: 'person', id: step.who, name: assigneeName(step.who) },
      })),
    });
  };

  const sequential = form.routingOrder === 'sequential';
  const assignedCount = steps.filter((step) => step.who).length;
  const approverCount = steps.filter((step) => step.who && step.role === 'approver').length;

  return (
    <ApprovalModal
      variant="dialog"
      size="lg"
      eyebrow={<span>Approvals · New request</span>}
      title="New Approval Request"
      description="Route a record to approvers and reviewers and collect typed-name e-signatures."
      onClose={onClose}
      className="apr-new-form"
      footer={(
        <>
          <span className="apr-form-summary" aria-live="polite">
            {assignedCount
              ? `${assignedCount} step${assignedCount === 1 ? '' : 's'} · ${approverCount} approver${approverCount === 1 ? '' : 's'} · ${sequential ? 'Sequential' : 'Parallel'}`
              : 'No approvers assigned yet'}
          </span>
          <span className="apr-footer-spacer" />
          <button className="apr-button apr-button--ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="apr-button apr-button--primary" type="submit" form={formId}>Create &amp; Route</button>
        </>
      )}
    >
      <form id={formId} className="apr-form" noValidate onSubmit={submit}>
        {formError && (
          <p className="apr-form-error" role="alert" ref={formErrorRef}><CircleAlert size={16} aria-hidden="true" />{formError}</p>
        )}

        <Section index={1} title="Request details" description="What needs approval, and why.">
          <label className="apr-field">
            <span className="apr-field-label">Title <span className="apr-required" aria-hidden="true">*</span></span>
            <input
              id={`${formId}-title`}
              data-autofocus
              maxLength={255}
              required
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? `${formId}-title-error` : undefined}
              value={form.title}
              placeholder="e.g. Annual re-approval of the Access Control Policy"
              onChange={(event) => update('title', event.target.value)}
            />
            {errors.title && <span className="apr-field-error" id={`${formId}-title-error`}><CircleAlert size={13} aria-hidden="true" />{errors.title}</span>}
          </label>
          <label className="apr-field">
            <span className="apr-field-label">Description <span className="apr-optional">Optional</span></span>
            <textarea rows={3} value={form.description} onChange={(event) => update('description', event.target.value)} placeholder="Why this needs approval…" />
          </label>
        </Section>

        <Section index={2} title="Related subject" description="Link the real record this decision is about.">
          <SubjectTypePicker
            value={form.subjectType}
            onChange={(value) => setForm((current) => ({ ...current, subjectType: value, subject: null }))}
          />
          <div className="apr-field">
            <span className="apr-field-label" aria-hidden="true">Subject <span className="apr-required">*</span></span>
            <SubjectPicker
              type={form.subjectType}
              value={form.subject}
              triggerId={`${formId}-subject`}
              onChange={(record) => update('subject', record)}
              error={errors.subject}
              describedBy={`${formId}-subject-help${errors.subject ? ` ${formId}-subject-error` : ''}`}
            />
            <span className="apr-field-hint" id={`${formId}-subject-help`}>Pick the real record — no free typing, so the link is always valid.</span>
            {errors.subject && <span className="apr-field-error" id={`${formId}-subject-error`}><CircleAlert size={13} aria-hidden="true" />{errors.subject}</span>}
          </div>
        </Section>

        <Section index={3} title="Validity and deadline" description="When the approval lapses, and when approvers should respond.">
          <div className="apr-form-grid">
            <label className="apr-field">
              <span className="apr-field-label">Validity (auto-expire)</span>
              <span className="apr-select">
                <select value={form.validityDays} onChange={(event) => update('validityDays', Number(event.target.value))}>
                  {validityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
                <ChevronDown size={15} aria-hidden="true" />
              </span>
              <span className="apr-field-hint">Counted from the day the request is approved.</span>
            </label>
            <label className="apr-field">
              <span className="apr-field-label">Approvers due by <span className="apr-optional">Optional</span></span>
              <span className="apr-date">
                <input ref={dateRef} type="date" value={form.dueDate} onChange={(event) => update('dueDate', event.target.value)} />
                <button
                  type="button"
                  className="apr-date-button"
                  aria-label="Open calendar"
                  data-tip="Open calendar"
                  onClick={() => { try { dateRef.current?.showPicker(); } catch { dateRef.current?.focus(); } }}
                >
                  <CalendarDays size={15} aria-hidden="true" />
                </button>
              </span>
              <span className="apr-field-hint">Pending requests past this date are flagged overdue.</span>
            </label>
          </div>
        </Section>

        <Section index={4} title="Routing" description="How the chain moves, and what counts as approved.">
          <RadioCards
            label="Order"
            value={form.routingOrder}
            onChange={(value) => update('routingOrder', value)}
            describedBy={`${formId}-routing-help`}
            options={[
              { value: 'sequential', label: 'Sequential', hint: 'One step at a time, in order', icon: <ListOrdered size={16} aria-hidden="true" /> },
              { value: 'parallel', label: 'Parallel', hint: 'Everyone is asked at once', icon: <Split size={16} aria-hidden="true" /> },
            ]}
          />
          <RadioCards
            label="Who must approve"
            value={form.quorum}
            onChange={(value) => update('quorum', value)}
            describedBy={`${formId}-routing-help`}
            options={[
              { value: 'all', label: 'All', hint: 'Every approver must approve', icon: <UsersRound size={16} aria-hidden="true" /> },
              { value: 'any', label: 'Any one', hint: 'The first approval is enough', icon: <UserRoundCheck size={16} aria-hidden="true" /> },
            ]}
          />
          <div className="apr-routing-help" id={`${formId}-routing-help`}>
            <p className="apr-routing-summary">{routingSentence(form.routingOrder, form.quorum)}</p>
            <p>A rejection stops the request when “All” must approve; with “Any one”, it continues until someone approves.</p>
          </div>
        </Section>

        <Section index={5} title="Approvers and reviewers" description="Approvers decide the outcome. Reviewers sign off but don't change it.">
          <ol className={cx('apr-step-rows', !sequential && 'is-parallel')}>
            {steps.map((step, index) => {
              const rowError = rowErrors[step.key];
              return (
                <li key={step.key} className={cx('apr-step-row', rowError && 'has-error', !step.who && 'is-empty')}>
                  <fieldset>
                    <legend className="apr-sr-only">Step {index + 1}</legend>
                    <span className="apr-step-number" aria-hidden="true">{sequential ? index + 1 : '∥'}</span>
                    <span className="apr-select apr-select--role">
                      <select aria-label={`Step ${index + 1} role`} value={step.role} onChange={(event) => updateStep(step.key, { role: event.target.value })}>
                        <option value="approver">Approver</option>
                        <option value="reviewer">Reviewer</option>
                      </select>
                      <ChevronDown size={14} aria-hidden="true" />
                    </span>
                    <span className={cx('apr-select apr-select--who', !step.who && 'is-placeholder')}>
                      <select
                        aria-label={`Step ${index + 1} assignee`}
                        value={step.who}
                        aria-invalid={Boolean(rowError)}
                        aria-describedby={rowError ? `${step.key}-error` : undefined}
                        onChange={(event) => updateStep(step.key, { who: event.target.value })}
                      >
                        <option value="">Choose a role or a person</option>
                        <optgroup label="Roles">{assigneeRoles.map((item) => <option key={item.value} value={item.value}>{item.name}</option>)}</optgroup>
                        <optgroup label="People">{eligiblePeople.map((item) => <option key={item.value} value={item.value}>{item.name}</option>)}</optgroup>
                      </select>
                      <ChevronDown size={14} aria-hidden="true" />
                    </span>
                    <button
                      className="apr-step-remove"
                      type="button"
                      aria-label={`Remove step ${index + 1}`}
                      data-tip="Remove step"
                      disabled={steps.length === 1}
                      onClick={() => setSteps((current) => current.filter((item) => item.key !== step.key))}
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  </fieldset>
                  {rowError && <span className="apr-field-error" id={`${step.key}-error`}><CircleAlert size={13} aria-hidden="true" />{rowError}</span>}
                </li>
              );
            })}
          </ol>
          <button className="apr-add-step" type="button" onClick={() => setSteps((current) => [...current, newStep(`step-${Date.now()}`)])}>
            <Plus size={15} aria-hidden="true" /> Add approver / reviewer
          </button>
          <p className="apr-sod">
            <ShieldCheck size={15} aria-hidden="true" />
            You can’t approve your own request — segregation of duties is enforced.
          </p>
        </Section>
      </form>
    </ApprovalModal>
  );
}
