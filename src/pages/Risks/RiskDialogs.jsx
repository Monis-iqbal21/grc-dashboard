import { useMemo, useRef, useState } from 'react';
import { CircleCheck, Download, FileUp, Info, TriangleAlert } from 'lucide-react';
import { importRequiredColumns, riskCategories, riskStatuses, riskTreatments } from '../../data/risksData.js';
import { ConfirmDialog, RiskModal, ScoreBadge } from './RiskUi.jsx';
import { appetiteOf, bandOf, cx, nextRiskId, plural, scoreOf, statusLabel, todayIso } from './riskModel.js';
import { downloadTemplate, parseCsv } from './riskExport.js';

/* ---------- Risk Appetite ---------- */
export function AppetiteDialog({ appetite, risks, onClose, onSave }) {
  const [draft, setDraft] = useState(() => structuredClone(appetite));
  const dirty = JSON.stringify(draft) !== JSON.stringify(appetite);
  const preview = { ...draft };
  const breached = risks.filter((r) => appetiteOf(r, preview).breached);
  const sliders = [{ key: 'global', label: 'Global (all categories)', value: draft.global }, ...riskCategories.map((c) => ({ key: c, label: c, value: draft.categories[c] }))];
  const setValue = (key, v) => setDraft((d) => (key === 'global' ? { ...d, global: v } : { ...d, categories: { ...d.categories, [key]: v } }));

  return (
    <RiskModal title="Risk Appetite Settings" size="md" onClose={onClose}
      description="Risk Appetite is the maximum residual risk score your organisation is willing to carry. When a risk’s residual score exceeds this line it is marked BREACHED and requires an Accept or Treat decision."
      footer={<>
        <button type="button" className="rk-button" onClick={onClose}>Close</button>
        <button type="button" className="rk-button rk-button--primary" disabled={!dirty} onClick={() => onSave(draft)}>Save thresholds</button>
      </>}>
      <p className="rk-callout rk-callout--info"><Info size={14} aria-hidden="true" /><span>The global threshold applies to all categories unless overridden below. In this prototype a category value is treated as an override.</span></p>
      <ul className="rk-sliders">
        {sliders.map((s) => {
          const id = `appetite-${s.key.replace(/\s+/g, '-').toLowerCase()}`;
          const band = bandOf(s.value);
          return (
            <li key={s.key} className={cx('rk-slider', s.key === 'global' && 'is-global')}>
              <div className="rk-slider-head">
                <label htmlFor={id}>{s.label}</label>
                <output htmlFor={id} className={cx('rk-score', `rk-score--${(band ?? 'unverified').toLowerCase()}`, 'rk-score--compact')}><strong>{s.value}</strong><span>{band ?? 'Unverified band'}</span></output>
              </div>
              <input id={id} type="range" min={1} max={25} step={1} value={s.value} aria-valuetext={`${s.value}${band ? `, ${band}` : ''}`} onChange={(e) => setValue(s.key, Number(e.target.value))} />
              <div className="rk-slider-scale" aria-hidden="true"><span>1 Low</span><span>8 Medium</span><span>15 High</span><span>20 Critical</span></div>
            </li>
          );
        })}
      </ul>
      <p className={cx('rk-callout', breached.length ? 'rk-callout--warn' : 'rk-callout--ok')} role="status">
        {breached.length ? <TriangleAlert size={14} aria-hidden="true" /> : <CircleCheck size={14} aria-hidden="true" />}
        <span>With these thresholds {breached.length ? `${plural(breached.length, 'risk')} would be above appetite: ${breached.map((r) => `${r.id} (residual ${appetiteOf(r, preview).residual} vs ${appetiteOf(r, preview).threshold})`).join(', ')}.` : 'every risk is within appetite.'}</span>
      </p>
      <p className="rk-local-hint"><Info size={13} aria-hidden="true" />Prototype only: thresholds change local demo data and reset on refresh.</p>
    </RiskModal>
  );
}

