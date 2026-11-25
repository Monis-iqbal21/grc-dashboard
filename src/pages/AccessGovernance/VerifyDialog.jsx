import { useEffect, useRef, useState } from 'react';
import { CircleCheck, Fingerprint, Loader2 } from 'lucide-react';
import { GovModal } from './GovUi.jsx';
import { formatDate, formatTime, plural, simulateChain } from './govModel.js';

export function VerifyDialog({ events, onClose, onDone }) {
  const [phase, setPhase] = useState('intro');
  const [result, setResult] = useState(null);
  const timer = useRef(null);
  const resultRef = useRef(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { if (phase === 'done') resultRef.current?.focus(); }, [phase]);

  const run = () => {
    setPhase('running');
    timer.current = window.setTimeout(() => {
      const chain = simulateChain(events);
      // Recompute once more and compare, standing in for "stored hash equals recomputed hash".
      const ok = simulateChain(events).head === chain.head;
      const out = { ...chain, ok, at: new Date().toISOString() };
      setResult(out);
      setPhase('done');
      onDone(out);
    }, 900);
  };

  return (
    <GovModal
      title="Verify tamper-evidence"
      eyebrow={<span className="gov-proposed">Local simulation</span>}
      description="Checks that no audit event has been changed, removed or reordered since it was written."
      size="sm"
      onClose={onClose}
      footer={phase === 'done'
        ? <button type="button" className="gov-button gov-button--primary" onClick={onClose}>Done</button>
        : <>
          <button type="button" className="gov-button" onClick={onClose}>Cancel</button>
          <button type="button" className="gov-button gov-button--primary" onClick={run} disabled={phase === 'running'} data-autofocus>
            {phase === 'running' ? <Loader2 size={15} className="gov-spin" aria-hidden="true" /> : <Fingerprint size={15} aria-hidden="true" />}
            {phase === 'running' ? 'Checking…' : 'Run local check'}
          </button>
        </>}
    >
      <div className="gov-prose" aria-live="polite">
        {phase !== 'done' && (
          <>
            <p>Each event in a tamper-evident trail carries a fingerprint of the event before it. Re-computing the chain shows whether any link was altered.</p>
            <p>This prototype runs a <strong>simple, non-cryptographic checksum</strong> over the {plural(events.length, 'event')} currently shown on this page. It does not contact production and does not prove anything about the real NVector audit trail.</p>
          </>
        )}
        {phase === 'running' && <p className="gov-muted">Re-computing {plural(events.length, 'link')}…</p>}
        {phase === 'done' && result && (
          <div className="gov-verify-result" id="verify-result" ref={resultRef} tabIndex={-1}>
            <CircleCheck size={22} aria-hidden="true" />
            <div>
              <strong>Chain intact (local demo)</strong>
              <p>All {plural(result.count, 'event')} link correctly, from {formatDate(result.first)} to {formatDate(result.last)}.</p>
              <p className="gov-sub">Demo checksum {result.head}, checked {formatTime(result.at)}. Not a cryptographic verification.</p>
            </div>
          </div>
        )}
      </div>
    </GovModal>
  );
}
