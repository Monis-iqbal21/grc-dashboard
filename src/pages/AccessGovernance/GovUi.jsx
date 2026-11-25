import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Boxes, Building2, ChevronDown, CircleCheck, CircleDashed, CircleDot, Clock3, Info, Layers, ShieldX, TriangleAlert, X,
} from 'lucide-react';
import { cx, kindLabel, statusMeta } from './govModel.js';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const stack = [];

/** Dialog shell: centred `dialog`, or right-hand `drawer`. Both become full-screen sheets on phones. */
export function GovModal({ title, eyebrow, description, onClose, children, footer, variant = 'dialog', size = 'md', className }) {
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
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        onCloseRef.current();
      }
      if (event.key === 'Tab') {
        const items = [...modal.querySelectorAll(FOCUSABLE)].filter((item) => item.offsetParent !== null);
        if (!items.length) return;
        if (event.shiftKey && (document.activeElement === items[0] || !modal.contains(document.activeElement))) {
          event.preventDefault();
          items.at(-1).focus();
        } else if (!event.shiftKey && document.activeElement === items.at(-1)) {
          event.preventDefault();
          items[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      stack.splice(stack.indexOf(token), 1);
      if (root && !stack.length) root.inert = false;
      if (previous?.isConnected && previous !== document.body) previous.focus({ preventScroll: true });
      // The trigger can disappear (e.g. the empty-state button after the first unit is created); fall back to the active tab.
      else if (!stack.length) document.querySelector('.gov-tab[aria-selected="true"]')?.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className={cx('gov-overlay', `gov-overlay--${variant}`)} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descId : undefined}
        className={cx('gov-modal', `gov-modal--${variant}`, `gov-modal--${size}`, className)}>
        <header className="gov-modal-head">
          <div className="gov-modal-titles">
            {eyebrow && <div className="gov-modal-eyebrow">{eyebrow}</div>}
            <h2 id={titleId} tabIndex={-1}>{title}</h2>
            {description && <p id={descId}>{description}</p>}
          </div>
          <button className="gov-icon-button" type="button" aria-label="Close" onClick={onClose}><X size={17} aria-hidden="true" /></button>
        </header>
        <div className="gov-modal-body">{children}</div>
        {footer && <footer className="gov-modal-foot">{footer}</footer>}
      </section>
    </div>,
    document.body,
  );
}

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  return createPortal(
    <div className={cx('gov-toast', `gov-toast--${toast.tone}`)} role="status" aria-live="polite">
      {toast.tone === 'success' ? <CircleCheck size={17} aria-hidden="true" /> : <Info size={17} aria-hidden="true" />}
      <span>{toast.message}</span>
      <button type="button" aria-label="Dismiss message" onClick={onDismiss}><X size={14} aria-hidden="true" /></button>
    </div>,
    document.body,
  );
}

/** Block and Warn differ in icon, word and fill, not only colour. */
export function SeverityBadge({ severity }) {
  return severity === 'block'
    ? <span className="gov-sev gov-sev--block"><ShieldX size={13} aria-hidden="true" />Block</span>
    : <span className="gov-sev gov-sev--warn"><TriangleAlert size={13} aria-hidden="true" />Warn</span>;
}

const kindIcons = { department: Layers, business_unit: Building2, asset_group: Boxes };
export function KindIcon({ kind, size = 14 }) {
  const Icon = kindIcons[kind] ?? CircleDot;
  return <Icon size={size} aria-hidden="true" />;
}
export function KindBadge({ kind }) {
  return <span className={cx('gov-kind', `gov-kind--${kind}`)}><KindIcon kind={kind} size={12} />{kindLabel(kind)}</span>;
}

const statusIcons = { not_started: CircleDashed, in_progress: Clock3, overdue: TriangleAlert, completed: CircleCheck };
export function CampaignStatus({ status }) {
  const Icon = statusIcons[status];
  return <span className={cx('gov-status', `gov-status--${status}`)}><Icon size={12} aria-hidden="true" />{statusMeta[status].label}</span>;
}

export function EmptyState({ icon: Icon, title, children, actions, tone }) {
  return (
    <div className={cx('gov-empty', tone && `gov-empty--${tone}`)} role={tone === 'filter' ? 'status' : undefined}>
      <span className="gov-empty-icon"><Icon size={20} aria-hidden="true" /></span>
      <strong>{title}</strong>
      <div className="gov-empty-text">{children}</div>
      {actions && <div className="gov-empty-actions">{actions}</div>}
    </div>
  );
}

/** Small disclosure menu used for Export. Escape and outside clicks close it; focus returns to the trigger. */
export function MenuButton({ label, icon: Icon, items, onSelect, disabled, className }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const trigger = useRef(null);
  const menuId = useId();
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (event) => { if (!wrap.current?.contains(event.target)) setOpen(false); };
    const onKey = (event) => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey, true);
    wrap.current?.querySelector('[role="menuitem"]')?.focus();
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey, true); };
  }, [open]);
  const onMenuKey = (event) => {
    const options = [...wrap.current.querySelectorAll('[role="menuitem"]')];
    const i = options.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') { event.preventDefault(); options[(i + 1) % options.length].focus(); }
    if (event.key === 'ArrowUp') { event.preventDefault(); options[(i - 1 + options.length) % options.length].focus(); }
    if (event.key === 'Tab') setOpen(false);
  };
  return (
    <div className={cx('gov-menu-wrap', className)} ref={wrap}>
      <button ref={trigger} type="button" className="gov-button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined} disabled={disabled} onClick={() => setOpen((v) => !v)}>
        {Icon && <Icon size={15} aria-hidden="true" />}{label}<ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="gov-menu" role="menu" id={menuId} onKeyDown={onMenuKey}>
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

export function Field({ id, label, required, optional, hint, error, children, className }) {
  return (
    <div className={cx('gov-field', error && 'has-error', className)}>
      <label className="gov-field-label" htmlFor={id}>
        {label}{required && <span className="gov-req" aria-hidden="true">*</span>}{optional && <span className="gov-opt">Optional</span>}
      </label>
      {children}
      {hint && <span className="gov-field-hint" id={`${id}-hint`}>{hint}</span>}
      {error && <span className="gov-field-error" id={`${id}-error`}><TriangleAlert size={12} aria-hidden="true" />{error}</span>}
    </div>
  );
}

export function ErrorSummary({ errors, fields }) {
  const entries = Object.entries(errors).filter(([, msg]) => msg);
  if (!entries.length) return null;
  return (
    <div className="gov-form-summary" role="alert">
      <TriangleAlert size={16} aria-hidden="true" />
      <div>
        <strong>{entries.length === 1 ? 'Fix 1 thing before continuing' : `Fix ${entries.length} things before continuing`}</strong>
        <ul>
          {entries.map(([key, msg]) => (
            <li key={key}><button type="button" className="gov-link" onClick={() => document.getElementById(fields[key])?.focus()}>{msg}</button></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
