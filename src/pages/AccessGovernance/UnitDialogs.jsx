import { useMemo, useState } from 'react';
import { ChevronDown, Trash2 } from 'lucide-react';
import { unitKinds } from '../../data/accessGovernanceData.js';
import { ErrorSummary, Field, GovModal, KindIcon } from './GovUi.jsx';
import { cx, describedBy, descendantsOf, unitTree } from './govModel.js';

export function UnitForm({ units, unit, onClose, onSave }) {
  const [kind, setKind] = useState(unit?.kind ?? 'department');
  const [name, setName] = useState(unit?.name ?? '');
  const [parentId, setParentId] = useState(unit?.parentId ?? '');
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const tree = useMemo(() => unitTree(units), [units]);
  const blocked = useMemo(() => (unit ? new Set([unit.id, ...descendantsOf(tree, unit.id)]) : new Set()), [tree, unit]);

  const trimmed = name.trim();
  const duplicate = trimmed && units.some((u) => u.id !== unit?.id && u.name.toLowerCase() === trimmed.toLowerCase());
  const errors = {
    name: !trimmed ? 'Enter a name for the unit.' : duplicate ? `A unit called “${trimmed}” already exists. Use a different name.` : trimmed.length > 80 ? 'Keep the name under 80 characters.' : '',
  };
  const showName = (touched || submitted) && errors.name;

  const submit = (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (errors.name) { document.getElementById('unit-name')?.focus(); return; }
    onSave({ kind, name: trimmed, parentId: parentId || null });
  };

  return (
    <GovModal
      title={unit ? `Edit ${unit.name}` : 'Create organisation unit'}
      description="A unit is a boundary that role grants can be limited to."
      onClose={onClose}
      footer={<>
        <button type="button" className="gov-button" onClick={onClose}>Cancel</button>
        <button type="submit" form="unit-form" className="gov-button gov-button--primary">{unit ? 'Save changes' : 'Create unit'}</button>
      </>}
    >
      <form id="unit-form" className="gov-form" noValidate onSubmit={submit}>
        {submitted && <ErrorSummary errors={errors} fields={{ name: 'unit-name' }} />}
        <fieldset className="gov-fieldset">
          <legend className="gov-field-label">Kind<span className="gov-req" aria-hidden="true">*</span></legend>
          <div className="gov-choices gov-choices--three">
            {unitKinds.map((k) => (
              <label key={k.value} className={cx('gov-choice', `gov-choice--${k.value}`, kind === k.value && 'is-selected')}>
                <input type="radio" name="unit-kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} data-autofocus={!unit && k.value === kind ? true : undefined} />
                <span className="gov-choice-top"><KindIcon kind={k.value} size={15} />{k.label}</span>
                <span className="gov-choice-hint">{k.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field id="unit-name" label="Name" required hint="For example: IT Security, Retail Banking, Payment servers." error={showName ? errors.name : ''}>
          <input id="unit-name" value={name} autoComplete="off" required aria-required="true" aria-invalid={showName ? 'true' : 'false'}
            aria-describedby={describedBy('unit-name', true, showName)} data-autofocus={unit ? true : undefined}
            onChange={(e) => setName(e.target.value)} onBlur={() => setTouched(true)} placeholder="e.g. IT Security" />
        </Field>
        <Field id="unit-parent" label="Parent" optional hint="A scope on a parent covers everything beneath it.">
          <span className="gov-select">
            <select id="unit-parent" value={parentId} onChange={(e) => setParentId(e.target.value)} aria-describedby="unit-parent-hint">
              <option value="">None — top level</option>
              {tree.order.filter((id) => !blocked.has(id)).map((id) => (
                <option key={id} value={id}>{`${'   '.repeat(tree.depth.get(id))}${tree.byId.get(id).name}`}</option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </span>
          {unit && blocked.size > 1 && <span className="gov-field-hint">Units inside {unit.name} are not listed, so the tree cannot loop back on itself.</span>}
          {!units.length || (units.length === 1 && unit) ? <span className="gov-field-hint">This is the first unit, so it sits at the top level.</span> : null}
        </Field>
      </form>
    </GovModal>
  );
}

export function RemoveUnitDialog({ units, id, onClose, onConfirm }) {
  const tree = useMemo(() => unitTree(units), [units]);
  const unit = tree.byId.get(id);
  const kids = tree.children.get(id);
  const parent = unit.parentId ? tree.byId.get(unit.parentId) : null;
  return (
    <GovModal
      title={`Remove ${unit.name}?`}
      size="sm"
      onClose={onClose}
      footer={<>
        <button type="button" className="gov-button" onClick={onClose} data-autofocus>Cancel</button>
        <button type="button" className="gov-button gov-button--danger" onClick={onConfirm}><Trash2 size={15} aria-hidden="true" />Remove unit</button>
      </>}
    >
      <div className="gov-prose">
        <p>Roles scoped to this unit would lose that boundary. In this prototype nothing else changes, and the removal is added to the access audit trail.</p>
        {kids.length > 0 && <p><strong>{kids.length === 1 ? '1 sub-unit' : `${kids.length} sub-units`}</strong> will move up to {parent ? <strong>{parent.name}</strong> : 'the top level'}.</p>}
      </div>
    </GovModal>
  );
}
