import { useCallback, useEffect, useState } from 'react';
import { Toast } from '../Risks/RiskUi.jsx';
import { vulnStore } from './vulnStore.js';
import { plural, statusLabel, todayIso } from './vulnModel.js';
import { exportFindings } from './vulnExport.js';
import { AssignDialog, DeleteConfirm, ExceptionConfirm, ExportDialog, FindingForm, HelpDialog, ImportDialog, RiskDialog, StatusDialog, TagDialog, TaskDialog } from './VulnDialogs.jsx';

/**
 * Dialog + toast controller shared by the register and the detail page, so an action behaves the
 * same wherever it is started. Every action changes local prototype state only.
 */
export function useVulnActions({ findings, policy, onDeleted, onUseExample, onCreated, exportSet }) {
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(null), toast.undo ? 8000 : 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const open = useCallback((type, payload) => setDialog({ type, payload }), []);
  const close = () => setDialog(null);
  const say = (message, extra) => setToast({ tone: 'success', message, ...extra });
  const byIds = (ids) => findings.filter((f) => ids.includes(f.id));

  let node = null;
  const d = dialog;
  if (d?.type === 'new') node = <FindingForm findings={findings} policy={policy} onClose={close} onSave={(f) => { const id = vulnStore.create(f); close(); say(`Created ${f.ref}.`); onCreated?.(id); }} />;
  if (d?.type === 'edit') node = <FindingForm finding={d.payload} findings={findings} policy={policy} onClose={close} onSave={(f) => { vulnStore.update(d.payload.id, f); close(); say(`Saved changes to ${d.payload.ref}.`); }} />;
  if (d?.type === 'import') node = <ImportDialog findings={findings} onClose={close} onImport={(rows, updates) => { vulnStore.importRows(rows); updates.forEach(([id, row]) => vulnStore.update(id, Object.fromEntries(Object.entries(row).filter(([k]) => k !== 'ref')))); close(); say(`Imported ${plural(rows.length, 'new finding')}${updates.length ? ` and updated ${updates.length}` : ''}.`); }} />;
  if (d?.type === 'help') node = <HelpDialog onClose={close} onUse={(q) => { close(); onUseExample?.(q); }} />;
  if (d?.type === 'export') node = <ExportDialog format={d.payload.format} count={(exportSet ?? findings).length} onClose={close} onExport={(cols) => { const name = exportFindings(d.payload.format, d.payload.rows ?? exportSet ?? findings, cols, policy); close(); say(`Exported ${name}.`); }} />;
  if (d?.type === 'exception') node = <ExceptionConfirm finding={d.payload} onClose={close} onConfirm={() => { const ref = vulnStore.raiseException(d.payload.id); close(); say(`Raised ${ref} for ${d.payload.ref}.`); }} />;
  if (d?.type === 'risk') node = <RiskDialog finding={d.payload} onClose={close} onSave={(v) => { const ref = vulnStore.addToRisk(d.payload.id, v); close(); say(`Added ${d.payload.ref} to the risk register as ${ref}.`); }} />;
  if (d?.type === 'task') node = <TaskDialog finding={d.payload} policy={policy} onClose={close} onSave={(v) => { const ref = vulnStore.raiseTask(d.payload.id, v); close(); say(`Raised ${ref} for ${d.payload.ref}.`); }} />;
  if (d?.type === 'delete') {
    const targets = byIds(d.payload);
    node = <DeleteConfirm findings={targets} onClose={close} onConfirm={() => {
      const snapshot = vulnStore.get().findings;
      vulnStore.remove(d.payload); close(); onDeleted?.(d.payload);
      say(`Deleted ${targets.length === 1 ? targets[0].ref : plural(targets.length, 'finding')}.`, { undo: () => { vulnStore.restore(snapshot); setToast({ tone: 'info', message: 'Delete undone.' }); } });
    }} />;
  }
  if (d?.type === 'assign') node = <AssignDialog count={d.payload.length} onClose={close} onSave={(who, email) => { vulnStore.bulk(d.payload, () => ({ assignedTo: who, assigneeEmail: email }), `Demo Admin assigned this finding to ${who}`); close(); say(`Assigned ${plural(d.payload.length, 'finding')} to ${who}.`); }} />;
  if (d?.type === 'status') node = <StatusDialog count={d.payload.length} onClose={close} onSave={(to) => { vulnStore.bulk(d.payload, () => ({ status: to, ...(to === 'remediated' ? { remediatedAt: todayIso() } : {}) }), `Demo Admin moved this finding to ${statusLabel(to)}`); close(); say(`Moved ${plural(d.payload.length, 'finding')} to ${statusLabel(to)}.`); }} />;
  if (d?.type === 'tag') node = <TagDialog count={d.payload.length} onClose={close} onSave={(tags) => { vulnStore.bulk(d.payload, (f) => ({ tags: [...new Set([...f.tags, ...tags])] }), `Demo Admin tagged this finding ${tags.join(', ')}`); close(); say(`Tagged ${plural(d.payload.length, 'finding')}.`); }} />;

  const ui = (
    <>
      {node}
      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
      {toast?.undo && <button type="button" className="vn-undo" onClick={toast.undo}>Undo</button>}
    </>
  );
  return { open, ui, say };
}
