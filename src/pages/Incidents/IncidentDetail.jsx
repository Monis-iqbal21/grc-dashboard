import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { AlarmClock, ArrowLeft, CircleCheck, FileCheck2, Info, SearchX } from 'lucide-react';
import '../Risks/Risks.css';
import '../Vulnerabilities/Vulnerabilities.css';
import './Incidents.css';
import { Field, RiskModal } from '../Risks/RiskUi.jsx';
import { statuses } from '../../data/incidentsData.js';
import { incidentStore, useIncidentStore } from './incidentStore.js';
import { assetOf, clockOf, cx, durationText, formatDateTime, minutesBetween, nowIso, riskOf, statusLabel } from './incidentModel.js';
import { ClockTag, Provenance, SeverityTag, StatusTag } from './IncidentUi.jsx';

const Fact = ({ label, children, mono }) => <div><dt>{label}</dt><dd className={cx(mono && 'vn-mono')}>{children || children === 0 ? children : <span className="vn-dash">—</span>}</dd></div>;

export default function IncidentDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const { incidents } = useIncidentStore();
  const i = incidents.find((x) => String(x.id) === id);
  const from = params.get('from') ?? '';
  const back = `/incidents${from ? `?${from}` : ''}`;
  const titleRef = useRef(null);
  const [reportOpen, setReportOpen] = useState(false);
  useEffect(() => { titleRef.current?.focus({ preventScroll: true }); }, [id]);

  if (!i) {
    return (
      <div className="rk-page vn-page in-page vn-detail">
        <Link className="rk-back" to={back}><ArrowLeft size={15} aria-hidden="true" />Back to Incidents</Link>
        <h2 className="rk-title" ref={titleRef} tabIndex={-1}>Incident not found</h2>
        <div className="in-empty in-empty--filter">
          <span className="in-empty-icon"><SearchX size={24} aria-hidden="true" /></span>
          <h3>There is no incident {id} in this prototype session</h3>
          <p>Incidents only exist in this browser tab. Load the demo incidents or log a new one from the register.</p>
          <div className="in-empty-actions"><Link className="rk-button rk-button--primary" to="/incidents">Go to the register</Link></div>
        </div>
      </div>
    );
  }

  const clock = clockOf(i);
  const asset = assetOf(i.linkedAsset);
  const risk = riskOf(i.linkedRisk);
  const stepIndex = statuses.findIndex((s) => s.value === i.status);
  const timeline = [
    ['Detected', i.detectedAt], ['Logged', i.loggedAt], ['Contained', i.containedAt], ['Recovered', i.recoveredAt], ['Resolved', i.resolvedAt], ['Closed', i.closedAt],
  ];
  const move = (to) => {
    const patch = { status: to };
    if (to === 'RESOLVED' && !i.resolvedAt) patch.resolvedAt = nowIso();
    if (to === 'CLOSED' && !i.closedAt) patch.closedAt = nowIso();
    incidentStore.update(i.id, patch, `Status changed from ${statusLabel(i.status)} to ${statusLabel(to)} (prototype).`);
  };

  return (
    <div className="rk-page vn-page in-page vn-detail">
      <Link className="rk-back" to={back}><ArrowLeft size={15} aria-hidden="true" />Back to Incidents</Link>
      {location.state?.justLogged && <p className="rk-callout rk-callout--ok" role="status"><CircleCheck size={15} aria-hidden="true" /><span><strong>{i.ref} logged.</strong> It is in the register now and only exists in this browser tab.</span></p>}

      <section className="vn-hero" aria-labelledby="in-title">
        <div className="vn-hero-top">
          <div className="vn-hero-id">
            <span className="vn-ref">{i.ref}</span><SeverityTag severity={i.severity} /><StatusTag status={i.status} />
            {i.demo ? <span className="in-demo-flag">demo record</span> : <span className="in-demo-flag">logged in prototype</span>}
          </div>
          <h2 id="in-title" className="rk-title vn-detail-title" ref={titleRef} tabIndex={-1}>{i.title}</h2>
        </div>
        <div className="in-stepper-wrap">
          <div className="in-stepper-head"><h3>Status</h3><Provenance kind="proposal" /></div>
          <ol className="in-stepper" aria-label="Status">
            {statuses.map((s, n) => (
              <li key={s.value} className={cx(n < stepIndex && 'is-done', n === stepIndex && 'is-current')}>
                <button type="button" aria-current={n === stepIndex ? 'step' : undefined} disabled={n === stepIndex} onClick={() => move(s.value)}>
                  <span className="in-step-dot" aria-hidden="true">{n < stepIndex ? <CircleCheck size={14} /> : n + 1}</span>{s.label}
                </button>
              </li>
            ))}
          </ol>
          <p className="vn-small">The four statuses are production’s. Moving between them freely, and stamping Resolved/Closed times, is a prototype assumption: production’s transition rules were not observable.</p>
        </div>
      </section>

      {clock.reportable && (
        <section className={cx('rk-card in-clockcard', `is-${clock.state}`)} aria-labelledby="in-clock-h">
          <header className="rk-card-head">
            <div><h3 id="in-clock-h"><AlarmClock size={16} aria-hidden="true" /> Regulatory reporting</h3><p>{i.severity} incidents start a {i.severity === 'CRITICAL' ? '3' : '7'}-day reporting clock and a post-incident audit investigation.</p></div>
            <Provenance kind="stored" />
          </header>
          <dl className="rk-facts rk-card-body">
            <Fact label="Clock"><ClockTag incident={i} /></Fact>
            <Fact label="Reporting deadline">{formatDateTime(clock.deadline)}</Fact>
            <Fact label="Reported">{i.reportedAt ? formatDateTime(i.reportedAt) : null}</Fact>
            <Fact label="Regulator reference" mono>{i.regulatorRef}</Fact>
          </dl>
          {!i.reportedAt && <div className="rk-card-body"><button type="button" className="rk-button rk-button--primary in-fit" onClick={() => setReportOpen(true)}><FileCheck2 size={15} aria-hidden="true" />Record regulator report</button><span className="vn-small"> Design proposal: production stores “Reported at” and “Regulator reference”, but how they are entered was not observable.</span></div>}
        </section>
      )}

      <div className="vn-detail-grid">
        <section className="rk-card" aria-labelledby="in-details-h">
          <header className="rk-card-head"><h3 id="in-details-h">Incident details</h3><Provenance kind="form" /></header>
          <dl className="rk-facts rk-facts--two rk-card-body">
            <Fact label="Severity"><SeverityTag severity={i.severity} /></Fact>
            <Fact label="Status"><StatusTag status={i.status} /></Fact>
            <Fact label="Domain">{i.domain}</Fact>
            <Fact label="Affected System">{i.affectedSystem}</Fact>
            <Fact label="Owner">{i.owner}</Fact>
            <Fact label="Linked Risk">{risk ? <Link className="vn-chip-link" to={`/risks/${risk.ref}`}>{risk.label}</Link> : null}</Fact>
            <Fact label="Affected Asset">{asset ? <>{asset.name} <span className="vn-sub-inline">{asset.ref} · {asset.criticality}</span></> : null}</Fact>
            <Fact label="Vendors involved">{i.vendors.length ? i.vendors.join(', ') : null}</Fact>
            <Fact label="Tags">{i.tags.length ? i.tags.join(', ') : null}</Fact>
          </dl>
          <div className="rk-card-body"><h4 className="in-subhead">Description</h4><p className="rk-text">{i.description || <span className="vn-dash">No description yet.</span>}</p></div>
        </section>

        <section className="rk-card" aria-labelledby="in-timeline-h">
          <header className="rk-card-head"><h3 id="in-timeline-h">Response timeline</h3><Provenance kind="stored" /></header>
          <div className="rk-card-body">
            <ol className="in-timeline">
              {timeline.map(([label, at]) => <li key={label} className={cx(at ? 'is-done' : 'is-pending')}><strong>{label}</strong><span>{at ? formatDateTime(at) : 'Not yet'}</span></li>)}
            </ol>
            <dl className="rk-facts rk-facts--two">
              <Fact label="Time to contain">{durationText(minutesBetween(i.detectedAt ?? i.loggedAt, i.containedAt))}</Fact>
              <Fact label="Time to recover">{durationText(minutesBetween(i.detectedAt ?? i.loggedAt, i.recoveredAt))}</Fact>
            </dl>
            <p className="vn-small">Detected, Contained, Recovered and the minute counts are export columns in production; the screens that set them were not observable, so they are read-only here.</p>
          </div>
        </section>

        <section className="rk-card" aria-labelledby="in-impact-h">
          <header className="rk-card-head"><h3 id="in-impact-h">Impact</h3><Provenance kind="stored" /></header>
          <dl className="rk-facts rk-facts--two rk-card-body">
            <Fact label="Records affected">{i.recordsAffected}</Fact>
            <Fact label="Downtime">{i.downtimeMinutes != null ? durationText(i.downtimeMinutes) : null}</Fact>
            <Fact label="Estimated cost">{i.estimatedCost}</Fact>
            <Fact label="Failed control">{i.linkedControl}</Fact>
            <div className="is-wide"><dt>Lessons learned</dt><dd>{i.lessonsLearned || <span className="vn-dash">—</span>}</dd></div>
          </dl>
        </section>

        <Notes incident={i} />
      </div>

      {reportOpen && <ReportDialog incident={i} onClose={() => setReportOpen(false)} />}
    </div>
  );
}

