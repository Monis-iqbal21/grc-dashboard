import { useId, useRef, useState } from 'react';
import { ChevronDown, Download, FileUp, Info, TriangleAlert, X } from 'lucide-react';
import { ConfirmDialog, Field, RiskModal } from '../Risks/RiskUi.jsx';
import { criticalities, exportColumns, exposures, importColumns, inventoryAssets, severities, statuses } from '../../data/vulnerabilitiesData.js';
import { assetOf, cx, dueOf, nextRef, plural, priorityOf, severityLabel, todayIso } from './vulnModel.js';
import { findingFields, searchExamples } from './vulnSearch.js';
import { downloadTemplate, parseCsv } from './vulnExport.js';
import { PriorityValue } from './VulnUi.jsx';

const LocalHint = () => <p className="rk-local-hint"><Info size={13} aria-hidden="true" />Prototype only: this changes local demo data, never production.</p>;

function Select({ id, value, onChange, children, invalid, describedBy }) {
  return (
    <span className="rk-select">
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={invalid ? 'true' : undefined} aria-describedby={describedBy}>{children}</select>
      <ChevronDown size={14} aria-hidden="true" />
    </span>
  );
}

const describe = (id, hint, error) => [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;

/* ---------------- New / Edit finding ---------------- */
const blank = {
  title: '', severity: '', cvss: '', cve: '', cvssVector: '', description: '', kev: false, epss: '', asset: '', exposure: 'unknown',
  assetCriticality: '', ip: '', port: '', service: '', businessUnit: '', status: 'open', falsePositiveReason: '', assignedTo: '',
  assigneeEmail: '', firstSeen: '', lastSeen: '', dueManual: '', remediationNotes: '', tags: [], findingId: '', scannerId: '',
};
const EDIT_STATUSES = ['false_positive', 'in_progress', 'open', 'pending_retest', 'remediated', 'risk_accepted'];

export function FindingForm({ finding, findings, policy, onClose, onSave }) {
  const uid = useId();
  const editing = Boolean(finding);
  const [form, setForm] = useState(() => (editing ? {
    ...blank, ...finding, cvss: finding.cvss ?? '', epss: finding.epss ?? '', assetCriticality: finding.assetCriticality ?? '',
    dueManual: finding.dueManual ?? dueOf(finding, policy) ?? '', tags: [...finding.tags],
  } : blank));
  const [errors, setErrors] = useState({});
  const [tagDraft, setTagDraft] = useState('');
  const bodyRef = useRef(null);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const id = (k) => `${uid}-${k}`;

  const asset = assetOf(form);
  const assetHint = !form.asset.trim() ? 'Start typing to match the asset inventory.'
    : asset ? `Matched ${asset.ref ?? asset.name} in the inventory.` : 'Not in the asset inventory — set the criticality below so the priority score has an input.';
  const critHint = form.assetCriticality ? `Scoring as ${form.assetCriticality}.`
    : asset?.criticality ? `Scoring as ${asset.criticality}, from the asset ${asset.ref}.` : 'Unset scores as unclassified, which is neutral rather than low.';
  const preview = priorityOf({ ...form, epss: form.epss === '' ? null : Number(form.epss), assetCriticality: form.assetCriticality || null });
  const policyDue = form.severity && form.firstSeen ? dueOf({ severity: form.severity, firstSeen: form.firstSeen }, policy) : null;

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Give the finding a title.';
    if (!form.severity) e.severity = 'Choose a severity. It sets the deadline and the priority score.';
    if (!form.asset.trim()) e.asset = 'Name the affected asset.';
    if (form.cvss !== '' && (Number.isNaN(+form.cvss) || +form.cvss < 0 || +form.cvss > 10)) e.cvss = 'CVSS is a number from 0.0 to 10.0.';
    if (form.epss !== '' && (Number.isNaN(+form.epss) || +form.epss < 0 || +form.epss > 1)) e.epss = 'EPSS is a probability from 0.00 to 1.00 (97% is 0.97).';
    if (form.assigneeEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.assigneeEmail)) e.assigneeEmail = 'Enter an email like name@example.com.';
    if (form.status === 'false_positive' && !form.falsePositiveReason.trim()) e.falsePositiveReason = 'Explain why this is not a real finding.';
    return e;
  };

  const submit = (event) => {
    event.preventDefault();
    const e = validate();
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) { bodyRef.current?.querySelector(`#${CSS.escape(id(first))}`)?.focus(); return; }
    const out = {
      ...form, title: form.title.trim(), asset: form.asset.trim(), cvss: form.cvss === '' ? null : Number(form.cvss), epss: form.epss === '' ? null : Number(form.epss),
      assetCriticality: form.assetCriticality || null,
      dueManual: editing ? (form.dueManual && form.dueManual !== dueOf({ ...finding, dueManual: null }, policy) ? form.dueManual : null) : form.dueManual || null,
      firstSeen: form.firstSeen || todayIso(), lastSeen: form.lastSeen || form.firstSeen || todayIso(),
    };
    if (!editing) Object.assign(out, { ref: nextRef(findings), source: 'manual', reportedAs: '', task: null, exception: null, risk: null, remediatedAt: null });
    onSave(out);
  };

  const addTag = () => { const t = tagDraft.trim(); if (t && !form.tags.includes(t)) set('tags')([...form.tags, t]); setTagDraft(''); };
  const errCount = Object.keys(errors).length;
  const exposureHint = exposures.find((x) => x.value === form.exposure)?.hint;

  return (
    <RiskModal className="vn-modal" title={editing ? `Edit ${finding.ref}` : 'New vulnerability'} size="lg" onClose={onClose}
      description={editing ? finding.title : 'Record a finding by hand. Fields marked * are required.'}
      footer={<>
        <span className="rk-foot-note">{errCount ? <span className="rk-field-error" role="alert"><TriangleAlert size={12} aria-hidden="true" />{plural(errCount, 'field')} need attention.</span> : 'Prototype only: saved to local demo data.'}</span>
        <button type="button" className="rk-button" onClick={onClose}>Cancel</button>
        <button type="submit" form={id('form')} className="rk-button rk-button--primary">{editing ? 'Save changes' : 'Create'}</button>
      </>}>
      <form id={id('form')} ref={bodyRef} className="vn-form" onSubmit={submit} noValidate>
        <div className="vn-form-main">
          <fieldset className="vn-fieldset">
            <legend>What was found</legend>
            <div className="rk-form-grid">
              <Field id={id('title')} label="Title" required error={errors.title} className="is-wide">
                <input id={id('title')} value={form.title} onChange={(e) => set('title')(e.target.value)} placeholder="Apache Log4j remote code execution" aria-required="true" aria-invalid={errors.title ? 'true' : undefined} aria-describedby={describe(id('title'), null, errors.title)} />
              </Field>
              <Field id={id('severity')} label="Severity" required hint="Sets the remediation deadline and the priority score." error={errors.severity}>
                <Select id={id('severity')} value={form.severity} onChange={set('severity')} invalid={errors.severity} describedBy={describe(id('severity'), true, errors.severity)}>
                  <option value="">— Choose —</option>{severities.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </Select>
              </Field>
              <Field id={id('cvss')} label="CVSS" error={errors.cvss}>
                <input id={id('cvss')} type="number" min="0" max="10" step="0.1" inputMode="decimal" value={form.cvss} onChange={(e) => set('cvss')(e.target.value)} placeholder="0.0 – 10.0" aria-invalid={errors.cvss ? 'true' : undefined} aria-describedby={describe(id('cvss'), null, errors.cvss)} />
              </Field>
              <Field id={id('cve')} label="CVE" hint="Separate several with semicolons.">
                <input id={id('cve')} className="vn-mono-input" value={form.cve} onChange={(e) => set('cve')(e.target.value)} placeholder="CVE-2021-44228; CVE-2021-45046" aria-describedby={`${id('cve')}-hint`} />
              </Field>
              <Field id={id('vector')} label="CVSS vector" hint="The score says how bad; the vector says why.">
                <input id={id('vector')} className="vn-mono-input" value={form.cvssVector} onChange={(e) => set('cvssVector')(e.target.value)} placeholder="CVSS:3.1/AV:N/AC:L/…" aria-describedby={`${id('vector')}-hint`} />
              </Field>
              <Field id={id('desc')} label="Description" className="is-wide">
                <textarea id={id('desc')} rows={3} value={form.description} onChange={(e) => set('description')(e.target.value)} />
              </Field>
            </div>
          </fieldset>

          <fieldset className="vn-fieldset">
            <legend>Is anybody exploiting it</legend>
            <p className="vn-fieldset-intro">Different from how bad it would be — and the strongest prioritisation signal there is: it lifts a finding above theoretical criticals.</p>
            <div className="rk-form-grid">
              <label className="rk-check is-wide"><input type="checkbox" checked={form.kev} onChange={(e) => set('kev')(e.target.checked)} /><span>On CISA&apos;s Known Exploited Vulnerabilities list (KEV)</span></label>
              <Field id={id('epss')} label="EPSS" hint="Probability of exploitation in the next 30 days. 97% is 0.97." error={errors.epss}>
                <input id={id('epss')} type="number" min="0" max="1" step="0.01" inputMode="decimal" value={form.epss} onChange={(e) => set('epss')(e.target.value)} placeholder="0.00 – 1.00" aria-invalid={errors.epss ? 'true' : undefined} aria-describedby={describe(id('epss'), true, errors.epss)} />
              </Field>
            </div>
          </fieldset>

          <fieldset className="vn-fieldset">
            <legend>Where it is</legend>
            <div className="rk-form-grid">
              <Field id={id('asset')} label="Asset" required hint={assetHint} error={errors.asset} className="is-wide">
                <input id={id('asset')} list={id('assets')} value={form.asset} onChange={(e) => set('asset')(e.target.value)} placeholder="host / asset name" aria-required="true" aria-invalid={errors.asset ? 'true' : undefined} aria-describedby={describe(id('asset'), true, errors.asset)} autoComplete="off" />
                <datalist id={id('assets')}>{inventoryAssets.map((a) => <option key={a.name} value={a.name} />)}</datalist>
              </Field>
              <Field id={id('exposure')} label="Exposure" hint={exposureHint}>
                <Select id={id('exposure')} value={form.exposure} onChange={set('exposure')} describedBy={`${id('exposure')}-hint`}>
                  {exposures.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
                </Select>
              </Field>
              <Field id={id('crit')} label="Asset criticality" hint={critHint}>
                <Select id={id('crit')} value={form.assetCriticality} onChange={set('assetCriticality')} describedBy={`${id('crit')}-hint`}>
                  <option value="">— Not set —</option>{criticalities.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </Select>
              </Field>
              <Field id={id('ip')} label="IP address" hint="The address this finding was seen on.">
                <input id={id('ip')} className="vn-mono-input" value={form.ip} onChange={(e) => set('ip')(e.target.value)} placeholder="203.0.113.42" aria-describedby={`${id('ip')}-hint`} />
              </Field>
              <Field id={id('port')} label="Port" hint="Part of the deduplication key.">
                <input id={id('port')} className="vn-mono-input" value={form.port} onChange={(e) => set('port')(e.target.value)} placeholder="443" aria-describedby={`${id('port')}-hint`} />
              </Field>
              <Field id={id('service')} label="Service">
                <input id={id('service')} value={form.service} onChange={(e) => set('service')(e.target.value)} placeholder="https" />
              </Field>
              <Field id={id('bu')} label="Business unit">
                <input id={id('bu')} value={form.businessUnit} onChange={(e) => set('businessUnit')(e.target.value)} placeholder="E-Commerce" />
              </Field>
            </div>
          </fieldset>

          <fieldset className="vn-fieldset">
            <legend>Who owns it, and by when</legend>
            <div className="rk-form-grid">
              <Field id={id('status')} label="Status">
                <Select id={id('status')} value={form.status} onChange={set('status')}>
                  {(editing ? statuses.filter((s) => EDIT_STATUSES.includes(s.value) || s.value === form.status) : statuses).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </Select>
              </Field>
              {form.status === 'false_positive' && (
                <Field id={id('falsePositiveReason')} label="Why this is not a real finding" required hint="Without it the finding leaves every count with nothing behind it." error={errors.falsePositiveReason} className="is-wide">
                  <textarea id={id('falsePositiveReason')} rows={2} value={form.falsePositiveReason} onChange={(e) => set('falsePositiveReason')(e.target.value)} aria-required="true" aria-invalid={errors.falsePositiveReason ? 'true' : undefined} aria-describedby={describe(id('falsePositiveReason'), true, errors.falsePositiveReason)} />
                </Field>
              )}
              <Field id={id('assignee')} label="Assigned to" hint="Pick a colleague to fill the address in.">
                <input id={id('assignee')} value={form.assignedTo} onChange={(e) => set('assignedTo')(e.target.value)} aria-describedby={`${id('assignee')}-hint`} />
              </Field>
              <Field id={id('assigneeEmail')} label="Assignee email" error={errors.assigneeEmail}>
                <input id={id('assigneeEmail')} type="email" value={form.assigneeEmail} onChange={(e) => set('assigneeEmail')(e.target.value)} aria-invalid={errors.assigneeEmail ? 'true' : undefined} aria-describedby={describe(id('assigneeEmail'), null, errors.assigneeEmail)} />
              </Field>
              <Field id={id('first')} label="First seen" hint="The SLA clock starts here.">
                <input id={id('first')} type="date" value={form.firstSeen} onChange={(e) => set('firstSeen')(e.target.value)} aria-describedby={`${id('first')}-hint`} />
              </Field>
              <Field id={id('last')} label="Last seen">
                <input id={id('last')} type="date" value={form.lastSeen} onChange={(e) => set('lastSeen')(e.target.value)} />
              </Field>
              <Field id={id('due')} label="Due date" hint={editing ? 'From the SLA policy. Editing it makes it yours.' : `Left blank, the SLA policy sets it${policyDue ? ` (${policyDue})` : ''}.`}>
                <input id={id('due')} type="date" value={form.dueManual} onChange={(e) => set('dueManual')(e.target.value)} aria-describedby={`${id('due')}-hint`} />
              </Field>
              <Field id={id('notes')} label="Remediation notes" className="is-wide">
                <textarea id={id('notes')} rows={2} value={form.remediationNotes} onChange={(e) => set('remediationNotes')(e.target.value)} />
              </Field>
              <Field id={id('tags')} label="Tags" hint="Pick from your organisation’s tags, or type a new one." className="is-wide">
                <div className="vn-tags">
                  {form.tags.map((t) => <span key={t} className="vn-tag">{t}<button type="button" aria-label={`Remove tag ${t}`} onClick={() => set('tags')(form.tags.filter((x) => x !== t))}><X size={12} aria-hidden="true" /></button></span>)}
                  <input id={id('tags')} value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); } }} onBlur={addTag} placeholder="Add a tag…" aria-describedby={`${id('tags')}-hint`} />
                </div>
              </Field>
            </div>
          </fieldset>

          <fieldset className="vn-fieldset">
            <legend>Scanner references</legend>
            <p className="vn-fieldset-intro">Optional, and what keeps a re-import from duplicating this finding.</p>
            <div className="rk-form-grid">
              <Field id={id('fid')} label="Finding ID" hint="Your own unique id for this finding. The upsert key.">
                <input id={id('fid')} className="vn-mono-input" value={form.findingId} onChange={(e) => set('findingId')(e.target.value)} placeholder="FND-10231" aria-describedby={`${id('fid')}-hint`} />
              </Field>
              <Field id={id('sid')} label="Scanner ID" hint="The plugin or QID — it names the check, not this finding.">
                <input id={id('sid')} className="vn-mono-input" value={form.scannerId} onChange={(e) => set('scannerId')(e.target.value)} placeholder="PLUGIN-155999" aria-describedby={`${id('sid')}-hint`} />
              </Field>
            </div>
          </fieldset>
        </div>
        <aside className="vn-form-aside" aria-label="Priority preview">
          <h3>Priority preview</h3>
          <PriorityValue priority={preview} large />
          <ol className="vn-mini-chain">
            {preview.steps.map((s) => <li key={s.key}><span>{s.label}</span><strong>{s.factor == null ? 'unverified' : s.kind === 'base' ? s.factor : `×${s.factor}`}</strong></li>)}
          </ol>
          <p className="rk-live-note">{preview.verified ? 'Uses the weights production showed.' : 'A factor uses a value production never showed, so the score is not guessed.'}</p>
          {policyDue && <p className="rk-live-note">SLA due {policyDue} ({severityLabel(form.severity)} window).</p>}
        </aside>
      </form>
    </RiskModal>
  );
}

