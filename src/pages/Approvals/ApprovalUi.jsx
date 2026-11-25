import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Ban, Building2, CircleCheck, CircleX, Clock3, FilePen, ListChecks, ScrollText, SearchCheck, ShieldAlert, ShieldOff,
  TimerOff, TriangleAlert, UsersRound, Workflow, X,
} from 'lucide-react';
import { cx, statusLabel } from './approvalModel.js';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
// Only the top-most dialog reacts to Escape and traps Tab.
const modalStack = [];

/**
 * Dialog shell. `variant="drawer"` slides in from the right on desktop and
 * becomes a full-screen sheet on phones; `variant="dialog"` is centred.
 * Portalled to <body>: the app shell's main area is its own stacking context,
 * so an in-place dialog would sit underneath the sidebar.
 */
export function ApprovalModal({
  title, eyebrow, description, headerAside, headerExtra, onClose, children, footer,
  variant = 'dialog', size = 'md', className, role = 'dialog',
}) {
  const titleId = useId();
  const descriptionId = useId();
  const modalRef = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    const modal = modalRef.current;
    const token = { modal };
    modalStack.push(token);
    // Hide the page behind the dialog from assistive tech and the Tab order.
    const appRoot = document.getElementById('root');
    if (appRoot) appRoot.inert = true;
    const previouslyFocused = document.activeElement;
    (modal.querySelector('[data-autofocus]') ?? modal.querySelector('h2'))?.focus();
    const onKeyDown = (event) => {
      if (modalStack.at(-1) !== token) return;
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        onCloseRef.current();
      }
      if (event.key === 'Tab') {
        const items = [...modal.querySelectorAll(FOCUSABLE)].filter((item) => item.offsetParent !== null);
        if (!items.length) return;
        const first = items[0];
        const last = items.at(-1);
        if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      modalStack.splice(modalStack.indexOf(token), 1);
      if (appRoot && !modalStack.length) appRoot.inert = false;
      // Return focus to the trigger, or to the dialog underneath if the trigger is gone.
      if (previouslyFocused?.isConnected && previouslyFocused !== document.body) previouslyFocused.focus();
      else modalStack.at(-1)?.modal.querySelector('h2')?.focus();
    };
  }, []);

  return createPortal(
    <div className={cx('apr-overlay', `apr-overlay--${variant}`)} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        aria-modal="true"
        className={cx('apr-modal', `apr-modal--${variant}`, `apr-modal--${size}`, className)}
        ref={modalRef}
        role={role}
      >
        <header className="apr-modal-heading">
          <div className="apr-modal-heading-row">
            <div className="apr-modal-title">
              {eyebrow && <div className="apr-modal-eyebrow">{eyebrow}</div>}
              <h2 id={titleId} tabIndex={-1}>{title}</h2>
              {description && <p id={descriptionId}>{description}</p>}
            </div>
            {headerAside}
            <button className="apr-icon-button" type="button" aria-label="Close" data-tip="Close" onClick={onClose}><X size={17} aria-hidden="true" /></button>
          </div>
          {headerExtra}
        </header>
        <div className="apr-modal-content">{children}</div>
        {footer && <footer className="apr-modal-footer">{footer}</footer>}
      </section>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({ title, message, detail, confirmLabel, onConfirm, onCancel }) {
  return (
    <ApprovalModal
      size="sm"
      role="alertdialog"
      className="apr-confirm"
      title={<span className="apr-confirm-title"><span className="apr-confirm-icon"><TriangleAlert size={17} aria-hidden="true" /></span>{title}</span>}
      description={message}
      onClose={onCancel}
      footer={(
        <>
          <button className="apr-button apr-button--ghost" type="button" data-autofocus onClick={onCancel}>Keep it</button>
          <button className="apr-button apr-button--danger" type="button" onClick={onConfirm}>{confirmLabel}</button>
        </>
      )}
    >
      {detail && <p className="apr-confirm-detail">{detail}</p>}
    </ApprovalModal>
  );
}

const statusIcons = { pending: Clock3, approved: CircleCheck, rejected: CircleX, expired: TimerOff, draft: FilePen, cancelled: Ban };

export function StatusBadge({ status, size = 'md', label }) {
  const Icon = statusIcons[status] ?? Clock3;
  return (
    <span className={cx('apr-status', `apr-status--${status}`, size === 'sm' && 'apr-status--sm')}>
      <Icon size={size === 'sm' ? 12 : 13} aria-hidden="true" />
      {label ?? statusLabel(status)}
    </span>
  );
}

const subjectIcons = { policy: ScrollText, risk: ShieldAlert, exception: ShieldOff, vendor: Building2, control: ListChecks, procedure: Workflow, finding: SearchCheck };

export function SubjectIcon({ type, size = 16 }) {
  const Icon = subjectIcons[type] ?? ScrollText;
  return <Icon size={size} aria-hidden="true" />;
}

const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

/** Assignee avatar. Roles get a group icon; the ring shows the step state. */
export function Avatar({ assignee, state, size = 'md' }) {
  return (
    <span className={cx('apr-avatar', `apr-avatar--${size}`, state && `apr-avatar--${state}`, assignee.kind === 'role' && 'is-role')} aria-hidden="true">
      {assignee.kind === 'role' ? <UsersRound size={size === 'sm' ? 11 : 14} /> : initials(assignee.name)}
    </span>
  );
}

/** Radio group drawn as selectable cards (arrow keys move the choice). */
export function RadioCards({ label, value, options, onChange, describedBy }) {
  const labelId = useId();
  const refs = useRef([]);
  const onKeyDown = (event, index) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div className="apr-radio-field">
      <span className="apr-field-label" id={labelId}>{label}</span>
      <div className="apr-radio-cards" role="radiogroup" aria-labelledby={labelId} aria-describedby={describedBy}>
        {options.map((option, index) => {
          const checked = option.value === value;
          return (
            <button
              key={option.value}
              ref={(node) => { refs.current[index] = node; }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className={cx('apr-radio-card', checked && 'is-checked')}
              onClick={() => onChange(option.value)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <span className="apr-radio-card-icon">{option.icon}</span>
              <span className="apr-radio-card-text">
                <strong>{option.label}</strong>
                {option.hint && <small>{option.hint}</small>}
              </span>
              <span className="apr-radio-dot" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
