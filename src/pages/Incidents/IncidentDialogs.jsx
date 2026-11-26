import { useId, useRef, useState } from 'react';
import { AlarmClock, ChevronDown, Info, TriangleAlert, X } from 'lucide-react';
import { ConfirmDialog, Field, RiskModal } from '../Risks/RiskUi.jsx';
import { assetOptions, exportColumns, reportingClockDays, reportingNote, riskOptions, severities, statuses, vendorOptions } from '../../data/incidentsData.js';
import { assetOf, formatDateTime, incidentFields, nowIso, plural, searchExamples } from './incidentModel.js';

function Select({ id, value, onChange, children, describedBy }) {
  return (
    <span className="rk-select">
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-describedby={describedBy}>{children}</select>
      <ChevronDown size={14} aria-hidden="true" />
    </span>
  );
}

const empty = { title: '', severity: 'MEDIUM', status: 'OPEN', domain: '', affectedSystem: '', owner: '', linkedRisk: '', linkedAsset: '', vendors: [], description: '', tags: [] };

/**
 * New Incident: the 11 production fields, same labels, defaults, options and limits. Design changes
 * (documented in the README): fields are grouped under three headings, the reporting note sits beside
 * Severity with a live deadline preview, actions stay visible, focus starts on Title and moves to the
 * first error, and closing with unsaved input asks first.
 */
