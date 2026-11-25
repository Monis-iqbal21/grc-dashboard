import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, CircleCheck, FileQuestion, Info, Link2, MessageSquare, Paperclip, Pencil, Plus, RotateCcw, ShieldAlert, Siren, Trash2, TriangleAlert, Workflow } from 'lucide-react';
import { evidenceReviewers, evidenceSensitivity, evidenceTypes, riskTreatments } from '../../data/risksData.js';
import { riskStore, useRiskStore } from './riskStore.js';
import { appetiteOf, bandOf, cx, formatDate, formatDateTime, scoreOf, statusLabel } from './riskModel.js';
import { AppetiteBadge, EmptyState, RiskModal, ScoreBadge, StatusChip, Toast } from './RiskUi.jsx';
import { RiskActionDialog } from './RiskDialogs.jsx';
import { RiskWizard } from './RiskWizard.jsx';
import './Risks.css';

function Section({ title, description, action, children, id }) {
  return (
    <section className="rk-card" aria-labelledby={id}>
      <div className="rk-card-head">
        <div><h3 id={id}>{title}</h3>{description && <p>{description}</p>}</div>
        {action}
      </div>
      <div className="rk-card-body">{children}</div>
    </section>
  );
}

function Facts({ items, audited }) {
  return (
    <dl className="rk-facts">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? (audited === false ? <span className="rk-muted">Not audited</span> : <span className="rk-muted" aria-label="Not set">—</span>)}</dd>
        </div>
      ))}
    </dl>
  );
}

function Bar({ label, value }) {
  return (
    <div className="rk-bar">
      <div className="rk-bar-head"><span>{label}</span><strong>{value}/5</strong></div>
      <div className={`rk-bar-track rk-bar--${value}`} role="img" aria-label={`${label} ${value} of 5`}><span style={{ width: `${value * 20}%` }} /></div>
    </div>
  );
}