function Notes({ incident: i }) {
  const uid = useId();
  const [text, setText] = useState('');
  return (
    <section className="rk-card" aria-labelledby={`${uid}-h`}>
      <header className="rk-card-head"><h3 id={`${uid}-h`}>Response notes</h3><Provenance kind="proposal" /></header>
      <div className="rk-card-body">
        <form className="rk-comment-form" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { incidentStore.addNote(i.id, text.trim()); setText(''); } }}>
          <label className="rk-field-label" htmlFor={`${uid}-t`}>Add a note</label>
          <textarea id={`${uid}-t`} rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="What was done, by whom, and what is next." />
          <button type="submit" className="rk-button rk-button--primary rk-button--sm" disabled={!text.trim()}>Add note</button>
        </form>
        {i.notes.length ? (
          <ol className="rk-timeline rk-timeline--local">{i.notes.map((n) => <li key={n.id}><strong>{n.kind === 'event' ? n.text : n.by}</strong>{n.kind !== 'event' && <span>{n.text}</span>}<time dateTime={n.at}>{formatDateTime(n.at)}</time></li>)}</ol>
        ) : <p className="vn-small">No notes yet. Notes stay in this browser tab.</p>}
      </div>
    </section>
  );
}

function ReportDialog({ incident: i, onClose }) {
  const uid = useId();
  const [ref, setRef] = useState('');
  const [error, setError] = useState('');
  return (
    <RiskModal className="vn-modal" size="sm" title={`Record regulator report for ${i.ref}`} description="Design proposal. Production stores the report time and regulator reference; this is one way to capture them." onClose={onClose}
      footer={<><button type="button" className="rk-button" onClick={onClose}>Cancel</button><button type="button" className="rk-button rk-button--primary" onClick={() => { if (!ref.trim()) { setError('Enter the reference the regulator gave you.'); document.getElementById(`${uid}-r`)?.focus(); return; } incidentStore.update(i.id, { reportedAt: nowIso(), regulatorRef: ref.trim() }, `Reported to the regulator as ${ref.trim()} (prototype).`); onClose(); }}>Record report</button></>}>
      <Field id={`${uid}-r`} label="Regulator reference" required error={error}>
        <input id={`${uid}-r`} value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. REG-2026-0042" aria-required="true" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${uid}-r-error` : undefined} data-autofocus />
      </Field>
      <p className="rk-local-hint"><Info size={13} aria-hidden="true" />The report time is recorded as now ({formatDateTime(nowIso())}). Nothing is sent anywhere.</p>
    </RiskModal>
  );
}