export function NewIncidentForm({ onClose, onCreate }) {
  const uid = useId();
  const id = (k) => `${uid}-${k}`;
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [tagDraft, setTagDraft] = useState('');
  const [confirmClose, setConfirmClose] = useState(false);
  const titleRef = useRef(null);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const dirty = JSON.stringify(form) !== JSON.stringify(empty) || tagDraft.trim();
  const requestClose = () => (dirty ? setConfirmClose(true) : onClose());
  const clockDays = reportingClockDays[form.severity];
  const previewDeadline = clockDays ? new Date(new Date(nowIso()).getTime() + clockDays * 86400000).toISOString() : null;
  const asset = assetOf(form.linkedAsset);

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Give the incident a title so responders can recognise it.'); titleRef.current?.focus(); return; }
    const tags = tagDraft.trim() ? [...new Set([...form.tags, tagDraft.trim()])] : form.tags;
    onCreate({ ...form, tags, title: form.title.trim(), linkedRisk: form.linkedRisk || null, linkedAsset: form.linkedAsset || null });
  };
  const addTag = () => { const t = tagDraft.trim(); if (t && !form.tags.includes(t)) set('tags')([...form.tags, t]); setTagDraft(''); };

  return (
    <>
      <RiskModal className="vn-modal in-modal" size="lg" title="New Incident" description="Log what happened. Only the title is required; everything else can be added now or later." onClose={requestClose}
        footer={<>
          <span className="rk-foot-note">{error ? <span className="rk-field-error" role="alert"><TriangleAlert size={12} aria-hidden="true" />1 field needs attention.</span> : 'Prototype only: saved to local demo data.'}</span>
          <button type="button" className="rk-button" onClick={requestClose}>Cancel</button>
          <button type="submit" form={id('form')} className="rk-button rk-button--primary">Log Incident</button>
        </>}>
        <form id={id('form')} className="in-form" onSubmit={submit} noValidate>
          <fieldset className="vn-fieldset">
            <legend>What happened</legend>
            <div className="rk-form-grid">
              <Field id={id('title')} label="Title" required error={error} className="is-wide">
                <input id={id('title')} ref={titleRef} data-autofocus maxLength={255} value={form.title} placeholder="Incident title" aria-required="true" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id('title')}-error` : undefined}
                  onChange={(e) => { set('title')(e.target.value); if (error && e.target.value.trim()) setError(''); }} />
              </Field>
              <Field id={id('sev')} label="Severity">
                <Select id={id('sev')} value={form.severity} onChange={set('severity')} describedBy={clockDays ? id('clock') : undefined}>{severities.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
              </Field>
              <Field id={id('status')} label="Status">
                <Select id={id('status')} value={form.status} onChange={set('status')}>{statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select>
              </Field>
              {clockDays && (
                <p className="in-clock-note is-wide" id={id('clock')} role="status">
                  <AlarmClock size={16} aria-hidden="true" />
                  <span>{reportingNote(form.severity)}<small>If logged now, the regulator deadline would be {formatDateTime(previewDeadline)}.</small></span>
                </p>
              )}
              <Field id={id('desc')} label="Description" className="is-wide">
                <textarea id={id('desc')} rows={4} value={form.description} placeholder="Describe the incident..." onChange={(e) => set('description')(e.target.value)} />
              </Field>
            </div>
          </fieldset>

          <fieldset className="vn-fieldset">
            <legend>Where it happened</legend>
            <div className="rk-form-grid">
              <Field id={id('domain')} label="Domain"><input id={id('domain')} maxLength={100} value={form.domain} placeholder="e.g. Network" onChange={(e) => set('domain')(e.target.value)} /></Field>
              <Field id={id('system')} label="Affected System"><input id={id('system')} maxLength={255} value={form.affectedSystem} placeholder="e.g. Core Banking" onChange={(e) => set('affectedSystem')(e.target.value)} /></Field>
              <Field id={id('asset')} label="Affected Asset" hint={asset ? `Gives the incident its blast radius: ${asset.name} is rated ${asset.criticality}.` : 'Gives the incident its blast radius.'} className="is-wide">
                <Select id={id('asset')} value={form.linkedAsset} onChange={set('linkedAsset')} describedBy={`${id('asset')}-hint`}>
                  <option value="">— None —</option>{assetOptions.map((a) => <option key={a.ref} value={a.ref}>{a.label}</option>)}
                </Select>
              </Field>
              <fieldset className="rk-field is-wide in-vendors">
                <legend className="rk-field-label">Vendors involved</legend>
                <div className="in-checks">
                  {vendorOptions.map((v) => (
                    <label key={v} className="rk-check"><input type="checkbox" checked={form.vendors.includes(v)} onChange={(e) => set('vendors')(e.target.checked ? [...form.vendors, v] : form.vendors.filter((x) => x !== v))} /><span>{v}</span></label>
                  ))}
                </div>
              </fieldset>
            </div>
          </fieldset>

          <fieldset className="vn-fieldset">
            <legend>Ownership and links</legend>
            <div className="rk-form-grid">
              <Field id={id('owner')} label="Owner"><input id={id('owner')} maxLength={255} value={form.owner} placeholder="Incident owner" onChange={(e) => set('owner')(e.target.value)} /></Field>
              <Field id={id('risk')} label="Linked Risk">
                <Select id={id('risk')} value={form.linkedRisk} onChange={set('linkedRisk')}><option value="">— None —</option>{riskOptions.map((r) => <option key={r.ref} value={r.ref}>{r.label}</option>)}</Select>
              </Field>
              <Field id={id('tags')} label="Tags" hint="Pick from your organisation’s tags, or type a new one." className="is-wide">
                <div className="vn-tags">
                  {form.tags.map((t) => <span key={t} className="vn-tag">{t}<button type="button" aria-label={`Remove tag ${t}`} onClick={() => set('tags')(form.tags.filter((x) => x !== t))}><X size={12} aria-hidden="true" /></button></span>)}
                  <input id={id('tags')} value={tagDraft} placeholder="Add a tag…" aria-describedby={`${id('tags')}-hint`} onChange={(e) => setTagDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); } }} onBlur={addTag} />
                </div>
              </Field>
            </div>
          </fieldset>
        </form>
      </RiskModal>
      {confirmClose && (
        <ConfirmDialog title="Discard this incident?" confirmLabel="Discard" tone="danger" onClose={() => setConfirmClose(false)} onConfirm={() => { setConfirmClose(false); onClose(); }}>
          <p>What you typed has not been logged. Production closes without asking; the prototype checks first.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

export function HelpDialog({ onClose, onUse }) {
  return (
    <RiskModal className="vn-modal" size="lg" title="How to search" onClose={onClose} footer={<button type="button" className="rk-button" onClick={onClose}>Close</button>}>
      <div className="rk-prose"><p>A search is a <strong>field</strong>, a <strong>symbol</strong> and a <strong>value</strong> — <code>severity = &quot;HIGH&quot;</code>. Text goes in quotes; dates do not (<code>reporting_deadline next 3d</code>). Type a word on its own to search titles and descriptions instead. Every search stays inside your organisation automatically.</p></div>
      <section aria-labelledby="in-try"><h3 className="rk-h3" id="in-try">Incidents — try one</h3>
        <ul className="rk-chips">{searchExamples.map((ex) => <li key={ex}><button type="button" className="rk-chip-button" onClick={() => onUse(ex)}><code>{ex}</code></button></li>)}</ul>
      </section>
      <div className="vn-help-grid">
        <section aria-labelledby="in-sym"><h3 className="rk-h3" id="in-sym">Symbols</h3>
          <dl className="vn-deflist">{[[':', 'contains (partial text)'], ['=', 'equals exactly'], ['!=', 'is not'], ['in ( … )', 'is any of these (an OR)'], ['> >= < <=', 'greater / less than'], ['between a..b', 'in a range'], ['is empty / is set', 'blank / not blank']].map(([s, m]) => <div key={s}><dt><code>{s}</code></dt><dd>{m}</dd></div>)}</dl>
        </section>
        <section aria-labelledby="in-dates"><h3 className="rk-h3" id="in-dates">Dates</h3>
          <dl className="vn-deflist">{[['overdue', 'Already in the past'], ['today / yesterday', 'Dated today / yesterday'], ['last 30d / last 3m', 'Within the last 30 days / 3 months'], ['next 7d', 'Coming up in the next 7 days'], ['this_week … this_year', 'In the current period'], ['expiring 30', 'Within the next 30 days']].map(([s, m]) => <div key={s}><dt><code>{s}</code></dt><dd>{m}</dd></div>)}</dl>
        </section>
      </div>
      <section aria-labelledby="in-fields"><h3 className="rk-h3" id="in-fields">Fields in Incidents</h3>
        <ul className="vn-fieldlist">{incidentFields.map((f) => <li key={f.key}><code>{f.key}</code><span>{f.label}</span><small>{f.values ? f.values.join(', ') : f.kind}</small></li>)}</ul>
      </section>
    </RiskModal>
  );
}

export function ExportDialog({ format, count, onClose, onExport }) {
  const [chosen, setChosen] = useState(() => new Set(exportColumns));
  const toggle = (c) => setChosen((s) => { const n = new Set(s); if (n.has(c)) n.delete(c); else n.add(c); n.add('Incident ID'); return n; });
  return (
    <RiskModal className="vn-modal" size="lg" title={`Columns to export — ${format.toUpperCase()}`} description={`${plural(count, 'incident')} in the current view.`} onClose={onClose}
      footer={<><span className="rk-foot-note" aria-live="polite">{chosen.size} of {exportColumns.length} columns</span><button type="button" className="rk-button" onClick={onClose}>Cancel</button><button type="button" className="rk-button rk-button--primary" disabled={!count} onClick={() => onExport(exportColumns.filter((c) => chosen.has(c)))}>Export</button></>}>
      <div className="vn-export-tools">
        <button type="button" className="rk-link" disabled={chosen.size === exportColumns.length} onClick={() => setChosen(new Set(exportColumns))}>Select all</button>
        <button type="button" className="rk-link" onClick={() => setChosen(new Set(['Incident ID']))}>Clear</button>
      </div>
      <fieldset className="vn-columns"><legend className="rk-sr-only">Columns</legend>
        {exportColumns.map((c) => <label key={c} className="rk-check"><input type="checkbox" checked={chosen.has(c)} disabled={c === 'Incident ID'} onChange={() => toggle(c)} /><span>{c}{c === 'Incident ID' && <small className="vn-always"> always included</small>}</span></label>)}
      </fieldset>
      {!count && <p className="rk-callout rk-callout--info"><Info size={15} aria-hidden="true" /><span>There is nothing to export yet. Log an incident or load the demo data first.</span></p>}
      <p className="rk-local-hint"><Info size={13} aria-hidden="true" />Generated in your browser from prototype data{format === 'pdf' ? '; PDF opens the print dialog' : ''}.</p>
    </RiskModal>
  );
}

