import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Info, TriangleAlert } from 'lucide-react';
import { appetiteDefaults, controlEffectiveness, riskCategories, riskHandlers, riskStatuses, riskTreatments } from '../../data/risksData.js';
import { AppetiteBadge, Field, RiskModal, ScoreBadge } from './RiskUi.jsx';
import { appetiteOf, cx, describedBy } from './riskModel.js';

const STEPS = [
  { key: 'identify', label: 'Identify', title: 'Identify & own', intro: 'What the risk is, what it affects, and who owns it.' },
  { key: 'assess', label: 'Assess', title: 'Assess', intro: 'Score the risk before controls. The inherent score updates live on the right.' },
  { key: 'treat', label: 'Treat', title: 'Treat', intro: 'How the risk will be handled, and the target you aim for.' },
  { key: 'monitor', label: 'Monitor', title: 'Monitor', intro: 'When the risk is reviewed and what tells you it is changing.' },
];
const FIELD_STEP = { title: 0, owner: 0, category: 0, likelihood: 1, impact: 1, treatment: 2, status: 2 };

const empty = {
  title: '', category: 'Cyber', owner: '', handler: '', description: '', riskType: '', domain: '', source: '', dateIdentified: '', department: '', businessUnit: '', ownerAccount: '',
  likelihood: 3, impact: 3, controlEffectiveness: 'Not assessed', rationale: '',
  treatment: 'Mitigate', status: 'Open', mitigationPlan: '', targetLikelihood: '', targetImpact: '', appetiteThreshold: '',
  reviewDate: '', nextReview: '', targetCompletion: '', kri: '', tags: '',
};
// Audited R-002/R-003 have no recorded treatment, so that field stays blank and the user must choose.
const fromRisk = (r) => Object.fromEntries(Object.keys(empty).map((k) => {
  if (k === 'tags') return [k, (r.tags ?? []).join(', ')];
  if (k === 'treatment') return [k, r.treatment ?? ''];
  return [k, r[k] ?? empty[k]];
}));

function Select({ id, value, onChange, options, placeholder, invalid, describedby }) {
  return (
    <span className="rk-select">
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={invalid ? 'true' : 'false'} aria-describedby={describedby}>
        {placeholder != null && <option value="">{placeholder}</option>}
        {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label ?? o.value}</option>))}
      </select>
      <ChevronDown size={14} aria-hidden="true" />
    </span>
  );
}

function More({ label, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rk-more">
      <button type="button" className="rk-more-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? '−' : '+'} {label}</button>
      {open && <div className="rk-form-grid">{children}</div>}
    </div>
  );
}

