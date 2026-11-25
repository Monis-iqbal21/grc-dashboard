import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, ClipboardPlus, ExternalLink, FileWarning, Info, Pencil, SearchX, ShieldAlert, Trash2 } from 'lucide-react';
import '../Risks/Risks.css';
import './Vulnerabilities.css';
import { EmptyState } from '../Risks/RiskUi.jsx';
import { retestResults } from '../../data/vulnerabilitiesData.js';
import { useVulnStore, vulnStore } from './vulnStore.js';
import { assetOf, criticalityOf, criticalityLabel, cx, exposureLabel, formatDate, formatDateTime, isOpen, plural, priorityOf, slaOf, sourceLabel } from './vulnModel.js';
import { useVulnActions } from './VulnActions.jsx';
import { KevFlag, PriorityValue, SeverityChip, SlaPill, StatusChip } from './VulnUi.jsx';

const Fact = ({ label, children, mono }) => <div><dt>{label}</dt><dd className={cx(mono && 'vn-mono')}>{children || children === 0 ? children : <span className="vn-dash">—</span>}</dd></div>;

export default function VulnDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { findings, policy } = useVulnStore();
  const f = findings.find((x) => String(x.id) === id);
  const from = params.get('from') ?? '';
  const back = `/vulnerabilities${from ? `?${from}` : ''}`;
  const titleRef = useRef(null);
  useEffect(() => { titleRef.current?.focus({ preventScroll: true }); }, [id]);
  const actions = useVulnActions({ findings, policy, onDeleted: () => navigate(back) });

  if (!f) {
    return (
      <div className="rk-page vn-page vn-detail">
        <Link className="rk-back" to={back}><ArrowLeft size={15} aria-hidden="true" />Back to Vulnerabilities</Link>
        <h2 className="rk-title" ref={titleRef} tabIndex={-1}>Finding not found</h2>
        <EmptyState icon={SearchX} title="This finding is not in the register">It may have been deleted in this prototype session. A refresh restores the audited findings.</EmptyState>
        {actions.ui}
      </div>
    );
  }

  const pr = priorityOf(f);
  const sla = slaOf(f, policy);
  const asset = assetOf(f);
  const crit = criticalityOf(f);
  const others = findings.filter((x) => x.id !== f.id && isOpen(x) && x.asset && x.asset.toLowerCase() === String(f.asset).toLowerCase());

  return (
    <div className="rk-page vn-page vn-detail">
      <Link className="rk-back" to={back}><ArrowLeft size={15} aria-hidden="true" />Back to Vulnerabilities</Link>

      <section className="vn-hero" aria-labelledby="vn-detail-title">
        <div className="vn-hero-top">
          <div className="vn-hero-id">
            <span className="vn-ref">{f.ref}</span>
            <SeverityChip severity={f.severity} />
            <StatusChip status={f.status} />
            {f.exposure === 'internet-facing' && <span className="vn-exposed">Internet-facing</span>}
            {f.kev && <KevFlag kev />}
          </div>
          <h2 id="vn-detail-title" className="rk-title vn-detail-title" ref={titleRef} tabIndex={-1}>{f.title}</h2>
          <div className="vn-hero-actions">
            {!f.task && <button type="button" className="rk-button" onClick={() => actions.open('task', f)}><ClipboardPlus size={15} aria-hidden="true" />Raise remediation task</button>}
            <button type="button" className="rk-button" onClick={() => actions.open('exception', f)}><FileWarning size={15} aria-hidden="true" />Raise exception</button>
            <button type="button" className="rk-button" onClick={() => actions.open('risk', f)}><ShieldAlert size={15} aria-hidden="true" />Add to risk register</button>
            <button type="button" className="rk-button" onClick={() => actions.open('edit', f)}><Pencil size={15} aria-hidden="true" />Edit</button>
            <button type="button" className="rk-button rk-button--danger-outline" onClick={() => actions.open('delete', [f.id])}><Trash2 size={15} aria-hidden="true" />Delete</button>
          </div>
        </div>
        <dl className="vn-kpi-strip">
          <div><dt>Priority score</dt><dd><PriorityValue priority={pr} /></dd></div>
          <div><dt>SLA</dt><dd><SlaPill sla={sla} /></dd></div>
          <div><dt>Due</dt><dd>{formatDate(sla.due)}</dd></div>
          <div><dt>Affected asset</dt><dd>{f.asset}</dd></div>
        </dl>
      </section>

      <section className="rk-card vn-why" aria-labelledby="vn-why-h">
        <header className="rk-card-head"><div><h3 id="vn-why-h">Why this priority</h3><p>severity × exposure × asset criticality × exploit signal</p></div><PriorityValue priority={pr} large /></header>
        <ol className="vn-chain">
          {pr.steps.map((s, i) => (
            <li key={s.key} className={cx(s.factor == null && 'is-unverified', s.kind === 'x' && s.factor > 1 && 'is-up', s.kind === 'x' && s.factor < 1 && 'is-down')}>
              <span className="vn-chain-n" aria-hidden="true">{i + 1}</span>
              <div className="vn-chain-text"><strong>{s.label}</strong> <span>· {s.value}</span><small>{s.hint}</small></div>
              <span className="vn-chain-factor">{s.factor == null ? 'Unverified' : s.kind === 'base' ? `base ${s.factor}` : `×${s.factor}`}</span>
              <span className="vn-chain-run">{s.running ?? '—'}</span>
            </li>
          ))}
        </ol>
        {!pr.verified && <p className="rk-callout rk-callout--warn vn-why-note"><Info size={15} aria-hidden="true" /><span>At least one factor uses a value production never displayed a weight for, so the prototype does not guess the score.</span></p>}
      </section>

      <div className="vn-detail-grid">
        <section className="rk-card" aria-labelledby="vn-id-h">
          <header className="rk-card-head"><h3 id="vn-id-h">Identification</h3></header>
          <dl className="rk-facts rk-facts--two rk-card-body">
            <Fact label="CVE">{f.cve ? f.cve.split(';').map((c) => c.trim()).filter(Boolean).map((c) => <a key={c} className="vn-ext" href={`https://nvd.nist.gov/vuln/detail/${encodeURIComponent(c)}`} target="_blank" rel="noreferrer">{c}<ExternalLink size={12} aria-hidden="true" /><span className="rk-sr-only"> (opens NVD in a new tab)</span></a>) : null}</Fact>
            <Fact label="CVSS score">{f.cvss}</Fact>
            <Fact label="EPSS">{f.epss}</Fact>
            <Fact label="Known exploited">{f.kev ? 'On the KEV list' : 'Not listed'}</Fact>
            <Fact label="Source">{sourceLabel(f.source)}</Fact>
            <Fact label="Finding ID" mono>{f.findingId}</Fact>
            <Fact label="Scanner ID" mono>{f.scannerId}</Fact>
            <Fact label="CVSS vector" mono>{f.cvssVector}</Fact>
          </dl>
        </section>
        <section className="rk-card" aria-labelledby="vn-asset-h">
          <header className="rk-card-head"><h3 id="vn-asset-h">Affected asset</h3></header>
          <dl className="rk-facts rk-facts--two rk-card-body">
            <Fact label="Asset">{asset?.id ? <Link className="vn-asset-link" to={`/asset-inventory?ref=${asset.ref}`}>{f.asset}</Link> : f.asset}</Fact>
            <Fact label="Criticality">{crit.value ? <>{criticalityLabel(crit.value)} <span className="vn-sub-inline">{crit.from === 'inventory' ? 'from the inventory' : 'set on this finding'}</span></> : <span className="vn-sub-inline">Not set — scores as unclassified</span>}</Fact>
            <Fact label="Reported as">{f.reportedAs}</Fact>
            <Fact label="Exposure">{exposureLabel(f.exposure)}</Fact>
            <Fact label="IP address" mono>{f.ip}</Fact>
            <Fact label="Port / service">{[f.port, f.service].filter(Boolean).join(' · ')}</Fact>
            <Fact label="Business unit">{f.businessUnit}</Fact>
          </dl>
        </section>
        <section className="rk-card" aria-labelledby="vn-own-h">
          <header className="rk-card-head"><h3 id="vn-own-h">Ownership and remediation</h3></header>
          <dl className="rk-facts rk-facts--two rk-card-body">
            <Fact label="Assigned to">{f.assignedTo}</Fact>
            <Fact label="Email">{f.assigneeEmail}</Fact>
            <div className="is-wide"><dt>Remediation notes</dt><dd>{f.remediationNotes || <span className="vn-dash">—</span>}</dd></div>
          </dl>
        </section>
        <section className="rk-card" aria-labelledby="vn-link-h">
          <header className="rk-card-head"><h3 id="vn-link-h">Linked records</h3></header>
          <dl className="rk-facts rk-facts--two rk-card-body">
            <Fact label="Remediation task">{f.task ? <Link className="vn-chip-link" to={`/tasks?q=${encodeURIComponent(`ref = "${f.task}"`)}`}>{f.task}</Link> : null}</Fact>
            <Fact label="Exception">{f.exception}</Fact>
            <Fact label="Risk">{f.risk}</Fact>
          </dl>
        </section>
        <section className="rk-card" aria-labelledby="vn-time-h">
          <header className="rk-card-head"><h3 id="vn-time-h">Timeline</h3></header>
          <dl className="rk-facts rk-facts--two rk-card-body">
            <Fact label="First seen">{formatDate(f.firstSeen)}</Fact>
            <Fact label="Last seen">{formatDate(f.lastSeen)}</Fact>
            <Fact label="Due date">{formatDate(sla.due)}{f.dueManual && <span className="vn-sub-inline"> set by hand</span>}</Fact>
            <Fact label="SLA"><SlaPill sla={sla} /></Fact>
            <Fact label="Created">{formatDate(f.createdAt)}</Fact>
            <Fact label="Last updated">{formatDate(f.updatedAt)}</Fact>
          </dl>
        </section>
        <section className="rk-card" aria-labelledby="vn-other-h">
          <header className="rk-card-head"><h3 id="vn-other-h">Other open findings on this asset</h3></header>
          <div className="rk-card-body">
            {others.length ? <ul className="vn-others">{others.map((o) => <li key={o.id}><Link to={`/vulnerabilities/${o.id}`}>{o.ref} · {o.title}</Link></li>)}</ul> : <p className="vn-small">Nothing else open on {f.asset}.</p>}
          </div>
        </section>
        <section className="rk-card is-wide" aria-labelledby="vn-desc-h">
          <header className="rk-card-head"><h3 id="vn-desc-h">Description</h3></header>
          <div className="rk-card-body"><p className="rk-text">{f.description || '—'}</p></div>
        </section>
      </div>

      <ActivityTabs finding={f} />
      {actions.ui}
    </div>
  );
}

