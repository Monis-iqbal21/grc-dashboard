import { useMemo } from 'react';
import { cx, plural } from './riskModel.js';

/**
 * Likelihood × impact matrix with the appetite line drawn through it.
 * Cells are shaded by whether their score sits above the global appetite threshold (verified rule:
 * "residual above the line is BREACHED"), not by severity bands, whose boundaries are unverified.
 * Only occupied cells are focusable, so the matrix adds at most one tab stop per populated score.
 */
export function RiskPosture({ risks, threshold, stats, activeCell, onPickCell }) {
  const counts = useMemo(() => {
    const map = new Map();
    risks.forEach((r) => {
      const key = `${r.likelihood}-${r.impact}`;
      map.set(key, [...(map.get(key) ?? []), r.id]);
    });
    return map;
  }, [risks]);
  const above = (l, i) => l * i > threshold;

  return (
    <section className="rk-posture" aria-labelledby="rk-posture-title">
      <div className="rk-matrix-wrap">
        <h3 id="rk-posture-title" className="rk-posture-title">Risk posture</h3>
        <div className="rk-matrix" role="group" aria-label={`Likelihood by impact. Scores above ${threshold} are above appetite.`}>
          {[5, 4, 3, 2, 1].map((impact) => (
            <div key={impact} className="rk-matrix-row">
              <span className="rk-matrix-axis" aria-hidden="true">{impact}</span>
              {[1, 2, 3, 4, 5].map((l) => {
                const ids = counts.get(`${l}-${impact}`) ?? [];
                const score = l * impact;
                const over = above(l, impact);
                // Draw the appetite line on edges where an above-appetite cell meets a within-appetite one.
                const edges = over ? cx(l > 1 && !above(l - 1, impact) && 'edge-left', impact > 1 && !above(l, impact - 1) && 'edge-bottom') : '';
                const label = `Likelihood ${l}, impact ${impact}, score ${score}, ${over ? 'above' : 'within'} appetite, ${plural(ids.length, 'risk')}${ids.length ? `: ${ids.join(', ')}` : ''}`;
                const active = activeCell === `${l}-${impact}`;
                return (
                  <div key={l} className={cx('rk-cell', over ? 'is-over' : 'is-within', edges, ids.length && 'has-risks', active && 'is-active')} style={{ '--heat': score / 25 }}>
                    {ids.length ? (
                      <button type="button" aria-label={label} aria-pressed={active} title={`${ids.join(', ')} · score ${score}`} onClick={() => onPickCell(l, impact)}>
                        <span>{ids.length}</span>
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
          <div className="rk-matrix-row rk-matrix-foot" aria-hidden="true">
            <span className="rk-matrix-axis" />
            {[1, 2, 3, 4, 5].map((l) => <span key={l} className="rk-matrix-axis">{l}</span>)}
          </div>
        </div>
        <div className="rk-matrix-legend" aria-hidden="true">
          <span className="rk-axis-label rk-axis-x">Likelihood →</span>
          <span className="rk-axis-label rk-axis-y">Impact ↑</span>
        </div>
      </div>

      <div className="rk-posture-summary">
        <div className={cx('rk-posture-headline', stats.above ? 'is-over' : 'is-ok')}>
          <strong>{stats.above}</strong>
          <span>
            {stats.above ? `${stats.above === 1 ? 'risk is' : 'risks are'} above appetite` : 'risks above appetite'}
            <small>{stats.above ? stats.aboveIds.join(', ') : `Every residual score is at or below ${threshold}`}</small>
          </span>
        </div>
        <dl className="rk-posture-stats">
          <div><dt>Risks</dt><dd>{stats.total}</dd></div>
          <div><dt>Open</dt><dd>{stats.open}</dd></div>
          <div><dt>Mitigating</dt><dd>{stats.mitigating}</dd></div>
          <div><dt>Accepted</dt><dd>{stats.accepted}</dd></div>
          <div><dt>High</dt><dd>{stats.high}</dd></div>
        </dl>
        <p className="rk-posture-note"><span className="rk-key rk-key--over" aria-hidden="true" />Above appetite (score &gt; {threshold})<span className="rk-key rk-key--within" aria-hidden="true" />Within appetite<span className="rk-key rk-key--line" aria-hidden="true" />Appetite line. Select a cell to filter.</p>
      </div>
    </section>
  );
}