/* ---------- Import CSV (local preview, nothing leaves the browser) ---------- */
function validateRows(rows, existing) {
  if (!rows.length) return { fatal: 'The file is empty.' };
  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  const missing = importRequiredColumns.filter((c) => !header.includes(c));
  if (missing.length) return { fatal: `Missing required column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.` };
  const idx = (c) => header.indexOf(c);
  const pick = (r, c) => (idx(c) >= 0 ? (r[idx(c)] ?? '').trim() : '');
  const ci = (list, v) => list.find((x) => x.toLowerCase() === v.toLowerCase());
  let nextNum = Number(nextRiskId(existing).slice(2));
  const out = rows.slice(1).map((r, i) => {
    const errors = [];
    const title = pick(r, 'title'); const owner = pick(r, 'owner');
    const category = ci(riskCategories, pick(r, 'category'));
    const treatment = ci(riskTreatments.map((t) => t.value), pick(r, 'treatment'));
    const status = ci(riskStatuses, pick(r, 'status'));
    const L = pick(r, 'likelihood'); const I = pick(r, 'impact');
    const whole = (v) => /^[1-5]$/.test(v);
    if (!title) errors.push('title is empty');
    if (!owner) errors.push('owner is empty');
    if (!category) errors.push(`category “${pick(r, 'category')}” is not one of ${riskCategories.join(', ')}`);
    if (!whole(L)) errors.push(`likelihood “${L}” must be a whole number from 1 to 5`);
    if (!whole(I)) errors.push(`impact “${I}” must be a whole number from 1 to 5`);
    if (!treatment) errors.push(`treatment “${pick(r, 'treatment')}” is not Accept, Mitigate, Transfer or Avoid`);
    if (!status) errors.push(`status “${pick(r, 'status')}” is not ${riskStatuses.join(', ')}`);
    const risk = errors.length ? null : {
      id: `R-${String(nextNum++).padStart(3, '0')}`, title, owner, category, treatment, status,
      likelihood: Number(L), impact: Number(I), description: pick(r, 'description') || null,
      department: pick(r, 'department') || null, businessUnit: pick(r, 'business_unit') || null,
      riskType: pick(r, 'risk_type') || null, domain: pick(r, 'domain') || null, source: pick(r, 'source') || null,
      reviewDate: pick(r, 'review_date') || null, tags: pick(r, 'tags') ? pick(r, 'tags').split(/[;|]/).map((t) => t.trim()).filter(Boolean) : [],
      handler: null, ownerAccount: null, dateIdentified: null, asset: null, linkedVendors: null, controlEffectiveness: null, rationale: null,
      mitigationPlan: null, targetLikelihood: null, targetImpact: null, appetiteThreshold: null, nextReview: null, targetCompletion: null, kri: null,
      raisedFromIncident: null, controls: [], incidents: [], evidence: [], comments: [],
      createdBy: 'Demo Admin (local)', createdAt: todayIso(), updatedAt: null, productionPath: null, history: { verified: false, events: [] },
    };
    return { line: i + 2, title: title || '—', errors, risk };
  });
  return { rows: out, valid: out.filter((r) => r.risk).map((r) => r.risk) };
}