/* ---------------- Import ---------------- */
const headerKey = {
  'finding id': 'findingId', title: 'title', severity: 'severity', asset: 'asset', 'asset criticality': 'assetCriticality', status: 'status', exposure: 'exposure',
  cve: 'cve', cvss: 'cvss', 'cvss vector': 'cvssVector', kev: 'kev', epss: 'epss', 'ip address': 'ip', port: 'port', service: 'service', 'scanner id': 'scannerId',
  'assigned to': 'assignedTo', 'assignee email': 'assigneeEmail', 'first seen': 'firstSeen', 'last seen': 'lastSeen', 'due date': 'dueManual', tags: 'tags',
  'business unit': 'businessUnit', description: 'description', 'remediation notes': 'remediationNotes', 'false-positive reason': 'falsePositiveReason',
};

export function ImportDialog({ findings, onClose, onImport }) {
  const uid = useId();
  const [source, setSource] = useState('csv');
  const [file, setFile] = useState(null);
  const [showColumns, setShowColumns] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const fileRef = useRef(null);

  const check = async () => {
    if (!file) { setError('Choose a file first.'); fileRef.current?.focus(); return; }
    setError('');
    const rows = parseCsv(await file.text());
    if (rows.length < 2) { setError('The file has no rows under its header.'); return; }
    const head = rows[0].map((h) => headerKey[h.trim().toLowerCase()]);
    let nextNum = Number(nextRef(findings).slice(4));
    const parsed = rows.slice(1).map((r, index) => {
      const o = {}; head.forEach((k, i) => { if (k) o[k] = (r[i] ?? '').trim(); });
      const reasons = [];
      const severity = (o.severity ?? '').toLowerCase();
      if (!o.title) reasons.push('No title');
      if (!o.asset) reasons.push('No asset');
      if (!severity) reasons.push(o.cvss ? 'Blank severity: production derives it from CVSS, which the prototype does not reproduce' : 'No severity and no CVSS');
      else if (!severities.some((s) => s.value === severity)) reasons.push(`Unknown severity “${o.severity}”`);
      if ((o.status ?? '').toLowerCase() === 'false_positive' && !o.falsePositiveReason) reasons.push('False positive without a reason');
      const match = o.findingId && findings.find((f) => f.findingId && f.findingId === o.findingId);
      return { line: index + 2, o, severity, reasons, match };
    });
    setPreview(parsed.map((p) => ({ ...p, ref: p.match ? p.match.ref : p.reasons.length ? null : `VUL-${String(nextNum++).padStart(3, '0')}` })));
  };

  const ok = preview?.filter((p) => !p.reasons.length) ?? [];
  const apply = () => {
    const toRow = (p) => ({
      ref: p.ref, title: p.o.title, severity: p.severity, cvss: p.o.cvss ? Number(p.o.cvss) : null, cve: p.o.cve ?? '', cvssVector: p.o.cvssVector ?? '',
      description: p.o.description ?? '', kev: /^(yes|true)$/i.test(p.o.kev ?? ''), epss: p.o.epss ? Number(p.o.epss) : null, asset: p.o.asset,
      exposure: (p.o.exposure ?? 'unknown').toLowerCase(), assetCriticality: p.o.assetCriticality?.toLowerCase() || null, ip: p.o.ip ?? '', port: p.o.port ?? '',
      service: p.o.service ?? '', businessUnit: p.o.businessUnit ?? '', status: (p.o.status || 'open').toLowerCase(), falsePositiveReason: p.o.falsePositiveReason ?? '',
      assignedTo: p.o.assignedTo ?? '', assigneeEmail: p.o.assigneeEmail ?? '', firstSeen: p.o.firstSeen || todayIso(), lastSeen: p.o.lastSeen || p.o.firstSeen || todayIso(),
      dueManual: p.o.dueManual || null, remediationNotes: p.o.remediationNotes ?? '', tags: (p.o.tags ?? '').split(';').map((t) => t.trim()).filter(Boolean),
      findingId: p.o.findingId ?? '', scannerId: p.o.scannerId ?? '', source, reportedAs: '', task: null, exception: null, risk: null, remediatedAt: null,
    });
    onImport(ok.filter((p) => !p.match).map(toRow), ok.filter((p) => p.match).map((p) => [p.match.id, toRow(p)]));
  };

  return (
    <RiskModal className="vn-modal" title="Import findings" size="lg" onClose={onClose}
      footer={<>
        <button type="button" className="rk-button rk-button--ghost rk-foot-start" onClick={() => downloadTemplate()}><Download size={15} aria-hidden="true" />Download template</button>
        <button type="button" className="rk-button rk-button--ghost" aria-expanded={showColumns} aria-controls={`${uid}-cols`} onClick={() => setShowColumns((v) => !v)}>{showColumns ? 'Hide columns' : 'All columns'}</button>
        <button type="button" className="rk-button" onClick={onClose}>Cancel</button>
        {preview ? <button type="button" className="rk-button rk-button--primary" disabled={!ok.length} onClick={apply}>Import {plural(ok.length, 'finding')}</button>
          : <button type="button" className="rk-button rk-button--primary" onClick={check}>Check file</button>}
      </>}>
      <div className="rk-prose">
        <p>Upload a scanner export (Tenable, Qualys, Rapid7) or a generic CSV. The file needs a <strong>Title</strong>, <strong>Severity</strong> and <strong>Asset</strong> column — the same three the Add Vulnerability form asks for. Columns are matched by name in any order, and any others the file carries are read where we have a field for them and ignored where we do not.</p>
        <p>Give each row a <strong>Finding ID</strong> and re-importing the same scan updates those findings instead of duplicating them. Every row needs the answers the form needs: a title, an asset, and a severity — a blank severity is derived from CVSS when the row has a score, and a row with neither is skipped. A false positive needs its <strong>False-positive reason</strong>. Skipped rows are listed in the preview with the reason.</p>
      </div>
      <div className="vn-import-row">
        <Field id={`${uid}-source`} label="Source">
          <Select id={`${uid}-source`} value={source} onChange={setSource}>
            <option value="csv">Generic CSV</option><option value="tenable">Tenable</option><option value="qualys">Qualys</option><option value="rapid7">Rapid7</option>
          </Select>
        </Field>
        <Field id={`${uid}-file`} label="Scanner file (.csv)" error={error}>
          <label className={cx('vn-file', error && 'has-error')}>
            <FileUp size={16} aria-hidden="true" />
            <span>{file ? file.name : 'Choose a CSV file'}</span>
            <input ref={fileRef} id={`${uid}-file`} type="file" accept=".csv,text/csv" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${uid}-file-error` : undefined} onChange={(e) => { setFile(e.target.files?.[0] ?? null); setPreview(null); setError(''); }} />
          </label>
        </Field>
      </div>
      {error && <p className="rk-sr-only" role="alert">{error}</p>}
      {preview && (
        <div className="vn-scroll-x" tabIndex={0} role="region" aria-label="Import preview">
          <table className="vn-mini-table">
            <caption className="rk-sr-only">Rows found in {file?.name}</caption>
            <thead><tr><th scope="col">Row</th><th scope="col">Title</th><th scope="col">Result</th></tr></thead>
            <tbody>{preview.map((p) => (
              <tr key={p.line} className={cx(p.reasons.length && 'is-skipped')}>
                <td>{p.line}</td><td>{p.o.title || '—'}</td>
                <td>{p.reasons.length ? <span className="vn-skip"><TriangleAlert size={12} aria-hidden="true" />Skipped: {p.reasons.join('; ')}</span> : p.match ? `Updates ${p.ref}` : `New ${p.ref}`}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {showColumns && (
        <div id={`${uid}-cols`} className="vn-scroll-x" tabIndex={0} role="region" aria-label="Import columns">
          <table className="vn-mini-table">
            <caption className="rk-sr-only">Columns the import reads</caption>
            <thead><tr><th scope="col">Column</th><th scope="col">Required</th><th scope="col">Accepts</th></tr></thead>
            <tbody>{importColumns.map(([name, req, accepts]) => <tr key={name}><th scope="row">{name}</th><td>{req ? <strong className="vn-req">Yes</strong> : 'No'}</td><td>{accepts}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      <LocalHint />
    </RiskModal>
  );
}

/* ---------------- Help ---------------- */
export function HelpDialog({ onClose, onUse }) {
  return (
    <RiskModal className="vn-modal" title="How to search" size="lg" onClose={onClose} footer={<button type="button" className="rk-button" onClick={onClose}>Close</button>}>
      <div className="rk-prose">
        <p>A search is a <strong>field</strong>, a <strong>symbol</strong> and a <strong>value</strong> — <code>criticality = &quot;critical&quot;</code>. Text goes in quotes, as it would in a database query; numbers and dates do not (<code>impact &gt;= 4</code>, <code>review_date overdue</code>). Type a word on its own to search names and descriptions instead. Picking more than one value in a filter writes <code>in ( … )</code>, which matches any of them. Every search stays inside your organisation automatically.</p>
      </div>
      <section aria-labelledby="vn-help-try"><h3 className="rk-h3" id="vn-help-try">Vulnerabilities — try one</h3>
        <ul className="rk-chips">{searchExamples.map((ex) => <li key={ex}><button type="button" className="rk-chip-button" onClick={() => onUse(ex)}><code>{ex}</code></button></li>)}</ul>
      </section>
      <div className="vn-help-grid">
        <section aria-labelledby="vn-help-sym"><h3 className="rk-h3" id="vn-help-sym">Symbols</h3>
          <dl className="vn-deflist">
            {[[':', 'contains (partial text)', 'owner : "khan"'], ['=', 'equals exactly', 'status = "OPEN"'], ['!=', 'is not', 'status != "CLOSED"'], ['in ( … )', 'is any of these (an OR)', 'severity in ("CRITICAL", "HIGH")'], ['> >= < <=', 'greater / less than', 'impact >= 4'], ['between a..b', 'in a range', 'impact between 3..5'], ['has', 'list contains', 'tags has "PCI"'], ['is empty / is set', 'blank / not blank', 'review_date is empty']].map(([s, m, ex]) => (
              <div key={s}><dt><code>{s}</code></dt><dd>{m}<span><code>{ex}</code></span></dd></div>
            ))}
          </dl>
        </section>
        <section aria-labelledby="vn-help-dates"><h3 className="rk-h3" id="vn-help-dates">Dates</h3>
          <dl className="vn-deflist">
            {[['overdue', 'A due or review date already in the past'], ['today / yesterday', 'Dated today / yesterday'], ['last 30d / last 3m', 'Within the last 30 days / 3 months'], ['next 7d', 'Coming up in the next 7 days'], ['this_week / this_month / this_quarter / this_year', 'In the current period'], ['expiring 30', 'Expiring within the next 30 days']].map(([s, m]) => (
              <div key={s}><dt><code>{s}</code></dt><dd>{m}</dd></div>
            ))}
          </dl>
          <h3 className="rk-h3">Combining</h3>
          <dl className="vn-deflist">
            {[['category = "cyber" and status = "OPEN"', 'Both must be true'], ['severity = "CRITICAL" or severity = "HIGH"', 'Either one'], ['not status = "CLOSED"', 'Everything except closed'], ['(status = "OPEN" or status = "MITIGATING") and impact >= 4', "Brackets group the 'or'"]].map(([s, m]) => (
              <div key={s}><dt><code>{s}</code></dt><dd>{m}</dd></div>
            ))}
          </dl>
        </section>
      </div>
      <section aria-labelledby="vn-help-fields"><h3 className="rk-h3" id="vn-help-fields">Fields in Vulnerabilities</h3>
        <ul className="vn-fieldlist">{findingFields.map((f) => <li key={f.key}><code>{f.key}</code><span>{f.label}</span><small>{f.values ? f.values.join(', ') : f.kind === 'enum' ? '' : f.kind}</small></li>)}</ul>
      </section>
    </RiskModal>
  );
}

/* ---------------- Export columns ---------------- */
export function ExportDialog({ format, count, onClose, onExport }) {
  const [chosen, setChosen] = useState(() => new Set(exportColumns));
  const toggle = (c) => setChosen((s) => { const n = new Set(s); if (n.has(c)) n.delete(c); else n.add(c); n.add('Ref'); return n; });
  const label = { csv: 'CSV', pdf: 'PDF', html: 'HTML' }[format];
  return (
    <RiskModal className="vn-modal" title={`Columns to export — ${label}`} description={`${plural(count, 'finding')} in the current view.`} size="lg" onClose={onClose}
      footer={<>
        <span className="rk-foot-note" aria-live="polite">{chosen.size} of {exportColumns.length} columns</span>
        <button type="button" className="rk-button" onClick={onClose}>Cancel</button>
        <button type="button" className="rk-button rk-button--primary" onClick={() => onExport(exportColumns.filter((c) => chosen.has(c)))}>Export</button>
      </>}>
      <div className="vn-export-tools">
        <button type="button" className="rk-link" disabled={chosen.size === exportColumns.length} onClick={() => setChosen(new Set(exportColumns))}>Select all</button>
        <button type="button" className="rk-link" onClick={() => setChosen(new Set(['Ref']))}>Clear</button>
      </div>
      <fieldset className="vn-columns"><legend className="rk-sr-only">Columns</legend>
        {exportColumns.map((c) => (
          <label key={c} className="rk-check"><input type="checkbox" checked={chosen.has(c)} disabled={c === 'Ref'} onChange={() => toggle(c)} /><span>{c}{c === 'Ref' && <small className="vn-always"> always included</small>}</span></label>
        ))}
      </fieldset>
      <p className="rk-local-hint"><Info size={13} aria-hidden="true" />Generated in your browser from the prototype data{format === 'pdf' ? '; PDF opens the print dialog' : ''}.</p>
    </RiskModal>
  );
}

/* ---------------- Add to risk register ---------------- */
const scale = ['1 — Very low', '2 — Low', '3 — Moderate', '4 — High', '5 — Very high'];
/** Only the defaults production showed (Internal → 2, Critical → 5); anything else starts at 3 and says so. */
const verifiedLikelihood = { internal: 2 };
const verifiedImpact = { critical: 5 };
export function RiskDialog({ finding, onClose, onSave }) {
  const uid = useId();
  const [title, setTitle] = useState(finding.title);
  const [likelihood, setLikelihood] = useState(verifiedLikelihood[finding.exposure] ?? 3);
  const [impact, setImpact] = useState(verifiedImpact[finding.severity] ?? 3);
  const [error, setError] = useState('');
  const lHint = verifiedLikelihood[finding.exposure] ? `${finding.exposure === 'internal' ? 'Internal' : finding.exposure} exposure` : 'Production default for this exposure was not observed — choose a value.';
  const iHint = verifiedImpact[finding.severity] ? 'Critical severity' : 'Production default for this severity was not observed — choose a value.';
  return (
    <RiskModal className="vn-modal" title={`Add ${finding.ref} to the risk register`} size="md" onClose={onClose}
      description="Raises a risk linked back to this finding. Use it where the finding is something the business will carry and review rather than something anyone is going to patch."
      footer={<><button type="button" className="rk-button" onClick={onClose}>Cancel</button><button type="button" className="rk-button rk-button--primary" onClick={() => { if (!title.trim()) { setError('Give the risk a title.'); document.getElementById(`${uid}-t`)?.focus(); return; } onSave({ title: title.trim(), likelihood, impact }); }}>Add to risk register</button></>}>
      <Field id={`${uid}-t`} label="Risk title" hint="Defaults to the finding's own title." error={error}>
        <input id={`${uid}-t`} value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={error ? 'true' : undefined} aria-describedby={describe(`${uid}-t`, true, error)} />
      </Field>
      <div className="rk-form-grid">
        <Field id={`${uid}-l`} label="Likelihood" hint={lHint}><Select id={`${uid}-l`} value={likelihood} onChange={(v) => setLikelihood(Number(v))} describedBy={`${uid}-l-hint`}>{scale.map((s, i) => <option key={s} value={i + 1}>{s}</option>)}</Select></Field>
        <Field id={`${uid}-i`} label="Impact" hint={iHint}><Select id={`${uid}-i`} value={impact} onChange={(v) => setImpact(Number(v))} describedBy={`${uid}-i-hint`}>{scale.map((s, i) => <option key={s} value={i + 1}>{s}</option>)}</Select></Field>
      </div>
      <p className="rk-callout rk-callout--info" aria-live="polite"><Info size={15} aria-hidden="true" /><span>Opens at an inherent score of <strong>{likelihood * impact}</strong> (likelihood × impact). How these were arrived at is recorded on the risk, and both can be changed there.{assetOf(finding) ? ` ${finding.asset} is linked, so once it is classified the asset's criticality sets the impact.` : ''}</span></p>
      <p className="vn-small">Carried across: the description, the affected asset, the finding’s own reference, when it was first seen and its remediation deadline as the review date. Its classification is taken from what the finding is and what it affects, and the assignee becomes the handler where they hold an account here. Anything the finding does not know is left blank rather than guessed.</p>
      <LocalHint />
    </RiskModal>
  );
}

