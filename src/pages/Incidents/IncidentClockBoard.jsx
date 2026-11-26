import { Link } from 'react-router-dom';
import { AlarmClock } from 'lucide-react';
import { clockOf, cx, formatDateTime, isOpen, plural } from './incidentModel.js';
import { SeverityTag } from './IncidentUi.jsx';

/**
 * Regulatory reporting clocks: the page's signature element. Production states that CRITICAL incidents
 * start a 3-day clock and HIGH a 7-day clock. Each open, unreported incident shows how much of its window
 * is used, so the one that breaches first is always at the top.
 */
export function IncidentClockBoard({ incidents, search }) {
  const live = incidents.filter((i) => isOpen(i)).map((i) => ({ i, c: clockOf(i) })).filter(({ c }) => c.reportable && !['reported', 'late'].includes(c.state))
    .sort((a, b) => (a.c.left ?? -1e9) - (b.c.left ?? -1e9));
  const breached = live.filter(({ c }) => c.breached).length;
  return (
    <section className="in-board" aria-labelledby="in-board-title">
      <div className="in-board-head">
        <h3 id="in-board-title"><AlarmClock size={16} aria-hidden="true" />Regulatory reporting clocks</h3>
        <p>{live.length ? <>{plural(live.length, 'reportable incident')} {live.length === 1 ? 'is' : 'are'} waiting to be reported{breached ? <>; <strong className="in-breach-count">{breached} past the deadline</strong></> : ''}.</> : 'No open incident has a running reporting clock.'}</p>
      </div>
      {live.length > 0 && (
        <ol className="in-clocks">
          {live.map(({ i, c }) => {
            const used = Math.min(100, Math.max(0, ((c.total - Math.max(c.left, 0)) / c.total) * 100));
            return (
              <li key={i.id} className={cx('in-clockrow', `is-${c.state}`)}>
                <div className="in-clockrow-id">
                  <span className="vn-ref">{i.ref}</span>
                  <Link to={`/incidents/${i.id}${search ? `?from=${encodeURIComponent(search)}` : ''}`}>{i.title}</Link>
                </div>
                <SeverityTag severity={i.severity} />
                <div className="in-meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(used)} aria-label={`${i.ref}: ${Math.round(used)}% of the ${i.severity === 'CRITICAL' ? '3' : '7'}-day reporting window used`}>
                  <span style={{ width: `${used}%` }} />
                </div>
                <div className="in-clockrow-time">
                  <strong>{c.text}</strong>
                  <small>Due {formatDateTime(c.deadline)}</small>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <p className="in-board-foot">Clock lengths are from production (CRITICAL 3 days, HIGH 7 days, counted from when the incident is logged). Treating a report as done once “Reported” is set is a prototype assumption.</p>
    </section>
  );
}
