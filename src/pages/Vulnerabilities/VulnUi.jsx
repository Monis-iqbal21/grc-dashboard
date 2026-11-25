import { useEffect, useId, useRef, useState } from 'react';
import { AlarmClock, CircleCheck, CircleDot, Clock3, MoreHorizontal, ShieldAlert, TimerOff } from 'lucide-react';
import { cx, severityLabel, statusLabel } from './vulnModel.js';

/** Severity always carries its word, never colour alone. */
export function SeverityChip({ severity }) {
  const label = severityLabel(severity) || 'Not set';
  return <span className={cx('vn-sev', `vn-sev--${severity || 'none'}`)}><i aria-hidden="true" />{label}</span>;
}

const statusIcon = { open: CircleDot, reopened: CircleDot, in_progress: Clock3, pending_retest: Clock3, remediated: CircleCheck, risk_accepted: CircleCheck, false_positive: CircleCheck };
export function StatusChip({ status }) {
  const Icon = statusIcon[status] ?? CircleDot;
  return <span className={cx('vn-status', `vn-status--${status}`)}><Icon size={12} aria-hidden="true" />{statusLabel(status)}</span>;
}

export function SlaPill({ sla }) {
  const Icon = sla.state === 'breached' ? AlarmClock : sla.state === 'none' || sla.state === 'closed' ? TimerOff : Clock3;
  return <span className={cx('vn-sla', `vn-sla--${sla.state}`)}><Icon size={12} aria-hidden="true" />{sla.text}</span>;
}

export function KevFlag({ kev, epss }) {
  if (kev) return <span className="vn-kev"><ShieldAlert size={12} aria-hidden="true" />KEV</span>;
  if (epss != null) return <span className="vn-epss">EPSS {epss}</span>;
  return <span className="vn-dash" aria-label="No exploit data">—</span>;
}

export function PriorityValue({ priority, large }) {
  if (priority.score == null) return <span className={cx('vn-priority', 'is-unverified', large && 'is-large')} title="One or more factors use values production never showed, so the score is not guessed.">Unverified</span>;
  return <span className={cx('vn-priority', large && 'is-large')}>{priority.score}</span>;
}

/** Row actions menu: one tab stop per row; labelled with the finding reference. */
export function RowMenu({ label, items, onSelect }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const trigger = useRef(null);
  const menuId = useId();
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey, true);
    wrap.current?.querySelector('[role="menuitem"]')?.focus();
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey, true); };
  }, [open]);
  const onMenuKey = (e) => {
    const options = [...wrap.current.querySelectorAll('[role="menuitem"]')];
    const i = options.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); options[(i + 1) % options.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); options[(i - 1 + options.length) % options.length].focus(); }
    if (e.key === 'Home') { e.preventDefault(); options[0].focus(); }
    if (e.key === 'End') { e.preventDefault(); options.at(-1).focus(); }
    if (e.key === 'Tab') setOpen(false);
  };
  return (
    <div className="vn-rowmenu" ref={wrap}>
      <button ref={trigger} type="button" className="vn-icon-btn" aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined} onClick={() => setOpen((v) => !v)}>
        <MoreHorizontal size={17} aria-hidden="true" />
      </button>
      {open && (
        <div className="vn-menu" role="menu" id={menuId} aria-label={label} onKeyDown={onMenuKey}>
          {items.map((item) => item.divider ? <div key={item.key} className="vn-menu-sep" role="separator" /> : (
            <button key={item.value} type="button" role="menuitem" tabIndex={-1} className={cx(item.danger && 'is-danger')} onClick={() => { setOpen(false); trigger.current?.focus(); onSelect(item.value); }}>
              {item.icon && <item.icon size={15} aria-hidden="true" />}<span>{item.label}</span>{item.hint && <small>{item.hint}</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
