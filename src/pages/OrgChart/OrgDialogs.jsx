import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpToLine, ChevronDown, CircleAlert, Download, FileCode2, FileSpreadsheet, FileText, GitBranch, TriangleAlert, Upload } from 'lucide-react';
import { FULL_COLUMNS, cx, descendantsOf, previewImport, sampleCsv } from './orgModel.js';
import { OrgModal, TypeBadge } from './OrgUi.jsx';

/* ---------------------------------------------------------------- Remove */
export function RemoveDialog({ index, id, onCancel, onConfirm }) {
  const record = index.byId.get(id);
  const reports = index.children.get(id)?.length ?? 0;
  const below = descendantsOf(index, id).size;
  const parent = record.parentId ? index.byId.get(record.parentId) : null;
  const [mode, setMode] = useState('lift');
  const [understood, setUnderstood] = useState(false);
  const branch = reports > 0 && mode === 'branch';
  const blocked = branch && !understood;

  return (
    <OrgModal
      size="sm"
      role="alertdialog"
      className="org-remove"
      title={`Remove ${record.name}?`}
      description={reports ? `${reports} box${reports === 1 ? ' reports' : 'es report'} into this one. Choose what happens to ${reports === 1 ? 'it' : 'them'}.` : `This removes ${record.name} from the chart. People, teams and their access are not changed.`}
      onClose={onCancel}
      footer={(
        <>
          <button type="button" className="org-button org-button--ghost" data-autofocus onClick={onCancel}>Keep box</button>
          <button type="button" className="org-button org-button--danger" disabled={blocked} aria-describedby={blocked ? 'org-remove-blocked' : undefined} onClick={() => onConfirm(reports ? mode : 'lift')}>
            {!reports ? 'Remove box' : branch ? `Remove ${below + 1} boxes` : 'Remove and move reports up'}
          </button>
        </>
      )}
    >
      {reports > 0 && (
        <div className="org-remove-options" role="radiogroup" aria-label="What happens to the reports">
          <label className={cx('org-remove-option', mode === 'lift' && 'is-checked')}>
            <input type="radio" name="org-remove-mode" checked={mode === 'lift'} onChange={() => setMode('lift')} />
            <ArrowUpToLine size={18} aria-hidden="true" />
            <span>
              <strong>Move reports up one level</strong>
              <small>They report to {parent ? parent.name : 'the top of the chart'} instead. Nothing else is removed.</small>
            </span>
          </label>
          <label className={cx('org-remove-option is-danger', mode === 'branch' && 'is-checked')}>
            <input type="radio" name="org-remove-mode" checked={mode === 'branch'} onChange={() => setMode('branch')} />
            <GitBranch size={18} aria-hidden="true" />
            <span>
              <strong>Remove the whole branch</strong>
              <small>Deletes this box and all {below} box{below === 1 ? '' : 'es'} under it.</small>
            </span>
          </label>
          {branch && (
            <label className="org-confirm-check">
              <input type="checkbox" checked={understood} onChange={(event) => setUnderstood(event.target.checked)} />
              <span>I understand {below + 1} boxes will be removed from the chart.</span>
            </label>
          )}
          {blocked && <p id="org-remove-blocked" className="org-sr-only">Tick the confirmation to enable removal.</p>}
        </div>
      )}
    </OrgModal>
  );
}

