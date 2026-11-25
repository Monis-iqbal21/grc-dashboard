import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cx, isOpen, plural, severityLabel, severityRank, slaOf } from './vulnModel.js';

/**
 * The remediation runway: every open finding placed by days left on its SLA, with "today" as the
 * fixed line. Overdue work sits left of the line. Each marker is a link with a full text label, so
 * position and colour are never the only carriers of meaning.
 */
export function VulnRunway({ findings, policy, summary, search }) {
  const trackRef = useRef(null);
  const [trackWidth, setTrackWidth] = useState(800);
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setTrackWidth(entry.contentRect.width || 800));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const items = findings.filter(isOpen).map((f) => ({ f, sla: slaOf(f, policy) })).filter((x) => x.sla.days != null);
  const min = Math.min(-14, ...items.map((x) => x.sla.days));
  const max = Math.max(45, ...items.map((x) => x.sla.days));
  const pos = (d) => ((d - min) / (max - min)) * 100;
  const sorted = [...items].sort((a, b) => a.sla.days - b.sla.days || severityRank[b.f.severity] - severityRank[a.f.severity]);
  // Stagger markers onto lanes so labels never collide. A label is ~96px wide; markers past 62%
  // put their label on the left of the dot, so their footprint extends the other way.
  const span = (100 * 100) / Math.max(trackWidth, 1);
  const lanes = [];
  const placed = sorted.map((x) => {
    const p = pos(x.sla.days);
    const flip = p > 62;
    const [a, b] = flip ? [p - span, p] : [p, p + span];
    let lane = lanes.findIndex((used) => used.every(([u, v]) => b < u || a > v));
    if (lane === -1) { lane = lanes.length; lanes.push([]); }
    lanes[lane].push([a, b]);
    return { ...x, p, lane, flip };
  });
  const laneCount = Math.max(1, lanes.length);
  const breached = items.filter((x) => x.sla.state === 'breached');
  const next = sorted.find((x) => x.sla.days >= 0);
  const ticks = [min, 0, 7, 30, max].filter((v, i, a) => v >= min && v <= max && a.indexOf(v) === i);

  return (
    <section className="vn-runway" aria-labelledby="vn-runway-title">
      <div className="vn-runway-head">
        <div>
          <h3 id="vn-runway-title" className="vn-runway-title">Remediation runway</h3>
          <p className="vn-runway-lede">
            <strong className={cx(breached.length ? 'is-over' : 'is-ok')}>{breached.length}</strong>
            <span>{breached.length === 1 ? 'finding is past its deadline' : 'findings are past their deadline'}{next && <>; next due: <b>{next.f.ref}</b> in {plural(next.sla.days, 'day')}</>}.</span>
          </p>
        </div>
        <dl className="vn-runway-facts">
          <div><dt>Active</dt><dd>{summary.active}</dd></div>
          <div><dt>SLA breached</dt><dd>{summary.breached}</dd></div>
          <div><dt>Known exploited</dt><dd>{summary.kev}</dd></div>
        </dl>
      </div>
      {items.length ? (
        <div className="vn-track-wrap">
          <div className="vn-track" ref={trackRef} style={{ '--lanes': laneCount }}>
            <div className="vn-zone vn-zone--over" style={{ width: `${pos(0)}%` }} aria-hidden="true"><span>Overdue</span></div>
            <div className="vn-today" style={{ left: `${pos(0)}%` }} aria-hidden="true"><span>Today</span></div>
            <ol className="vn-markers" aria-label="Open findings by days to SLA deadline">
              {placed.map(({ f, sla, p, lane, flip }) => (
                <li key={f.id} className={cx('vn-marker', `vn-marker--${f.severity}`, sla.state === 'breached' && 'is-over', flip && 'is-flip')} style={{ left: `${p}%`, '--lane': lane }}>
                  <Link to={`/vulnerabilities/${f.id}${search ? `?from=${encodeURIComponent(search)}` : ''}`} aria-label={`${f.ref}, ${severityLabel(f.severity)}, ${sla.text}`}>
                    <i aria-hidden="true" /><span className="vn-marker-ref">{f.ref}</span><span className="vn-marker-sla">{sla.text}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
          <div className="vn-axis" aria-hidden="true">
            {ticks.map((t) => <span key={t} style={{ left: `${pos(t)}%` }}>{t === 0 ? '0' : t > 0 ? `+${t}d` : `${t}d`}</span>)}
          </div>
        </div>
      ) : <p className="vn-runway-empty">No open finding has a deadline.</p>}
    </section>
  );
}
