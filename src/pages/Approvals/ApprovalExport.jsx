import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, FileCode2, FileSpreadsheet, FileText } from 'lucide-react';
import { approvalExportColumns } from '../../data/approvalsData.js';
import { cx } from './approvalModel.js';
import { ApprovalModal } from './ApprovalUi.jsx';

const formats = [
  { value: 'csv', label: 'CSV', hint: 'Opens in Excel, Sheets and data tools', icon: FileSpreadsheet },
  { value: 'pdf', label: 'PDF', hint: 'For sharing and printing', icon: FileText },
  { value: 'html', label: 'HTML', hint: 'Opens in a browser, rows expand', icon: FileCode2 },
];

export function ExportMenu({ disabled, onSelect }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const itemRefs = useRef([]);

  useEffect(() => {
    if (!open) return undefined;
    itemRefs.current[0]?.focus();
    const onPointerDown = (event) => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  const onMenuKeyDown = (event) => {
    const items = itemRefs.current.filter(Boolean);
    const index = items.indexOf(document.activeElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div className="apr-menu-wrap" ref={rootRef}>
      <button
        ref={triggerRef}
        className="apr-button"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); } }}
      >
        <Download size={15} aria-hidden="true" /> Export <ChevronDown size={14} aria-hidden="true" className={cx('apr-chevron', open && 'is-open')} />
      </button>
      {open && (
        <div className="apr-menu" role="menu" aria-label="Export format" onKeyDown={onMenuKeyDown}>
          {formats.map((format, index) => {
            const Icon = format.icon;
            return (
              <button
                key={format.value}
                ref={(node) => { itemRefs.current[index] = node; }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                aria-label={`${format.label} — ${format.hint}`}
                onClick={() => { setOpen(false); onSelect(format.value); }}
              >
                <Icon size={16} aria-hidden="true" />
                <span><strong>{format.label}</strong><small>{format.hint}</small></span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ExportColumnsDialog({ rowCount, onClose, onExport }) {
  const [selected, setSelected] = useState(() => approvalExportColumns.map((column) => column.key));
  const total = approvalExportColumns.length;
  const toggle = (key) => setSelected((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  const optionalKeys = approvalExportColumns.filter((column) => !column.required).map((column) => column.key);

  return (
    <ApprovalModal
      title="Columns to export — CSV"
      eyebrow="Export"
      description={rowCount
        ? `${rowCount} ${rowCount === 1 ? 'request' : 'requests'} in the current view will be exported.`
        : 'No requests match the current view — clear your search or filters to export.'}
      onClose={onClose}
      footer={(
        <>
          <button className="apr-button apr-button--quiet" type="button" onClick={onClose}>Cancel</button>
          <button className="apr-button apr-button--primary" type="button" disabled={!rowCount} onClick={() => onExport(selected)}><Download size={15} aria-hidden="true" /> Export</button>
        </>
      )}
    >
      <fieldset className="apr-columns">
        <legend className="apr-columns-head">
          <span aria-live="polite">{selected.length} of {total} columns</span>
        </legend>
        <div className="apr-columns-tools">
          <button type="button" className="apr-link-button" disabled={selected.length === total} onClick={() => setSelected(approvalExportColumns.map((column) => column.key))}>Select all</button>
          <button type="button" className="apr-link-button" disabled={selected.length === 1} onClick={() => setSelected(['ref'])}>Clear</button>
        </div>
        <div className="apr-columns-grid">
          {approvalExportColumns.map((column) => (
            <label key={column.key} className={cx('apr-check', column.required && 'is-required')}>
              <input
                type="checkbox"
                checked={column.required || selected.includes(column.key)}
                disabled={column.required}
                onChange={() => toggle(column.key)}
              />
              <span>
                {column.label}
                {column.required && <small>always included</small>}
                {column.hint && <small>{column.hint}</small>}
              </span>
            </label>
          ))}
        </div>
        {!optionalKeys.some((key) => selected.includes(key)) && <p className="apr-field-hint">Only the Ref column will be exported.</p>}
      </fieldset>
    </ApprovalModal>
  );
}