/* ---------------------------------------------------------------- Import */
function download(content, type, name) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ImportDialog({ records, onCancel, onApply }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState(records.length ? 'merge' : 'replace');
  const [replaceOk, setReplaceOk] = useState(false);
  const [dragging, setDragging] = useState(false);
  const preview = useMemo(() => (file ? previewImport(file.text, records, mode) : null), [file, records, mode]);

  const readFile = async (picked) => {
    if (!picked) return;
    if (!/\.csv$/i.test(picked.name) && picked.type !== 'text/csv') {
      setFile({ name: picked.name, size: picked.size, text: '', invalid: 'Choose a .csv file.' });
      return;
    }
    setFile({ name: picked.name, size: picked.size, text: await picked.text() });
  };
  const useSample = () => {
    const text = sampleCsv(records);
    setFile({ name: 'org-hierarchy-sample.csv', size: text.length, text, sample: true });
  };
  const template = () => download(`${FULL_COLUMNS.join(',')}\r\n"Example Department","department","","EXD","","","","Karachi HQ","",""\r\n`, 'text/csv;charset=utf-8', 'org_hierarchy_template.csv');

  const rowsToApply = preview?.rows?.length ?? 0;
  const disabled = !preview || preview.fatal || file?.invalid || !rowsToApply || (mode === 'replace' && records.length > 0 && !replaceOk);

  return (
    <OrgModal
      size="lg"
      title="Import the reporting structure"
      description="Upload a CSV to add or update boxes. You see every change before anything is applied."
      onClose={onCancel}
      className="org-import"
      footer={(
        <>
          <button type="button" className="org-button org-button--ghost" onClick={onCancel}>Cancel</button>
          <button
            type="button"
            className={cx('org-button', mode === 'replace' ? 'org-button--danger' : 'org-button--primary')}
            disabled={disabled}
            onClick={() => onApply(preview, mode)}
          >
            {mode === 'replace' ? `Replace chart with ${rowsToApply} box${rowsToApply === 1 ? '' : 'es'}` : `Import ${rowsToApply} box${rowsToApply === 1 ? '' : 'es'}`}
          </button>
        </>
      )}
    >
      <div className="org-import-body">
        <div
          className={cx('org-drop', dragging && 'is-dragging', file && 'has-file')}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => { event.preventDefault(); setDragging(false); readFile(event.dataTransfer.files?.[0]); }}
        >
          <Upload size={20} aria-hidden="true" />
          {file ? (
            <div className="org-drop-file">
              <strong>{file.name}</strong>
              <span>{(file.size / 1024).toFixed(1)} KB{file.sample ? ', synthetic sample' : ''}</span>
            </div>
          ) : (
            <div className="org-drop-file">
              <strong>Drop a CSV file here</strong>
              <span>or choose one from your computer</span>
            </div>
          )}
          <div className="org-drop-actions">
            <button type="button" className="org-button org-button--sm" onClick={() => inputRef.current?.click()}>{file ? 'Choose another file' : 'Choose CSV file'}</button>
            <button type="button" className="org-link" onClick={useSample}>Try a sample file</button>
            <button type="button" className="org-link" onClick={template}>Download template</button>
          </div>
          <input ref={inputRef} type="file" accept=".csv,text/csv" className="org-sr-only" tabIndex={-1} aria-label="CSV file" onChange={(event) => { readFile(event.target.files?.[0]); event.target.value = ''; }} />
        </div>

        <details className="org-import-help">
          <summary>Which layouts are supported <ChevronDown size={14} aria-hidden="true" /></summary>
          <p><strong>One row per box</strong>, as the export writes: {FULL_COLUMNS.join(', ')}. Only name and type are required. Reports to can be a box name or code.</p>
          <p><strong>One row per person</strong>: Name, Title, Line1, Line2, Head and Group Head. Line1 is the person&apos;s manager, Line2 their manager&apos;s manager, and so on. Every name becomes a Position box.</p>
          <p>Rows with missing or contradictory values are listed and left out. Nothing is filled in with a guessed value.</p>
        </details>

        {records.length > 0 && (
          <div className="org-import-mode" role="radiogroup" aria-label="How to apply the file">
            <label className={cx('org-remove-option', mode === 'merge' && 'is-checked')}>
              <input type="radio" name="org-import-mode" checked={mode === 'merge'} onChange={() => setMode('merge')} />
              <span><strong>Add to the existing chart</strong><small>Rows matching a box name or code update that box. Nothing is removed.</small></span>
            </label>
            <label className={cx('org-remove-option is-danger', mode === 'replace' && 'is-checked')}>
              <input type="radio" name="org-import-mode" checked={mode === 'replace'} onChange={() => { setMode('replace'); setReplaceOk(false); }} />
              <span><strong>Replace the whole chart</strong><small>Deletes all {records.length} existing boxes first, then imports the file as the entire structure.</small></span>
            </label>
          </div>
        )}

        {file?.invalid && <p className="org-import-fatal" role="alert"><CircleAlert size={16} aria-hidden="true" />{file.invalid}</p>}
        {preview?.fatal && <p className="org-import-fatal" role="alert"><CircleAlert size={16} aria-hidden="true" />{preview.fatal}</p>}

        {preview && !preview.fatal && !file?.invalid && (
          <section className="org-import-preview" aria-label="Preview of changes">
            <div className="org-import-stats">
              <div className="is-good"><strong>{preview.toAdd}</strong><span>to add</span></div>
              {mode === 'replace' ? <div className="is-bad"><strong>{preview.toRemove}</strong><span>to remove</span></div> : <div><strong>{preview.toUpdate}</strong><span>to update</span></div>}
              <div className={preview.errors.length ? 'is-bad' : ''}><strong>{preview.errors.length}</strong><span>rejected</span></div>
            </div>
            {preview.rows.length > 0 && (
              <div className="org-import-table-wrap">
                <table className="org-import-table">
                  <thead><tr><th scope="col">Box</th><th scope="col">Type</th><th scope="col">Reports to</th><th scope="col">Change</th></tr></thead>
                  <tbody>
                    {preview.rows.slice(0, 12).map((row) => (
                      <tr key={`${row.name}-${row.rowNo}`}>
                        <td>{row.name}</td>
                        <td><TypeBadge kind={row.kind} size="sm" /></td>
                        <td>{row.reportsTo || <span className="org-muted">Top of the chart</span>}</td>
                        <td><span className={cx('org-change', `is-${row.action}`)}>{row.action === 'add' ? 'Add' : 'Update'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.rows.length > 12 && <p className="org-import-more">And {preview.rows.length - 12} more rows.</p>}
              </div>
            )}
            {preview.errors.length > 0 && (
              <div className="org-import-issues is-error">
                <strong><CircleAlert size={15} aria-hidden="true" /> Will not be imported</strong>
                <ul>{preview.errors.map((item, i) => <li key={i}><span>Row {item.row}</span>{item.message}</li>)}</ul>
              </div>
            )}
            {preview.warnings.length > 0 && (
              <div className="org-import-issues is-warn">
                <strong><TriangleAlert size={15} aria-hidden="true" /> Worth checking before importing</strong>
                <ul>{preview.warnings.map((item, i) => <li key={i}><span>Row {item.row}</span>{item.message}</li>)}</ul>
              </div>
            )}
            {!rowsToApply && <p className="org-detail-note">No rows can be imported from this file. Fix the rows listed above and choose the file again.</p>}
            {mode === 'replace' && records.length > 0 && rowsToApply > 0 && (
              <label className="org-confirm-check">
                <input type="checkbox" checked={replaceOk} onChange={(event) => setReplaceOk(event.target.checked)} />
                <span>I understand the current {records.length} boxes will be deleted and replaced by this file.</span>
              </label>
            )}
            <p className="org-import-note">This prototype checks the file in your browser. Nothing is uploaded.</p>
          </section>
        )}
      </div>
    </OrgModal>
  );
}

/* ---------------------------------------------------------------- Export */
const formats = [
  { value: 'csv', label: 'CSV', hint: 'Opens in Excel, Sheets and data tools. Re-imports as is.', icon: FileSpreadsheet },
  { value: 'pdf', label: 'PDF', hint: 'For sharing and printing', icon: FileText },
  { value: 'html', label: 'HTML', hint: 'Opens in a browser, branches expand', icon: FileCode2 },
];

export function ExportMenu({ disabled, onSelect }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const items = useRef([]);
  useEffect(() => {
    if (!open) return undefined;
    items.current[0]?.focus();
    const onPointerDown = (event) => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);
  const onKeyDown = (event) => {
    const list = items.current.filter(Boolean);
    const i = list.indexOf(document.activeElement);
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); triggerRef.current?.focus(); }
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); list[(i + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus(); }
    else if (event.key === 'Tab') setOpen(false);
  };
  return (
    <div className="org-menu-wrap" ref={rootRef}>
      <button ref={triggerRef} type="button" className="org-button" aria-haspopup="menu" aria-expanded={open} disabled={disabled} onClick={() => setOpen((value) => !value)}>
        <Download size={15} aria-hidden="true" /> Export <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="org-menu" role="menu" aria-label="Export format" onKeyDown={onKeyDown}>
          {formats.map((format, i) => {
            const Icon = format.icon;
            return (
              <button key={format.value} ref={(node) => { items.current[i] = node; }} type="button" role="menuitem" tabIndex={-1} aria-label={`${format.label}: ${format.hint}`} onClick={() => { setOpen(false); onSelect(format.value); }}>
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