export function RiskWizard({ risk, appetite, onClose, onSave }) {
  const editing = Boolean(risk);
  const [f, setF] = useState(() => (risk ? fromRisk(risk) : { ...empty }));
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState(() => new Set([0]));
  const [shown, setShown] = useState({});
  const pendingFocus = useRef(null);
  const set = (k, v) => setF((prev) => ({ ...prev, [k]: v }));

  const errors = {
    title: f.title.trim() ? '' : 'Title is required.',
    owner: f.owner.trim() ? '' : 'Owner is required.',
    category: f.category ? '' : 'Choose a category.',
    treatment: f.treatment ? '' : 'Choose a treatment.',
    status: f.status ? '' : 'Choose a status.',
  };
  // Errors appear after an attempt and clear as soon as the field is fixed.
  const err = (k) => (shown[k] ? errors[k] : '');

  useEffect(() => {
    if (pendingFocus.current) { document.getElementById(`rk-${pendingFocus.current}`)?.focus(); pendingFocus.current = null; }
  }, [step, shown]);

  const invalidIn = (stepIndex) => Object.keys(errors).filter((k) => errors[k] && FIELD_STEP[k] === stepIndex);
  const go = (to) => { setStep(to); setVisited((v) => new Set(v).add(to)); requestAnimationFrame(() => document.querySelector('.rk-wizard-panel h3')?.focus()); };
  const next = () => {
    const bad = invalidIn(step);
    if (bad.length) { setShown((s) => ({ ...s, ...Object.fromEntries(bad.map((k) => [k, true])) })); pendingFocus.current = bad[0]; return; }
    go(Math.min(step + 1, STEPS.length - 1));
  };
  const submit = () => {
    const bad = Object.keys(errors).filter((k) => errors[k]);
    if (bad.length) {
      setShown(Object.fromEntries(bad.map((k) => [k, true])));
      const first = bad.sort((a, b) => FIELD_STEP[a] - FIELD_STEP[b])[0];
      pendingFocus.current = first;
      if (FIELD_STEP[first] !== step) setStep(FIELD_STEP[first]);
      return;
    }
    const num = (v) => (v === '' ? null : Number(v));
    const str = (v) => (String(v).trim() ? String(v).trim() : null);
    onSave({
      title: f.title.trim(), category: f.category, owner: f.owner.trim(), handler: str(f.handler), description: str(f.description),
      riskType: str(f.riskType), domain: str(f.domain), source: str(f.source), dateIdentified: str(f.dateIdentified), department: str(f.department), businessUnit: str(f.businessUnit), ownerAccount: str(f.ownerAccount),
      likelihood: Number(f.likelihood), impact: Number(f.impact), controlEffectiveness: f.controlEffectiveness === 'Not assessed' ? null : f.controlEffectiveness, rationale: str(f.rationale),
      treatment: f.treatment, status: f.status, mitigationPlan: str(f.mitigationPlan), targetLikelihood: num(f.targetLikelihood), targetImpact: num(f.targetImpact), appetiteThreshold: num(f.appetiteThreshold),
      reviewDate: str(f.reviewDate), nextReview: str(f.nextReview), targetCompletion: str(f.targetCompletion), kri: str(f.kri), tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean),
    });
  };

  const live = { likelihood: Number(f.likelihood), impact: Number(f.impact), category: f.category, appetiteThreshold: f.appetiteThreshold === '' ? null : Number(f.appetiteThreshold) };
  const a = appetiteOf(live, appetite ?? appetiteDefaults);
  const score = live.likelihood * live.impact;
  const targetScore = f.targetLikelihood && f.targetImpact ? Number(f.targetLikelihood) * Number(f.targetImpact) : null;
  const S = STEPS[step];

  const text = (k, label, opts = {}) => (
    <Field id={`rk-${k}`} label={label} required={opts.required} hint={opts.hint} error={err(k)} className={opts.wide ? 'is-wide' : undefined}>
      {opts.area
        ? <textarea id={`rk-${k}`} rows={3} value={f[k]} placeholder={opts.placeholder} onChange={(e) => set(k, e.target.value)} aria-describedby={describedBy(opts.hint && `rk-${k}-hint`, err(k) && `rk-${k}-error`)} />
        : <input id={`rk-${k}`} type={opts.type ?? 'text'} value={f[k]} placeholder={opts.placeholder} onChange={(e) => set(k, e.target.value)} aria-required={opts.required ? 'true' : undefined} aria-invalid={err(k) ? 'true' : 'false'} aria-describedby={describedBy(opts.hint && `rk-${k}-hint`, err(k) && `rk-${k}-error`)} />}
    </Field>
  );
  const select = (k, label, options, opts = {}) => (
    <Field id={`rk-${k}`} label={label} required={opts.required} hint={opts.hint} error={err(k)}>
      <Select id={`rk-${k}`} value={f[k]} onChange={(v) => set(k, v)} options={options} placeholder={opts.placeholder} invalid={Boolean(err(k))} describedby={describedBy(opts.hint && `rk-${k}-hint`, err(k) && `rk-${k}-error`)} />
    </Field>
  );
  const range = (k, label) => (
    <div className="rk-field rk-range">
      <label className="rk-field-label" htmlFor={`rk-${k}`}>{label} (1–5)<span className="rk-req" aria-hidden="true">*</span><output htmlFor={`rk-${k}`}>{f[k]}</output></label>
      <input id={`rk-${k}`} type="range" min={1} max={5} step={1} value={f[k]} onChange={(e) => set(k, Number(e.target.value))} aria-valuetext={`${f[k]} of 5`} />
      <div className="rk-range-scale" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <span key={n}>{n}</span>)}</div>
    </div>
  );

  return (
    <RiskModal title={editing ? 'Edit Risk' : 'New Risk'} size="xl" onClose={onClose} className="rk-wizard"
      eyebrow={editing ? <span className="rk-id">{risk.id}</span> : null}
      footer={<>
        <p className="rk-foot-note">Only Title, Category, Owner, Likelihood, Impact, Treatment and Status are required.</p>
        <button type="button" className="rk-button" onClick={step ? () => go(step - 1) : onClose}>{step ? 'Back' : 'Cancel'}</button>
        {step < STEPS.length - 1 && <button type="button" className={cx('rk-button', !editing && 'rk-button--primary')} onClick={next}>Next</button>}
        {(editing || step === STEPS.length - 1) && <button type="button" className="rk-button rk-button--primary" onClick={submit}>{editing ? 'Save changes' : 'Create risk'}</button>}
      </>}>
      <ol className="rk-steps" aria-label="Steps">
        {STEPS.map((s, i) => {
          const bad = invalidIn(i).some((k) => shown[k]);
          return (
            <li key={s.key}>
              <button type="button" className={cx('rk-step', i === step && 'is-current', bad && 'has-error', visited.has(i) && !bad && i !== step && 'is-done')} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}>
                <span className="rk-step-num" aria-hidden="true">{bad ? '!' : visited.has(i) && i !== step ? <Check size={12} /> : i + 1}</span>
                {s.label}{bad && <span className="rk-sr-only"> (has errors)</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="rk-wizard-body">
        <div className="rk-wizard-panel">
          <h3 tabIndex={-1}>{S.title}</h3>
          <p className="rk-step-intro">{S.intro}</p>
          {step === 0 && (
            <div className="rk-form-grid">
              {text('title', 'Title', { required: true, placeholder: 'e.g. End-of-life PHP version', wide: true })}
              {select('category', 'Category', riskCategories, { required: true })}
              <Field id="rk-asset" label="Linked asset" hint="Asset Inventory is not part of this prototype, so assets can’t be linked here. In production, linking one sets this risk’s impact from its criticality.">
                <Select id="rk-asset" value="" onChange={() => {}} options={[]} placeholder="— Choose an asset —" describedby="rk-asset-hint" />
              </Field>
              {text('owner', 'Owner', { required: true, placeholder: 'Accountable person or team' })}
              {select('handler', 'Handler', riskHandlers, { placeholder: '— Unassigned —', hint: 'Works the risk day to day.' })}
              {text('description', 'Description', { area: true, placeholder: 'Describe the risk…', wide: true })}
              <More label="More identification details (optional)">
                {text('riskType', 'Risk type')}
                {text('domain', 'Domain')}
                {text('source', 'Source')}
                {text('dateIdentified', 'Date identified', { type: 'date' })}
                {text('department', 'Department')}
                {text('businessUnit', 'Business unit')}
                {select('ownerAccount', 'Owner account', riskHandlers, { placeholder: '— Unassigned —' })}
              </More>
            </div>
          )}
          {step === 1 && (
            <div className="rk-form-grid">
              {range('likelihood', 'Likelihood')}
              {range('impact', 'Impact')}
              <More label="Assessment rationale & control effectiveness (optional)">
                {select('controlEffectiveness', 'Control effectiveness', controlEffectiveness)}
                {text('rationale', 'Assessment rationale', { area: true, wide: true })}
              </More>
            </div>
          )}
          {step === 2 && (
            <div className="rk-form-grid">
              {select('treatment', 'Treatment', riskTreatments.map((t) => t.value), { required: true, placeholder: editing && !f.treatment ? '— Not recorded —' : undefined, hint: riskTreatments.find((t) => t.value === f.treatment)?.hint ?? undefined })}
              {select('status', 'Status', riskStatuses, { required: true })}
              {text('mitigationPlan', 'Mitigation plan', { area: true, wide: true, placeholder: 'What will actually be done.', hint: 'Recommended. On an accepted risk, why nothing is being done is the plan.' })}
              <More label="Treatment target (optional)">
                {select('targetLikelihood', 'Target likelihood', ['1', '2', '3', '4', '5'], { placeholder: '—' })}
                {select('targetImpact', 'Target impact', ['1', '2', '3', '4', '5'], { placeholder: '—' })}
                {text('appetiteThreshold', 'Appetite threshold', { type: 'number', hint: 'Leave blank to use the category’s threshold.' })}
                <div className="rk-field"><span className="rk-field-label">Target score</span><span className="rk-static">{targetScore ?? '—'}</span></div>
              </More>
            </div>
          )}
          {step === 3 && (
            <div className="rk-form-grid">
              {text('reviewDate', 'Review date', { type: 'date' })}
              {text('nextReview', 'Next review', { type: 'date' })}
              {text('targetCompletion', 'Target completion', { type: 'date' })}
              {text('kri', 'Key risk indicator')}
              {text('tags', 'Tags', { hint: 'Separate tags with commas.', wide: true })}
            </div>
          )}
        </div>
        <aside className="rk-live" aria-label="Live risk summary" aria-live="polite">
          <h4>Live risk summary</h4>
          <div className="rk-live-score"><ScoreBadge score={score} /><span className="rk-live-formula">L{live.likelihood} × I{live.impact}</span></div>
          <dl className="rk-live-list">
            <div><dt>Residual</dt><dd>{a.residual}</dd></div>
            <div><dt>Appetite (≤ {a.threshold})</dt><dd><AppetiteBadge result={a} /></dd></div>
            <div><dt>Treatment</dt><dd>{f.treatment || '—'}</dd></div>
            <div><dt>Owner</dt><dd>{f.owner.trim() || '—'}</dd></div>
          </dl>
          <p className="rk-live-note"><Info size={12} aria-hidden="true" />Residual equals inherent until controls are mapped.</p>
          {Object.values(shown).some(Boolean) && Object.keys(errors).some((k) => errors[k] && shown[k]) && (
            <p className="rk-live-errors"><TriangleAlert size={12} aria-hidden="true" />Fix the highlighted fields to continue.</p>
          )}
        </aside>
      </div>
    </RiskModal>
  );
}