function ActivityTabs({ finding: f }) {
  const uid = useId();
  const [tab, setTab] = useState('history');
  const [comment, setComment] = useState('');
  const [result, setResult] = useState('passed');
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState('');
  const tabs = [['history', 'History', f.history.length], ['comments', 'Comments', f.comments.length], ['retests', 'Retests', f.retests.length]];
  const onKey = (e) => {
    const i = tabs.findIndex(([k]) => k === tab);
    const n = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
    if (n < 0) return;
    e.preventDefault(); setTab(tabs[n][0]); document.getElementById(`${uid}-${tabs[n][0]}`)?.focus();
  };
  const r = retestResults.find((x) => x.value === result);
  return (
    <section className="rk-card vn-activity" aria-label="Activity">
      <div className="vn-activity-tabs" role="tablist" aria-label="Activity" onKeyDown={onKey}>
        {tabs.map(([k, label, count]) => (
          <button key={k} id={`${uid}-${k}`} type="button" role="tab" aria-selected={tab === k} aria-controls={`${uid}-${k}-panel`} tabIndex={tab === k ? 0 : -1} className={cx('vn-tab', tab === k && 'is-active')} onClick={() => setTab(k)}>
            {label}<span className="vn-count">{count}</span>
          </button>
        ))}
      </div>
      <div className="rk-card-body vn-activity-body" role="tabpanel" id={`${uid}-${tab}-panel`} aria-labelledby={`${uid}-${tab}`} tabIndex={0}>
        {tab === 'history' && (
          <ol className="rk-timeline">
            {f.history.map((h) => <li key={h.id} className={cx(h.local && 'is-local')}><strong>{h.label}</strong>{h.note && <span>{h.note}</span>}<time dateTime={h.at}>{formatDateTime(h.at)}</time>{h.local && <em className="rk-flag">prototype</em>}</li>)}
          </ol>
        )}
        {tab === 'comments' && (
          <>
            <form className="rk-comment-form" onSubmit={(e) => { e.preventDefault(); if (!comment.trim()) return; vulnStore.addComment(f.id, comment.trim()); setComment(''); }}>
              <label className="rk-field-label" htmlFor={`${uid}-c`}>Add a comment</label>
              <textarea id={`${uid}-c`} rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What you found, what you tried, what it needs." />
              <button type="submit" className="rk-button rk-button--primary rk-button--sm" disabled={!comment.trim()}>Comment</button>
            </form>
            {f.comments.length ? <ul className="rk-comments">{f.comments.map((c) => <li key={c.id}><strong>{c.by}</strong><time dateTime={c.at}>{formatDateTime(c.at)}</time><p>{c.text}</p></li>)}</ul> : <p className="vn-small">No comments yet.</p>}
          </>
        )}
        {tab === 'retests' && (
          <>
            <form className="vn-retest" onSubmit={(e) => { e.preventDefault(); vulnStore.recordRetest(f.id, result, notes.trim(), r.moveTo); setSaved(`Recorded: ${r.label}.`); setNotes(''); }}>
              <div className="rk-field">
                <label className="rk-field-label" htmlFor={`${uid}-r`}>Retest result</label>
                <span className="rk-select"><select id={`${uid}-r`} value={result} onChange={(e) => setResult(e.target.value)} aria-describedby={`${uid}-r-hint`}>{retestResults.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select><ChevronDown size={14} aria-hidden="true" /></span>
                <span className="rk-field-hint" id={`${uid}-r-hint`}>{r.hint}</span>
              </div>
              <div className="rk-field">
                <label className="rk-field-label" htmlFor={`${uid}-n`}>Notes</label>
                <textarea id={`${uid}-n`} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="How it was checked." />
              </div>
              <div className="vn-retest-foot"><span className="vn-small" role="status">{saved}</span><button type="submit" className="rk-button rk-button--primary rk-button--sm">Record retest</button></div>
            </form>
            {f.retests.length ? (
              <ol className="rk-timeline rk-timeline--local">{f.retests.map((x) => <li key={x.id}><strong>{retestResults.find((y) => y.value === x.result)?.label}</strong>{x.notes && <span>{x.notes}</span>}<time dateTime={x.at}>{formatDateTime(x.at)}</time></li>)}</ol>
            ) : <p className="vn-small">Never retested. Remediated is a claim until somebody checks.</p>}
          </>
        )}
        <p className="rk-local-hint"><Info size={13} aria-hidden="true" />{plural(f.history.filter((h) => !h.local).length, 'audited event')}; anything added here stays in this browser tab.</p>
      </div>
    </section>
  );
}