/* ---------------- Raise remediation task ---------------- */
const taskPriority = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Low' };
export function TaskDialog({ finding, policy, onClose, onSave }) {
  const uid = useId();
  const [assignee, setAssignee] = useState(finding.assignedTo);
  const [email, setEmail] = useState(finding.assigneeEmail);
  const [due, setDue] = useState(dueOf(finding, policy) ?? '');
  const [priority, setPriority] = useState(taskPriority[finding.severity] ?? 'Medium');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const save = () => {
    const e = {};
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter an email like name@example.com.';
    if (!due) e.due = 'Choose a due date.';
    setErrors(e);
    if (Object.keys(e).length) { document.getElementById(`${uid}-${Object.keys(e)[0]}`)?.focus(); return; }
    onSave({ assignee, email, due, priority, notes });
  };
  return (
    <RiskModal className="vn-modal" title={`Raise remediation task for ${finding.ref}`} description={finding.title} size="md" onClose={onClose}
      footer={<><button type="button" className="rk-button" onClick={onClose}>Cancel</button><button type="button" className="rk-button rk-button--primary" onClick={save}>Raise task</button></>}>
      <div className="rk-form-grid">
        <Field id={`${uid}-a`} label="Assign to (team / individual)"><input id={`${uid}-a`} value={assignee} onChange={(e) => setAssignee(e.target.value)} /></Field>
        <Field id={`${uid}-email`} label="Email" hint="The task is emailed to this address as soon as it is raised." error={errors.email}><input id={`${uid}-email`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={errors.email ? 'true' : undefined} aria-describedby={describe(`${uid}-email`, true, errors.email)} /></Field>
        <Field id={`${uid}-due`} label="Due date" error={errors.due}><input id={`${uid}-due`} type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-invalid={errors.due ? 'true' : undefined} /></Field>
        <Field id={`${uid}-p`} label="Priority"><Select id={`${uid}-p`} value={priority} onChange={setPriority}>{['Critical', 'High', 'Medium', 'Low'].map((p) => <option key={p}>{p}</option>)}</Select></Field>
        <Field id={`${uid}-n`} label="Notes (optional)" hint="Added to the task description, below the finding's own." className="is-wide"><textarea id={`${uid}-n`} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} aria-describedby={`${uid}-n-hint`} /></Field>
      </div>
      <p className="rk-local-hint"><Info size={13} aria-hidden="true" />Prototype only: no task is created and no email is sent.</p>
    </RiskModal>
  );
}