export default function RiskDetail() {
  const { riskId } = useParams();
  const navigate = useNavigate();
  const { risks, appetite } = useRiskStore();
  const risk = risks.find((r) => r.id === riskId);
  const [modal, setModal] = useState(null);
  const [comment, setComment] = useState('');
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  useEffect(() => { document.title = risk ? `${risk.id} ${risk.title} | NVector` : 'Risk not found | NVector'; }, [risk]);
  const notify = useCallback((message, tone = 'success') => {
    setToast({ message, tone });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 6000);
  }, []);

  if (!risk) {
    return (
      <div className="rk-page rk-detail">
        <Link to="/risks" className="rk-back"><ArrowLeft size={15} aria-hidden="true" />Back to Risk Register</Link>
        <h2 className="rk-title" tabIndex={-1}>Risk not found</h2>
        <EmptyState icon={FileQuestion} title={`${riskId} isn’t in the register`} actions={<Link to="/risks" className="rk-button rk-button--primary">Open the Risk Register</Link>}>
          It may have been deleted in this session, or the link is wrong. Refreshing the page restores the audited snapshot.
        </EmptyState>
      </div>
    );
  }

  const score = scoreOf(risk);
  const a = appetiteOf(risk, appetite);
  const audited = risk.detailAudited;
  const treatment = riskTreatments.find((t) => t.value === risk.treatment);
  const reopenable = risk.status === 'Accepted' || risk.status === 'Closed';
  const target = risk.targetLikelihood && risk.targetImpact ? risk.targetLikelihood * risk.targetImpact : null;
  const pct = (v) => `${Math.min(100, (v / 25) * 100)}%`;

  const confirmAction = () => {
    if (modal.action === 'delete') { riskStore.deleteRisk(risk.id); navigate('/risks'); return; }
    if (modal.action === 'close') { riskStore.updateRisk(risk.id, { status: 'Closed' }, 'Closed in prototype'); notify(`${risk.id} is now CLOSED.`); }
    if (modal.action === 'reopen') { riskStore.updateRisk(risk.id, { status: 'Reopened' }, risk.status === 'Accepted' ? 'Reopened in prototype (acceptance withdrawn)' : 'Reopened in prototype'); notify(`${risk.id} is now REOPENED.`); }
    setModal(null);
  };

  return (
    <div className="rk-page rk-detail">
      <div className="rk-detail-bar">
        <Link to="/risks" className="rk-back"><ArrowLeft size={15} aria-hidden="true" />Back to Risk Register</Link>
        <div className="rk-detail-actions">
          <button type="button" className="rk-button rk-button--ghost" onClick={() => setModal({ type: 'edit' })}><Pencil size={15} aria-hidden="true" />Edit</button>
          {reopenable
            ? <button type="button" className="rk-button" onClick={() => setModal({ type: 'action', action: 'reopen' })}><RotateCcw size={15} aria-hidden="true" />Reopen risk</button>
            : <button type="button" className="rk-button rk-button--warn" onClick={() => setModal({ type: 'action', action: 'close' })}><CircleCheck size={15} aria-hidden="true" />Close risk</button>}
          <button type="button" className="rk-button rk-button--danger-outline" onClick={() => setModal({ type: 'action', action: 'delete' })}><Trash2 size={15} aria-hidden="true" />Delete</button>
        </div>
      </div>

      <header className="rk-card rk-detail-head">
        <div className="rk-detail-title">
          <span className="rk-id">{risk.id}</span>
          <h2 className="rk-title" tabIndex={-1}>{risk.title}</h2>
          <p className="rk-subtitle">{risk.createdBy ? <>Created by {risk.createdBy}{risk.createdAt ? ` on ${formatDate(risk.createdAt)}` : ''}</> : audited === false ? 'Creation details were not captured in the production audit.' : 'Created in this prototype.'}</p>
        </div>
        <div className="rk-detail-tags">
          <StatusChip status={risk.status} />
          {risk.treatment ? <span className="rk-tag">{risk.treatment}</span> : <span className="rk-tag rk-tag--muted">Treatment not recorded</span>}
          <span className="rk-tag rk-tag--plain">{risk.category}</span>
        </div>
        <div className="rk-bars"><Bar label="Likelihood" value={risk.likelihood} /><Bar label="Impact" value={risk.impact} /></div>
      </header>

      <Section id="rk-sec-residual" title="Residual risk (computed)" description="Inherent risk reduced by mapped control effectiveness. With no controls mapped, residual equals inherent.">
        <div className="rk-flow">
          <div><span>Inherent risk</span><ScoreBadge score={score} /><small>L{risk.likelihood} × I{risk.impact}</small></div>
          <div className="rk-flow-arrow" aria-hidden="true">→<small>{risk.controls.length ? `${risk.controls.length} controls` : 'no controls mapped'}</small></div>
          <div><span>Residual risk</span><ScoreBadge score={a.residual} /><small>{risk.controls.length ? 'after controls' : 'same as inherent'}</small></div>
        </div>
        <dl className="rk-facts rk-facts--two">
          <div><dt>Target score</dt><dd>{target ? <ScoreBadge score={target} compact /> : <span className="rk-muted">Not set</span>}</dd></div>
          <div><dt>Appetite</dt><dd><AppetiteBadge result={a} long /></dd></div>
        </dl>
        <div className={cx('rk-threshold', a.breached && 'is-over')}>
          <div className="rk-threshold-head"><span>Risk appetite threshold</span><strong>{a.threshold}</strong></div>
          <div className="rk-threshold-track" role="img" aria-label={`Residual ${a.residual} against a threshold of ${a.threshold}: ${a.breached ? `above appetite by ${a.over}` : `within appetite by ${a.headroom}`}`}>
            <span className="rk-threshold-fill" style={{ width: pct(a.residual) }} />
            <span className="rk-threshold-mark" style={{ left: pct(a.threshold) }} />
          </div>
          <div className="rk-threshold-foot"><span>Residual: {a.residual}{bandOf(a.residual) ? ` · ${bandOf(a.residual)}` : ''}</span><strong>{a.breached ? `Above appetite by ${a.over}` : 'Within appetite'}</strong></div>
          {a.breached && <p className="rk-callout rk-callout--danger"><ShieldAlert size={14} aria-hidden="true" /><span>Breached: the residual exceeds the line, so production requires an Accept or Treat decision.{risk.id === 'R-001' ? ' Production’s own detail page showed “Within appetite” here; that contradiction is corrected in this prototype.' : ''}</span></p>}
        </div>
      </Section>

      <Section id="rk-sec-controls" title="Mitigating controls" description="Controls mapped to this risk reduce its residual score based on their effectiveness."
        action={<button type="button" className="rk-button rk-button--sm" onClick={() => setModal({ type: 'map' })}><Plus size={14} aria-hidden="true" />Map control</button>}>
        <EmptyState icon={Link2} title="No controls mapped yet">Map framework controls to this risk to reduce the residual score automatically.</EmptyState>
      </Section>

      <Section id="rk-sec-incidents" title="Linked incidents" description="Incidents linked to this risk — each one may have raised the likelihood or triggered a residual recompute."
        action={<Link to="/incidents" className="rk-link">View all incidents →</Link>}>
        <EmptyState icon={Siren} title="No incidents linked to this risk yet">Link an incident to this risk from the Incidents module to track real-world likelihood observations.</EmptyState>
      </Section>

      <div className="rk-detail-grid">
        <Section id="rk-sec-ownership" title="Ownership">
          <Facts audited={audited} items={[['Owner', risk.owner], ['Owner account', risk.ownerAccount], ['Handler', risk.handler], ['Department', risk.department], ['Business unit', risk.businessUnit]]} />
        </Section>
        <Section id="rk-sec-classification" title="Classification">
          <Facts audited={audited} items={[['Category', risk.category], ['Risk type', risk.riskType], ['Domain', risk.domain], ['Asset', risk.asset?.name ?? null], ['Linked vendors', risk.linkedVendors], ['Source', risk.source]]} />
        </Section>
      </div>

      <Section id="rk-sec-monitoring" title="Monitoring">
        <Facts audited={audited} items={[['Status', statusLabel(risk.status)], ['Review date', risk.reviewDate ? formatDate(risk.reviewDate) : null], ['Last updated', risk.updatedAt ? formatDateTime(risk.updatedAt) : null], ['Created by', risk.createdBy], ['Created', risk.createdAt ? formatDate(risk.createdAt) : null], ['Appetite threshold', a.threshold]]} />
      </Section>

      <Section id="rk-sec-description" title="Description">
        {risk.description ? <p className="rk-text">{risk.description}</p> : <p className="rk-muted">{audited === false ? 'Not captured in the production audit.' : 'No description.'}</p>}
      </Section>

      <Section id="rk-sec-treatment" title="Treatment">
        {treatment ? <p className="rk-text"><span className="rk-tag">{treatment.value}</span> {treatment.hint ?? ''}</p> : <p className="rk-muted">{audited === false ? 'Treatment was not captured in the production audit.' : 'No treatment recorded.'}</p>}
        {risk.mitigationPlan ? <p className="rk-text">{risk.mitigationPlan}</p> : audited !== false && <p className="rk-muted">No mitigation plan recorded yet.</p>}
      </Section>

      <Section id="rk-sec-evidence" title="Evidence" description="Supporting documents attached to this risk.">
        <div className="rk-evidence">
          <div className="rk-form-grid">
            <div className="rk-field"><label className="rk-field-label" htmlFor="rk-ev-type">Evidence type</label><span className="rk-select"><select id="rk-ev-type" defaultValue=""><option value="">Choose a type…</option>{evidenceTypes.map((t) => <option key={t}>{t}</option>)}</select><ChevronDown size={14} aria-hidden="true" /></span></div>
            <fieldset className="rk-field rk-fieldset"><legend className="rk-field-label">Sensitivity</legend><div className="rk-radios">{evidenceSensitivity.map((s) => <label key={s} className="rk-radio"><input type="radio" name="rk-ev-sens" defaultChecked={s === 'Internal'} />{s}</label>)}</div></fieldset>
            <div className="rk-field"><label className="rk-field-label" htmlFor="rk-ev-asof">As-of date<span className="rk-req" aria-hidden="true">*</span></label><input id="rk-ev-asof" type="date" /></div>
            <div className="rk-field"><label className="rk-field-label" htmlFor="rk-ev-review">Review / expiry date (optional)</label><input id="rk-ev-review" type="date" /></div>
            <div className="rk-field"><label className="rk-field-label" htmlFor="rk-ev-reviewer">Reviewer<span className="rk-req" aria-hidden="true">*</span></label><span className="rk-select"><select id="rk-ev-reviewer" defaultValue=""><option value="">Choose who reviews it…</option>{evidenceReviewers.map((t) => <option key={t}>{t}</option>)}</select><ChevronDown size={14} aria-hidden="true" /></span></div>
            <label className="rk-check is-wide"><input type="checkbox" />I have removed or masked personal or secret data not needed as evidence.</label>
          </div>
          <div className="rk-evidence-foot">
            <button type="button" className="rk-button" disabled aria-describedby="rk-ev-note"><Paperclip size={15} aria-hidden="true" />Upload</button>
            <span className="rk-local-hint" id="rk-ev-note"><Info size={13} aria-hidden="true" />File uploads aren’t available in this prototype.</span>
          </div>
          <EmptyState icon={Paperclip} title="No evidence uploaded yet">Attach reports, test results, or configuration guides that support this risk.</EmptyState>
        </div>
      </Section>

      <Section id="rk-sec-comments" title="Comments" description="Collaborate on this risk with your team.">
        <form className="rk-comment-form" onSubmit={(e) => { e.preventDefault(); if (!comment.trim()) return; riskStore.addComment(risk.id, comment.trim()); setComment(''); notify('Comment added locally.'); }}>
          <label className="rk-sr-only" htmlFor="rk-comment">Add a comment</label>
          <textarea id="rk-comment" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment…" />
          <button type="submit" className="rk-button rk-button--primary" disabled={!comment.trim()}>Post comment</button>
        </form>
        {risk.comments.length ? (
          <ul className="rk-comments">{risk.comments.map((c) => <li key={c.id}><strong>{c.by}</strong><time dateTime={c.at}>{formatDateTime(c.at)}</time><p>{c.text}</p></li>)}</ul>
        ) : <EmptyState icon={MessageSquare} title="No comments yet" />}
      </Section>

      <Section id="rk-sec-activity" title="Activity timeline" description="Production describes this as an immutable audit trail of every change to this risk.">
        {risk.localEvents.length > 0 && (
          <>
            <h4 className="rk-h4">Prototype changes in this session</h4>
            <ol className="rk-timeline rk-timeline--local">{risk.localEvents.map((e) => <li key={e.at + e.label}><strong>{e.label}</strong><time dateTime={e.at}>{formatDateTime(e.at)}</time><span>by {e.by}</span></li>)}</ol>
          </>
        )}
        {risk.history.verified ? (
          <>
            <p className="rk-callout rk-callout--warn"><TriangleAlert size={14} aria-hidden="true" /><span><strong>Needs review.</strong> {risk.history.note}</span></p>
            <h4 className="rk-h4">As captured from production</h4>
            <ol className="rk-timeline">
              {risk.history.events.map((e) => (
                <li key={e.at} className={cx(e.flag && 'is-flagged')}>
                  <strong>{e.label}</strong><time dateTime={e.at}>{formatDateTime(e.at)}</time><span>by {e.by}</span>
                  {e.flag === 'duplicate' && <em className="rk-flag">Duplicate “Created”</em>}
                  {e.flag === 'unsupported' && <em className="rk-flag">Not supported by this risk’s score</em>}
                  {e.flag === 'predates' && <em className="rk-flag">Dated before the stated creation</em>}
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="rk-muted">{audited === false ? 'Activity history was not captured for this risk in the production audit.' : risk.localEvents.length ? '' : 'No production history.'}</p>
        )}
      </Section>

      <Section id="rk-sec-procedures" title="Treatment procedures">
        <EmptyState icon={Workflow} title="No procedure links to this record yet" />
      </Section>

      <p className="rk-local-note"><Info size={13} aria-hidden="true" />Demo-only: changes on this page stay until you refresh and are never sent to production.{risk.productionPath ? ` In production this risk lives at ${risk.productionPath}.` : ''}</p>

      {modal?.type === 'edit' && <RiskWizard risk={risk} appetite={appetite} onClose={() => setModal(null)} onSave={(data) => { riskStore.updateRisk(risk.id, data, 'Edited in prototype'); setModal(null); notify(`Saved changes to ${risk.id} locally.`); }} />}
      {modal?.type === 'action' && <RiskActionDialog action={modal.action} risk={risk} appetite={appetite} onClose={() => setModal(null)} onConfirm={confirmAction} />}
      {modal?.type === 'map' && (
        <RiskModal title="Map a control" size="sm" onClose={() => setModal(null)} footer={<button type="button" className="rk-button rk-button--primary" onClick={() => setModal(null)} data-autofocus>Close</button>}>
          <EmptyState icon={Link2} title="No controls to choose from">The Controls Library isn’t part of this prototype, so there are no controls to map. The audited risks have none mapped either.</EmptyState>
        </RiskModal>
      )}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