export function ImportDialog({ risks, onClose, onImport }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const input = useRef(null);
  const read = (f) => {
    if (!f) return;
    setFile(f.name);
    const reader = new FileReader();
    reader.onload = () => setResult(validateRows(parseCsv(String(reader.result)), risks));
    reader.readAsText(f);
  };
  const valid = result?.valid ?? [];
  const rejected = result?.rows?.filter((r) => r.errors.length) ?? [];

  return (
    <>
      <RiskModal title="Import risks from CSV" size="lg" onClose={onClose}
        description="Upload a CSV with one risk per row. It must carry the columns the New Risk form requires — title, category, owner, likelihood, impact, treatment and status — in any order. Likelihood and impact must be whole numbers from 1 to 5. Nothing is written until you have seen what was read."
        footer={<>
          <button type="button" className="rk-button rk-button--ghost rk-foot-start" onClick={() => downloadTemplate()}><Download size={15} aria-hidden="true" />Download template</button>
          <button type="button" className="rk-button" onClick={onClose}>Cancel</button>
          <button type="button" className="rk-button rk-button--primary" disabled={!valid.length} onClick={() => setConfirm(true)}>{valid.length ? `Import ${plural(valid.length, 'risk')}` : 'Import'}</button>
        </>}>
        <div className="rk-drop">
          <FileUp size={20} aria-hidden="true" />
          <div>
            <strong>{file ? file : 'Choose a CSV file'}</strong>
            <span>Read in this browser only. The file is never uploaded.</span>
          </div>
          <button type="button" className="rk-button" onClick={() => input.current?.click()} data-autofocus>{file ? 'Choose another file' : 'Choose CSV file'}</button>
          <input ref={input} type="file" accept=".csv,text/csv" className="rk-sr-only" tabIndex={-1} aria-label="CSV file to import" onChange={(e) => read(e.target.files?.[0])} />
        </div>
        {result?.fatal && <p className="rk-callout rk-callout--danger" role="alert"><TriangleAlert size={14} aria-hidden="true" /><span>{result.fatal}</span></p>}
        {result?.rows && (
          <>
            <p className="rk-import-summary" role="status"><strong>{plural(valid.length, 'row')}</strong> ready, <strong>{rejected.length}</strong> refused.</p>
            <div className="rk-table-wrap rk-import-table">
              <table className="rk-table">
                <caption className="rk-sr-only">Import preview</caption>
                <thead><tr><th scope="col">Line</th><th scope="col">Title</th><th scope="col">Score</th><th scope="col">Result</th></tr></thead>
                <tbody>
                  {result.rows.map((r) => (
                    <tr key={r.line} className={cx(r.errors.length && 'is-rejected')}>
                      <td data-label="Line">{r.line}</td>
                      <td data-label="Title">{r.title}</td>
                      <td data-label="Score">{r.risk ? <ScoreBadge score={scoreOf(r.risk)} compact /> : '—'}</td>
                      <td data-label="Result">{r.errors.length ? <span className="rk-field-error">{r.errors.join('; ')}</span> : <span className="rk-ok"><CircleCheck size={13} aria-hidden="true" />Will be added as {r.risk.id}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p className="rk-local-hint"><Info size={13} aria-hidden="true" />Prototype only: imported rows are added to the local demo register and disappear on refresh.</p>
      </RiskModal>
      {confirm && (
        <ConfirmDialog title={`Import ${plural(valid.length, 'risk')}?`} confirmLabel="Import" onClose={() => setConfirm(false)} onConfirm={() => onImport(valid)}>
          <p>{valid.map((r) => r.id).join(', ')} will be added to the register. {rejected.length ? `${plural(rejected.length, 'refused row')} will be skipped.` : ''}</p>
        </ConfirmDialog>
      )}
    </>
  );
}

/* ---------- Row action confirmations ---------- */
export function RiskActionDialog({ action, risk, appetite, onClose, onConfirm }) {
  const a = useMemo(() => appetiteOf(risk, appetite), [risk, appetite]);
  if (action === 'delete') {
    return (
      <ConfirmDialog title={`Delete ${risk.id}?`} confirmLabel="Delete risk" tone="danger" onClose={onClose} onConfirm={onConfirm}
        ackLabel={`I understand ${risk.id} and its history will be removed from the register.`}>
        <p><strong>{risk.title}</strong> will be removed from the register and the Priority Feed. Production records deletion as permanent.</p>
      </ConfirmDialog>
    );
  }
  if (action === 'close') {
    return (
      <ConfirmDialog title={`Close ${risk.id}?`} confirmLabel="Close risk" onClose={onClose} onConfirm={onConfirm}>
        <p>The status changes from <strong>{statusLabel(risk.status)}</strong> to <strong>CLOSED</strong>.{a.breached ? ` It is currently above appetite by ${a.over}; closing does not change its score.` : ''}</p>
      </ConfirmDialog>
    );
  }
  return (
    <ConfirmDialog title={`Reopen ${risk.id}?`} confirmLabel="Reopen risk" onClose={onClose} onConfirm={onConfirm}>
      <p>Reopening <strong>withdraws the {risk.status === 'Accepted' ? 'acceptance' : 'closure'}</strong>. The status changes to <strong>REOPENED</strong> and the risk {risk.status === 'Accepted' ? 'returns to the Priority Feed' : 'stays in the Priority Feed'}.</p>
    </ConfirmDialog>
  );
}
