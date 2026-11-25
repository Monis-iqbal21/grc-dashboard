import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleCheck, ChevronDown, CircleDot, Info, ShieldAlert, ShieldCheck, TriangleAlert, X } from 'lucide-react';
import { bandOf, cx, statusLabel } from './riskModel.js';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const stack = [];

/** Dialog shell (centred; full-screen sheet on phones). Traps focus, closes on Escape, restores focus. */
export function RiskModal({ title, eyebrow, description, onClose, children, footer, size = 'md', className }) {
  const titleId = useId();
  const descId = useId();
  const ref = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });
  useEffect(() => {
    const modal = ref.current;
    const token = { modal };
    stack.push(token);
    const root = document.getElementById('root');
    if (root) root.inert = true;
    const previous = document.activeElement;
    (modal.querySelector('[data-autofocus]') ?? modal.querySelector('h2'))?.focus();
    const onKeyDown = (event) => {
      if (stack.at(-1) !== token) return;
      if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); onCloseRef.current(); }
      if (event.key === 'Tab') {
        const items = [...modal.querySelectorAll(FOCUSABLE)].filter((item) => item.offsetParent !== null);
        if (!items.length) return;
        if (event.shiftKey && (document.activeElement === items[0] || !modal.contains(document.activeElement))) { event.preventDefault(); items.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      stack.splice(stack.indexOf(token), 1);
      if (root && !stack.length) root.inert = false;
      if (previous?.isConnected && previous !== document.body) previous.focus({ preventScroll: true });
      else if (!stack.length) document.querySelector('.rk-page .rk-title')?.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className="rk-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descId : undefined} className={cx('rk-modal', `rk-modal--${size}`, className)}>
        <header className="rk-modal-head">
          <div className="rk-modal-titles">
            {eyebrow && <div className="rk-modal-eyebrow">{eyebrow}</div>}
            <h2 id={titleId} tabIndex={-1}>{title}</h2>
            {description && <p id={descId}>{description}</p>}
          </div>
          <button className="rk-icon-button" type="button" aria-label="Close" onClick={onClose}><X size={17} aria-hidden="true" /></button>
        </header>
        <div className="rk-modal-body">{children}</div>
        {footer && <footer className="rk-modal-foot">{footer}</footer>}
      </section>
    </div>,
    document.body,
  );
}

/** Consequential-action confirmation. `ackLabel` adds a required checkbox for destructive steps. */
export function ConfirmDialog({ title, description, children, confirmLabel, tone = 'primary', ackLabel, onConfirm, onClose }) {
  const [ack, setAck] = useState(false);
  const [tried, setTried] = useState(false);
  const blocked = ackLabel && !ack;
  return (
    <RiskModal title={title} description={description} size="sm" onClose={onClose}
      footer={<>
        <button type="button" className="rk-button" onClick={onClose} data-autofocus>Cancel</button>
        <button type="button" className={cx('rk-button', tone === 'danger' ? 'rk-button--danger' : 'rk-button--primary')} onClick={() => { setTried(true); if (!blocked) onConfirm(); }}>{confirmLabel}</button>
      </>}>
      <div className="rk-prose">{children}</div>
      {ackLabel && (
        <>
          <label className={cx('rk-check', tried && blocked && 'has-error')}>
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} aria-invalid={tried && blocked ? 'true' : 'false'} aria-describedby={tried && blocked ? 'rk-ack-error' : undefined} />
            <span>{ackLabel}</span>
          </label>
          {tried && blocked && <span className="rk-field-error" id="rk-ack-error"><TriangleAlert size={12} aria-hidden="true" />Tick the box to confirm.</span>}
        </>
      )}
      <p className="rk-local-hint"><Info size={13} aria-hidden="true" />Prototype only: this changes the local demo data, not production.</p>
    </RiskModal>
  );
}

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  return createPortal(
    <div className={cx('rk-toast', `rk-toast--${toast.tone}`)} role="status" aria-live="polite">
      {toast.tone === 'success' ? <CircleCheck size={17} aria-hidden="true" /> : <Info size={17} aria-hidden="true" />}
      <span>{toast.message}</span>
      <button type="button" aria-label="Dismiss message" onClick={onDismiss}><X size={14} aria-hidden="true" /></button>
    </div>,
    document.body,
  );
}

/** Score + verified band. Scores production never labelled show "Unverified band" instead of a guess. */
export function ScoreBadge({ score, compact }) {
  const band = bandOf(score);
  return (
    <span className={cx('rk-score', `rk-score--${(band ?? 'unverified').toLowerCase()}`, compact && 'rk-score--compact')} title={band ? undefined : 'Production has not shown a severity label for this score.'}>
      <strong>{score}</strong><span>{band ?? 'Unverified band'}</span>
    </span>
  );
}

const statusIcons = { OPEN: CircleDot, REOPENED: CircleDot, MITIGATING: ShieldCheck, ACCEPTED: CircleCheck, CLOSED: CircleCheck };
export function StatusChip({ status }) {
  const label = statusLabel(status);
  const Icon = statusIcons[label] ?? CircleDot;
  return <span className={cx('rk-status', `rk-status--${label.toLowerCase()}`)}><Icon size={12} aria-hidden="true" />{label}</span>;
}

export function AppetiteBadge({ result, long }) {
  if (result.breached) return <span className="rk-appetite rk-appetite--over"><ShieldAlert size={12} aria-hidden="true" />{long ? `Above appetite by ${result.over}` : `+${result.over} over`}</span>;
  return <span className="rk-appetite rk-appetite--within"><ShieldCheck size={12} aria-hidden="true" />{long ? `Within appetite (${result.headroom} below)` : 'Within'}</span>;
}

export function EmptyState({ icon: Icon, title, children, actions, tone }) {
  return (
    <div className={cx('rk-empty', tone && `rk-empty--${tone}`)} role={tone === 'filter' ? 'status' : undefined}>
      <span className="rk-empty-icon"><Icon size={20} aria-hidden="true" /></span>
      <strong>{title}</strong>
      {children && <div className="rk-empty-text">{children}</div>}
      {actions && <div className="rk-empty-actions">{actions}</div>}
    </div>
  );
}

export function MenuButton({ label, icon: Icon, items, onSelect, className }) {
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
    if (e.key === 'Tab') setOpen(false);
  };
  return (
    <div className={cx('rk-menu-wrap', className)} ref={wrap}>
      <button ref={trigger} type="button" className="rk-button rk-button--ghost" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined} onClick={() => setOpen((v) => !v)}>
        {Icon && <Icon size={15} aria-hidden="true" />}{label}<ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="rk-menu" role="menu" id={menuId} onKeyDown={onMenuKey}>
          {items.map((item) => (
            <button key={item.value} type="button" role="menuitem" tabIndex={-1} onClick={() => { setOpen(false); trigger.current?.focus(); onSelect(item.value); }}>
              <strong>{item.label}</strong><span>{item.hint}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Field({ id, label, required, hint, error, children, className }) {
  return (
    <div className={cx('rk-field', error && 'has-error', className)}>
      <label className="rk-field-label" htmlFor={id}>{label}{required && <span className="rk-req" aria-hidden="true">*</span>}</label>
      {children}
      {hint && <span className="rk-field-hint" id={`${id}-hint`}>{hint}</span>}
      {error && <span className="rk-field-error" id={`${id}-error`}><TriangleAlert size={12} aria-hidden="true" />{error}</span>}
    </div>
  );
}
