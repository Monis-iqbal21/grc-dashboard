import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Archive, Building2, CircleDashed, CircleDot, Layers, Network, UserRound, UsersRound, X } from 'lucide-react';
import { cx, typeLabel } from './orgModel.js';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const stack = [];

/** Dialog shell: centred `dialog`, or right-hand `drawer` (full-screen sheet on phones). */
export function OrgModal({ title, eyebrow, description, headerAside, onClose, children, footer, variant = 'dialog', size = 'md', className, role = 'dialog' }) {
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
      else stack.at(-1)?.modal.querySelector('h2')?.focus();
    };
  }, []);

  return createPortal(
    <div className={cx('org-overlay', `org-overlay--${variant}`)} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section
        ref={ref}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={cx('org-modal', `org-modal--${variant}`, `org-modal--${size}`, className)}
      >
        <header className="org-modal-head">
          <div className="org-modal-titles">
            {eyebrow && <div className="org-modal-eyebrow">{eyebrow}</div>}
            <h2 id={titleId} tabIndex={-1}>{title}</h2>
            {description && <p id={descId}>{description}</p>}
          </div>
          {headerAside}
          <button className="org-icon-button" type="button" aria-label="Close" onClick={onClose}><X size={17} aria-hidden="true" /></button>
        </header>
        <div className="org-modal-body">{children}</div>
        {footer && <footer className="org-modal-foot">{footer}</footer>}
      </section>
    </div>,
    document.body,
  );
}

const typeIcons = { unit: Building2, division: Network, department: Layers, team: UsersRound, position: UserRound };

export function TypeIcon({ kind, size = 15 }) {
  const Icon = typeIcons[kind] ?? CircleDot;
  return <Icon size={size} aria-hidden="true" />;
}

/** One visual treatment per box type, used in the chart, list, drawer and forms. */
export function TypeBadge({ kind, size = 'md' }) {
  return (
    <span className={cx('org-type', `org-type--${kind}`, size === 'sm' && 'org-type--sm')}>
      <TypeIcon kind={kind} size={size === 'sm' ? 12 : 13} />
      {typeLabel(kind)}
    </span>
  );
}

export function StatusBadge({ status }) {
  if (status === 'vacant') return <span className="org-status org-status--vacant"><CircleDashed size={12} aria-hidden="true" />Vacant</span>;
  if (status === 'archived') return <span className="org-status org-status--archived"><Archive size={12} aria-hidden="true" />Archived</span>;
  return <span className="org-status org-status--active"><CircleDot size={12} aria-hidden="true" />Active</span>;
}
