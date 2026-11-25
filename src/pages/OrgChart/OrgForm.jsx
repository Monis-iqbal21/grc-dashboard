import { useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, CircleAlert, CircleDashed, Keyboard, UserRoundCheck } from 'lucide-react';
import { boxTypes, orgTeams, platformUsers } from '../../data/orgChartData.js';
import { cx, descendantsOf, typeLabel } from './orgModel.js';
import { OrgModal, TypeIcon } from './OrgUi.jsx';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Field({ id, label, required, optional, hint, error, children }) {
  return (
    <div className={cx('org-field', error && 'has-error')}>
      <label className="org-field-label" htmlFor={id}>
        {label}
        {required && <span className="org-required" aria-hidden="true">*</span>}
        {optional && <span className="org-optional">Optional</span>}
      </label>
      {children}
      {hint && !error && <span className="org-field-hint" id={`${id}-hint`}>{hint}</span>}
      {error && <span className="org-field-error" id={`${id}-error`}><CircleAlert size={13} aria-hidden="true" />{error}</span>}
    </div>
  );
}

function ChoiceGroup({ label, labelId, value, options, onChange, error, columns }) {
  const refs = useRef([]);
  const onKeyDown = (event, i) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (i + step + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  const current = Math.max(0, options.findIndex((option) => option.value === value));
  return (
    <div className={cx('org-choices', columns && `org-choices--${columns}`)} role="radiogroup" aria-labelledby={labelId} aria-invalid={Boolean(error)} aria-describedby={error ? `${labelId}-error` : undefined}>
      {options.map((option, i) => (
        <button
          key={option.value}
          ref={(node) => { refs.current[i] = node; }}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          tabIndex={i === current ? 0 : -1}
          className={cx('org-choice', option.className, option.value === value && 'is-checked')}
          onClick={() => onChange(option.value)}
          onKeyDown={(event) => onKeyDown(event, i)}
        >
          {option.icon}<span>{option.label}</span>
        </button>
      ))}
      <span className="org-sr-only">{label}</span>
    </div>
  );
}

export function OrgForm({ index, records, record, defaultParentId, onClose, onSave }) {
  const id = useId();
  const editing = Boolean(record);
  const [form, setForm] = useState(() => ({
    name: record?.name ?? '',
    kind: record?.kind ?? '',
    code: record?.code ?? '',
    parentId: record ? (record.parentId ?? '') : (defaultParentId ?? ''),
    holderMode: record ? (record.holderUserId ? 'user' : record.holderName ? 'name' : 'vacant') : 'vacant',
    holderUserId: record?.holderUserId ?? '',
    holderName: record?.holderName ?? '',
    email: record?.email ?? '',
    location: record?.location ?? '',
    description: record?.description ?? '',
    teamId: record?.teamId ?? '',
  }));
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  // A box cannot report to itself or to anything underneath it.
  const blocked = useMemo(() => (record ? new Set([record.id, ...descendantsOf(index, record.id)]) : new Set()), [index, record]);
  const parentOptions = index.order.filter((optionId) => !blocked.has(optionId)).map((optionId) => {
    const option = index.byId.get(optionId);
    const depth = index.depth.get(optionId) ?? 0;
    return { value: optionId, label: `${'   '.repeat(depth)}${depth ? '└ ' : ''}${option.name} (${typeLabel(option.kind)})${option.archived ? ' · archived' : ''}` };
  });

  const validate = (values) => {
    const next = {};
    if (!values.name.trim()) next.name = 'Enter a name for this box.';
    if (!values.kind) next.kind = 'Choose what kind of box this is.';
    if (values.holderMode === 'user' && !values.holderUserId) next.holderUserId = 'Choose the platform user who holds this box.';
    if (values.holderMode === 'name' && !values.holderName.trim()) next.holderName = 'Type the name of the person who holds this box.';
    if (values.email.trim() && !EMAIL.test(values.email.trim())) next.email = 'Enter an email address like name@company.com.';
    const code = values.code.trim().toLowerCase();
    if (code && records.some((other) => other.id !== record?.id && other.code.toLowerCase() === code)) next.code = `Another box already uses the code ${values.code.trim()}.`;
    return next;
  };

  const update = (key, value) => {
    setForm((current) => {
      const next = { ...current, [key]: value };
      if (submitted) setErrors(validate(next));
      return next;
    });
  };

  const fieldOrder = ['name', 'kind', 'holderUserId', 'holderName', 'email', 'code'];
  const focusField = (key) => {
    if (key === 'kind') document.querySelector(`[aria-labelledby="${id}-kind-label"] [role="radio"]`)?.focus();
    else document.getElementById(`${id}-${key}`)?.focus();
  };

  const submit = (event) => {
    event.preventDefault();
    setSubmitted(true);
    const next = validate(form);
    setErrors(next);
    const first = fieldOrder.find((key) => next[key]);
    if (first) {
      requestAnimationFrame(() => focusField(first));
      return;
    }
    onSave({
      name: form.name.trim(),
      kind: form.kind,
      code: form.code.trim(),
      parentId: form.parentId || null,
      holderUserId: form.holderMode === 'user' ? form.holderUserId : '',
      holderName: form.holderMode === 'name' ? form.holderName.trim() : '',
      email: form.email.trim(),
      location: form.location.trim(),
      description: form.description.trim(),
      teamId: form.kind === 'team' ? form.teamId : '',
    });
  };

  const errorList = fieldOrder.filter((key) => errors[key]);
  const describe = (key, hint) => [errors[key] && `${id}-${key}-error`, hint && !errors[key] && `${id}-${key}-hint`].filter(Boolean).join(' ') || undefined;

  return (
    <OrgModal
      size="lg"
      title={editing ? `Edit ${record.name}` : 'Add a box to the chart'}
      description={editing ? 'Changes apply to this box only. Its reports keep their reporting line.' : 'A box is a unit, division, department, team or position in the reporting structure.'}
      onClose={onClose}
      className="org-form-modal"
      footer={(
        <>
          <button type="button" className="org-button org-button--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form={`${id}-form`} className="org-button org-button--primary">{editing ? 'Save changes' : 'Add to chart'}</button>
        </>
      )}
    >
      <form id={`${id}-form`} className="org-form" noValidate onSubmit={submit}>
        {errorList.length > 0 && (
          <div className="org-form-summary" role="alert">
            <CircleAlert size={16} aria-hidden="true" />
            <div>
              <strong>{errorList.length === 1 ? 'One thing needs fixing before saving' : `${errorList.length} things need fixing before saving`}</strong>
              <ul>
                {errorList.map((key) => (
                  <li key={key}><button type="button" className="org-link" onClick={() => focusField(key)}>{errors[key]}</button></li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <fieldset className="org-form-section">
          <legend>Box</legend>
          <Field id={`${id}-name`} label="Name" required error={errors.name} hint="For a position, this is usually the person's name or the role title.">
            <input
              id={`${id}-name`}
              data-autofocus
              maxLength={255}
              value={form.name}
              placeholder="e.g. Chief Information Security Officer, or Blue Team"
              aria-required="true"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={describe('name', true)}
              onChange={(event) => update('name', event.target.value)}
            />
          </Field>
          <div className={cx('org-field', errors.kind && 'has-error')}>
            <span className="org-field-label" id={`${id}-kind-label`}>Type<span className="org-required" aria-hidden="true">*</span></span>
            <ChoiceGroup
              label="Type"
              labelId={`${id}-kind-label`}
              value={form.kind}
              error={errors.kind}
              columns="types"
              onChange={(value) => update('kind', value)}
              options={boxTypes.map((type) => ({
                value: type.value,
                label: type.label,
                className: `org-choice--${type.value}`,
                icon: <TypeIcon kind={type.value} size={15} />,
              }))}
            />
            {errors.kind && <span className="org-field-error" id={`${id}-kind-label-error`}><CircleAlert size={13} aria-hidden="true" />{errors.kind}</span>}
          </div>
          <Field id={`${id}-code`} label="Code" optional error={errors.code} hint="A short identifier. A CSV can point at this box by its code.">
            <input id={`${id}-code`} maxLength={60} value={form.code} placeholder="e.g. CISO" aria-invalid={Boolean(errors.code)} aria-describedby={describe('code', true)} onChange={(event) => update('code', event.target.value)} />
          </Field>
        </fieldset>

        <fieldset className="org-form-section">
          <legend>Reporting line</legend>
          <Field id={`${id}-parent`} label="Reports to" hint={blocked.size > 1 ? `Boxes under ${record.name} are not listed, so the reporting line cannot loop back.` : 'Leave empty to place this box at the top of the chart.'}>
            <span className="org-select">
              <select id={`${id}-parent`} value={form.parentId} aria-describedby={`${id}-parent-hint`} onChange={(event) => update('parentId', event.target.value)}>
                <option value="">Top of the chart</option>
                {parentOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </span>
          </Field>
        </fieldset>

        <fieldset className="org-form-section">
          <legend>Held by</legend>
          <div className="org-field">
            <span className="org-field-label" id={`${id}-holder-label`}>Who holds this box</span>
            <ChoiceGroup
              label="Who holds this box"
              labelId={`${id}-holder-label`}
              value={form.holderMode}
              columns="three"
              onChange={(value) => update('holderMode', value)}
              options={[
                { value: 'user', label: 'Platform user', icon: <UserRoundCheck size={15} aria-hidden="true" /> },
                { value: 'name', label: 'Typed name', icon: <Keyboard size={15} aria-hidden="true" /> },
                { value: 'vacant', label: 'Vacant', icon: <CircleDashed size={15} aria-hidden="true" /> },
              ]}
            />
          </div>
          {form.holderMode === 'user' && (
            <Field id={`${id}-holderUserId`} label="Platform user" required error={errors.holderUserId} hint="Linked users get the roles and access attached to this box.">
              <span className="org-select">
                <select id={`${id}-holderUserId`} value={form.holderUserId} aria-invalid={Boolean(errors.holderUserId)} aria-describedby={describe('holderUserId', true)} onChange={(event) => update('holderUserId', event.target.value)}>
                  <option value="">Choose a user</option>
                  {platformUsers.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
                </select>
                <ChevronDown size={15} aria-hidden="true" />
              </span>
            </Field>
          )}
          {form.holderMode === 'name' && (
            <Field id={`${id}-holderName`} label="Name" required error={errors.holderName} hint="For people who do not have a platform account yet. They get no roles or access.">
              <input id={`${id}-holderName`} maxLength={255} value={form.holderName} placeholder="e.g. Ayesha Mirza" aria-invalid={Boolean(errors.holderName)} aria-describedby={describe('holderName', true)} onChange={(event) => update('holderName', event.target.value)} />
            </Field>
          )}
          {form.holderMode === 'vacant' && <p className="org-form-note">The box shows as vacant until someone is named.</p>}
        </fieldset>

        <fieldset className="org-form-section">
          <legend>Details</legend>
          <div className="org-form-grid">
            <Field id={`${id}-email`} label="Email" optional error={errors.email}>
              <input id={`${id}-email`} type="email" maxLength={254} value={form.email} placeholder="team@company.com" aria-invalid={Boolean(errors.email)} aria-describedby={describe('email')} onChange={(event) => update('email', event.target.value)} />
            </Field>
            <Field id={`${id}-location`} label="Location" optional>
              <input id={`${id}-location`} maxLength={255} value={form.location} placeholder="e.g. Karachi HQ" onChange={(event) => update('location', event.target.value)} />
            </Field>
          </div>
          {form.kind === 'team' && (
            <Field id={`${id}-team`} label="Linked team" optional hint="Connects this box to the Teams record, so the chart and the membership list refer to the same team.">
              <span className="org-select">
                <select id={`${id}-team`} value={form.teamId} aria-describedby={`${id}-team-hint`} onChange={(event) => update('teamId', event.target.value)}>
                  <option value="">Not linked</option>
                  {orgTeams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                </select>
                <ChevronDown size={15} aria-hidden="true" />
              </span>
            </Field>
          )}
          <Field id={`${id}-description`} label="Description" optional hint="For positions, the job title shown on the chart.">
            <textarea id={`${id}-description`} rows={3} value={form.description} aria-describedby={`${id}-description-hint`} onChange={(event) => update('description', event.target.value)} />
          </Field>
        </fieldset>
      </form>
    </OrgModal>
  );
}