/* ---------------- Bulk ---------------- */
export function AssignDialog({ count, onClose, onSave }) {
  const uid = useId();
  const [who, setWho] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  return (
    <RiskModal className="vn-modal" title={`Assign ${plural(count, 'finding')}`} size="sm" onClose={onClose}
      footer={<><button type="button" className="rk-button" onClick={onClose}>Cancel</button><button type="button" className="rk-button rk-button--primary" onClick={() => { if (!who.trim()) { setError('Name a team or person.'); document.getElementById(`${uid}-w`)?.focus(); return; } onSave(who.trim(), email.trim()); }}>Assign</button></>}>
      <Field id={`${uid}-w`} label="Assign to (team / individual)" error={error}><input id={`${uid}-w`} value={who} onChange={(e) => setWho(e.target.value)} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${uid}-w-error` : undefined} /></Field>
      <Field id={`${uid}-e`} label="Email"><input id={`${uid}-e`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <LocalHint />
    </RiskModal>
  );
}

export function StatusDialog({ count, onClose, onSave }) {
  const uid = useId();
  const [to, setTo] = useState('in_progress');
  return (
    <RiskModal className="vn-modal" title={`Change status of ${plural(count, 'finding')}`} size="sm" onClose={onClose}
      footer={<><button type="button" className="rk-button" onClick={onClose}>Cancel</button><button type="button" className="rk-button rk-button--primary" onClick={() => onSave(to)}>Change status</button></>}>
      <Field id={`${uid}-to`} label="Move to"><Select id={`${uid}-to`} value={to} onChange={setTo}>{statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></Field>
      <p className="vn-small">Findings the state machine will not move are listed afterwards rather than skipped. The prototype does not model those rules, so every selected finding moves.</p>
      <LocalHint />
    </RiskModal>
  );
}

export function TagDialog({ count, onClose, onSave }) {
  const uid = useId();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  return (
    <RiskModal className="vn-modal" title={`Tag ${plural(count, 'finding')}`} size="sm" onClose={onClose}
      footer={<><button type="button" className="rk-button" onClick={onClose}>Cancel</button><button type="button" className="rk-button rk-button--primary" onClick={() => { const tags = value.split(/[,;]/).map((t) => t.trim()).filter(Boolean); if (!tags.length) { setError('Type at least one tag.'); document.getElementById(`${uid}-t`)?.focus(); return; } onSave(tags); }}>Tag</button></>}>
      <Field id={`${uid}-t`} label="Tags" hint="Pick from your organisation’s tags, or type a new one. Separate several with commas." error={error}>
        <input id={`${uid}-t`} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Add a tag…" aria-invalid={error ? 'true' : undefined} aria-describedby={describe(`${uid}-t`, true, error)} />
      </Field>
      <p className="vn-small">Added to whatever each finding already carries, not replacing it.</p>
      <LocalHint />
    </RiskModal>
  );
}

/* ---------------- Confirmations ---------------- */
export function ExceptionConfirm({ finding, onClose, onConfirm }) {
  return (
    <ConfirmDialog title={`Raise an exception for ${finding.ref}?`} confirmLabel="Raise exception" onClose={onClose} onConfirm={onConfirm}>
      <p>An exception records that <strong>{finding.title}</strong> will not be fixed inside its SLA, and links the exception back to this finding.</p>
      <p>In production this button acts on the first click; here it asks first.</p>
    </ConfirmDialog>
  );
}

export function DeleteConfirm({ findings, onClose, onConfirm }) {
  const one = findings.length === 1;
  return (
    <ConfirmDialog title={one ? `Delete ${findings[0].ref}?` : `Delete ${plural(findings.length, 'finding')}?`} tone="danger" confirmLabel="Delete" ackLabel="I understand this removes the finding and its history." onClose={onClose} onConfirm={onConfirm}>
      <p>{one ? <><strong>{findings[0].title}</strong> will be removed from the register.</> : `${findings.map((f) => f.ref).join(', ')} will be removed from the register.`} You can undo from the message that follows.</p>
    </ConfirmDialog>
  );
}
