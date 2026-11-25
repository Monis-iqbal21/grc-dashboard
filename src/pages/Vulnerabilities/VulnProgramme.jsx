import { useId, useMemo, useState } from 'react';
import { AlarmClock, ChevronDown, Info, Pencil, TriangleAlert } from 'lucide-react';
import { severities, slaDefaults } from '../../data/vulnerabilitiesData.js';
import { addDays, cx, daysBetween, dueOf, isOpen, plural, slaOf, todayIso } from './vulnModel.js';
import { vulnStore } from './vulnStore.js';

const PERIODS = [['90', 'Last 90 days'], ['180', 'Last 6 months'], ['365', 'Last year'], ['730', 'Last 2 years']];
const closedAt = (f) => f.remediatedAt ?? (['risk_accepted', 'false_positive'].includes(f.status) ? f.updatedAt : null);

function monthsBetween(from, to) {
  const out = []; let y = +from.slice(0, 4); let m = +from.slice(5, 7);
  const ey = +to.slice(0, 4); const em = +to.slice(5, 7);
  while (y < ey || (y === ey && m <= em)) { out.push(`${y}-${String(m).padStart(2, '0')}`); m += 1; if (m > 12) { m = 1; y += 1; } }
  return out;
}

export function VulnProgramme({ findings, policy, params, update }) {
  const period = PERIODS.some(([v]) => v === params.get('period')) ? params.get('period') : '180';
  const to = todayIso();
  const from = addDays(to, -Number(period));
  const m = useMemo(() => {
    const inPeriod = (iso) => iso && iso >= from && iso <= to;
    const closed = findings.filter((f) => !isOpen(f) && inPeriod(closedAt(f)));
    const remediated = closed.filter((f) => f.remediatedAt);
    const days = (f) => daysBetween(f.firstSeen, f.remediatedAt);
    const mean = (list) => (list.length ? Math.round(list.reduce((s, f) => s + days(f), 0) / list.length) : null);
    const withDeadline = closed.filter((f) => dueOf(f, policy));
    const onTime = (list) => list.filter((f) => closedAt(f) <= dueOf(f, policy));
    const reopened = findings.filter((f) => f.status === 'reopened');
    const open = findings.filter(isOpen);
    const age = (f) => daysBetween(f.firstSeen, to);
    const buckets = [['0-30 days', 0, 30], ['31-60 days', 31, 60], ['61-90 days', 61, 90], ['Over 90 days', 91, Infinity]].map(([label, lo, hi]) => {
      const list = open.filter((f) => age(f) >= lo && age(f) <= hi);
      return { label, count: list.length, severe: list.filter((f) => ['critical', 'high'].includes(f.severity)).length };
    });
    const months = monthsBetween(from.slice(0, 7), to.slice(0, 7)).map((key) => ({
      key, opened: findings.filter((f) => (f.firstSeen ?? '').startsWith(key)).length, closed: findings.filter((f) => (closedAt(f) ?? '').startsWith(key)).length,
    })).filter((x, i, a) => x.opened || x.closed || i === a.length - 1);
    const oldest = open.map((f) => f.firstSeen).sort()[0];
    return {
      mttr: mean(remediated), remediatedCount: remediated.length,
      compliance: withDeadline.length ? Math.round((onTime(withDeadline).length / withDeadline.length) * 100) : null, withDeadline: withDeadline.length,
      reopened: reopened.length, everClosed: remediated.length + reopened.length,
      overdue: open.filter((f) => slaOf(f, policy).state === 'breached').length, open: open.length,
      bySeverity: severities.map((s) => {
        const r = remediated.filter((f) => f.severity === s.value); const c = withDeadline.filter((f) => f.severity === s.value);
        return { ...s, remediated: r.length, mean: mean(r), closed: c.length, onTime: onTime(c).length };
      }),
      buckets, months, oldest,
    };
  }, [findings, policy, from, to]);

  const maxBucket = Math.max(1, ...m.buckets.map((b) => b.count));
  const maxMonth = Math.max(1, ...m.months.flatMap((x) => [x.opened, x.closed]));

  return (
    <div className="vn-programme">
      <div className="vn-prog-bar">
        <p className="vn-range"><time dateTime={from}>{from}</time> to <time dateTime={to}>{to}</time></p>
        <label className="rk-group" htmlFor="vn-period">Period
          <span className="rk-select">
            <select id="vn-period" value={period} onChange={(e) => update({ period: e.target.value === '180' ? '' : e.target.value })}>
              {PERIODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </span>
        </label>
      </div>

      <dl className="vn-kpis">
        <div className="vn-kpi"><dt>Mean time to remediate</dt><dd><strong>{m.mttr == null ? '—' : `${m.mttr}d`}</strong><span>Remediated findings only</span></dd></div>
        <div className="vn-kpi"><dt>SLA compliance</dt><dd><strong>{m.compliance == null ? '—' : `${m.compliance}%`}</strong><span>of {m.withDeadline} closed with a deadline</span></dd></div>
        <div className="vn-kpi"><dt>Reopen rate</dt><dd><strong>{m.everClosed ? `${Math.round((m.reopened / m.everClosed) * 100)}%` : '—'}</strong><span>{m.reopened} of {m.everClosed} came back</span></dd></div>
        <div className={cx('vn-kpi', 'vn-kpi--link', m.overdue && 'is-over')}>
          <dt>Overdue now</dt>
          <dd><strong>{m.overdue}</strong><span>{m.open} open</span>
            <button type="button" className="rk-link" onClick={() => update({ view: '', card: 'breached', period: '' })}><AlarmClock size={13} aria-hidden="true" />Show overdue findings</button>
          </dd>
        </div>
      </dl>

      <div className="vn-prog-grid">
        <section className="rk-card" aria-labelledby="vn-ttr">
          <header className="rk-card-head"><div><h3 id="vn-ttr">Time to remediate, by severity</h3><p>Counted from first-seen to the first time it was marked remediated. Only findings that closed are in here, so read it beside the aging buckets — a register that never closes anything has a flattering MTTR.</p></div></header>
          <div className="rk-card-body">
            <table className="vn-mini-table">
              <thead><tr><th scope="col">Severity</th><th scope="col" className="vn-num">Remediated</th><th scope="col" className="vn-num">Mean days</th></tr></thead>
              <tbody>{m.bySeverity.map((s) => <tr key={s.value}><th scope="row">{s.label}</th><td className="vn-num">{s.remediated}</td><td className="vn-num">{s.mean ?? '—'}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
        <section className="rk-card" aria-labelledby="vn-slac">
          <header className="rk-card-head"><div><h3 id="vn-slac">SLA compliance, by severity</h3><p>Of the findings closed in this period that had a deadline, the share closed on or before it. An open finding is in neither half — it has not passed or failed yet.</p></div></header>
          <div className="rk-card-body">
            <table className="vn-mini-table">
              <thead><tr><th scope="col">Severity</th><th scope="col" className="vn-num">Closed</th><th scope="col" className="vn-num">On time</th><th scope="col" className="vn-num">%</th></tr></thead>
              <tbody>{m.bySeverity.map((s) => <tr key={s.value}><th scope="row">{s.label}</th><td className="vn-num">{s.closed}</td><td className="vn-num">{s.onTime}</td><td className="vn-num">{s.closed ? `${Math.round((s.onTime / s.closed) * 100)}%` : '—'}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
        <section className="rk-card" aria-labelledby="vn-age">
          <header className="rk-card-head"><div><h3 id="vn-age">How long the open findings have been open</h3><p>The check on mean-time-to-remediate. Everything here is still open, so none of it is in that average.</p></div></header>
          <div className="rk-card-body">
            <ul className="vn-hbars" aria-label="Open findings by age">
              {m.buckets.map((b) => (
                <li key={b.label}>
                  <span className="vn-hbar-label">{b.label}</span>
                  <span className="vn-hbar-track" aria-hidden="true"><i style={{ width: `${(b.count / maxBucket) * 100}%` }} title={`${b.label}: ${plural(b.count, 'finding')}`} /></span>
                  <span className="vn-hbar-value">{b.count}{b.severe > 0 && <em>{b.severe} critical/high</em>}</span>
                </li>
              ))}
            </ul>
            <p className="vn-small">{m.oldest ? `Oldest open finding first seen ${m.oldest}.` : 'Nothing is open.'}</p>
          </div>
        </section>
        <section className="rk-card" aria-labelledby="vn-oc">
          <header className="rk-card-head"><div><h3 id="vn-oc">Opened and closed, by month</h3><p>Direction rather than level. A register can be large and improving, and only the two series together show which.</p></div></header>
          <div className="rk-card-body">
            <ul className="vn-legend" aria-hidden="true"><li><i className="vn-swatch vn-swatch--opened" />Opened</li><li><i className="vn-swatch vn-swatch--closed" />Closed</li></ul>
            <ol className="vn-months">
              {m.months.map((x) => (
                <li key={x.key}>
                  <span className="vn-month-label">{x.key}</span>
                  <div className="vn-month-bars">
                    <span className="vn-mbar vn-mbar--opened" title={`${x.key}: ${x.opened} opened`}><i style={{ width: `${(x.opened / maxMonth) * 100}%` }} /><b>{x.opened} opened</b></span>
                    <span className="vn-mbar vn-mbar--closed" title={`${x.key}: ${x.closed} closed`}><i style={{ width: `${(x.closed / maxMonth) * 100}%` }} /><b>{x.closed} closed</b></span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
      <SlaWindows policy={policy} />
    </div>
  );
}

function SlaWindows({ policy }) {
  const uid = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({});
  const [business, setBusiness] = useState(policy.businessDays);
  const [error, setError] = useState('');
  const start = () => { setDraft(Object.fromEntries(severities.map((s) => [s.value, policy.custom && policy.windows[s.value] !== slaDefaults[s.value] ? String(policy.windows[s.value]) : '']))); setBusiness(policy.businessDays); setError(''); setEditing(true); };
  const save = () => {
    const bad = Object.entries(draft).find(([, v]) => v !== '' && (!/^\d+$/.test(v) || +v < 1 || +v > 3650));
    if (bad) { setError(`${severities.find((s) => s.value === bad[0]).label}: use a whole number of days from 1 to 3650, or leave it blank for the default.`); document.getElementById(`${uid}-${bad[0]}`)?.focus(); return; }
    const windows = Object.fromEntries(severities.map((s) => [s.value, draft[s.value] ? Number(draft[s.value]) : slaDefaults[s.value]]));
    vulnStore.setPolicy({ windows, businessDays: business, custom: Object.values(draft).some(Boolean) || business });
    setEditing(false);
  };
  return (
    <section className="rk-card vn-sla-card" aria-labelledby={`${uid}-h`}>
      <header className="rk-card-head">
        <div><h3 id={`${uid}-h`}>Remediation windows (SLA)</h3><p>Days from when a finding was first seen. A finding with no severity gets no deadline — a date derived from a grade nobody set is a date nobody agreed to.</p></div>
        {!editing && <button type="button" className="rk-button rk-button--sm" onClick={start}><Pencil size={14} aria-hidden="true" />Edit windows</button>}
      </header>
      <div className="rk-card-body">
        {!editing ? (
          <>
            <dl className="vn-windows">{severities.map((s) => <div key={s.value} className={`vn-window--${s.value}`}><dt>{s.label}</dt><dd><strong>{policy.windows[s.value]}</strong> d</dd></div>)}</dl>
            <p className="vn-small">{policy.businessDays ? 'Business days (weekends skipped)' : 'Calendar days'} · {policy.custom ? 'set for this organisation (prototype)' : 'the house defaults, not set for this organisation'}</p>
          </>
        ) : (
          <div className="vn-window-form">
            <div className="vn-window-inputs">
              {severities.map((s) => (
                <div key={s.value} className="rk-field">
                  <label className="rk-field-label" htmlFor={`${uid}-${s.value}`}>{s.label}</label>
                  <input id={`${uid}-${s.value}`} type="number" min="1" max="3650" inputMode="numeric" placeholder={String(slaDefaults[s.value])} value={draft[s.value]} onChange={(e) => setDraft((d) => ({ ...d, [s.value]: e.target.value }))} aria-describedby={`${uid}-help`} />
                </div>
              ))}
            </div>
            <p className="vn-small" id={`${uid}-help`}>Leave a field blank to use the default shown in it.</p>
            <label className="rk-check"><input type="checkbox" checked={business} onChange={(e) => setBusiness(e.target.checked)} /><span>Count business days (weekends skipped)</span></label>
            <p className="rk-callout rk-callout--warn"><TriangleAlert size={15} aria-hidden="true" /><span>Saving recalculates every finding&apos;s deadline, including ones people are already working to. Dates typed by hand are left alone.</span></p>
            {error && <p className="rk-field-error" role="alert"><TriangleAlert size={12} aria-hidden="true" />{error}</p>}
            <div className="vn-window-actions">
              <p className="rk-local-hint"><Info size={13} aria-hidden="true" />Prototype only: changes local deadlines.</p>
              <button type="button" className="rk-button" onClick={() => setEditing(false)}>Cancel</button>
              <button type="button" className="rk-button rk-button--primary" onClick={save}>Save policy</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
