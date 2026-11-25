import { useSyncExternalStore } from 'react';
import { auditedFindings, slaDefaults } from '../../data/vulnerabilitiesData.js';
import { nowIso, todayIso } from './vulnModel.js';

/*
 * In-memory store shared by the register, detail and Programme views. Every "write" here is a
 * local simulation: nothing is persisted and nothing is sent anywhere. A refresh restores the
 * audited snapshot.
 */
const initial = () => ({
  findings: structuredClone(auditedFindings),
  policy: { windows: { ...slaDefaults }, businessDays: false, custom: false },
  counters: { exception: 0, risk: 0, task: 0 },
});
let state = initial();
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const set = (next) => { state = next; emit(); };
const event = (label, note) => ({ id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, label, note, at: nowIso(), local: true });

function patchFinding(id, patch, label, note) {
  set({
    ...state,
    findings: state.findings.map((f) => (f.id === id ? { ...f, ...patch, updatedAt: todayIso(), history: label ? [event(label, note), ...f.history] : f.history } : f)),
  });
}

export const vulnStore = {
  subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
  get: () => state,
  reset: () => set(initial()),

  create(finding) {
    const id = Math.max(...state.findings.map((f) => f.id), 30) + 1;
    set({ ...state, findings: [{ ...finding, id, createdAt: todayIso(), updatedAt: todayIso(), comments: [], retests: [], history: [event('Demo Admin added this finding', 'Added by hand (prototype).')] }, ...state.findings] });
    return id;
  },
  update(id, patch) { patchFinding(id, patch, 'Demo Admin edited this finding'); },
  remove(ids) { set({ ...state, findings: state.findings.filter((f) => !ids.includes(f.id)) }); },
  restore(findings) { set({ ...state, findings }); },

  raiseException(id) {
    const n = state.counters.exception + 1;
    const ref = `EXC-L${String(n).padStart(2, '0')}`;
    state = { ...state, counters: { ...state.counters, exception: n } };
    patchFinding(id, { exception: ref }, 'Demo Admin raised an exception', `${ref} (prototype)`);
    return ref;
  },
  addToRisk(id, { title, likelihood, impact }) {
    const n = state.counters.risk + 1;
    const ref = `RISK-L${String(n).padStart(2, '0')}`;
    state = { ...state, counters: { ...state.counters, risk: n } };
    patchFinding(id, { risk: ref }, 'Demo Admin added this finding to the risk register', `${ref} “${title}” · inherent ${likelihood * impact} (prototype)`);
    return ref;
  },
  raiseTask(id, { assignee, email, due, priority }) {
    const n = state.counters.task + 1;
    const ref = `TASK-L${String(n).padStart(2, '0')}`;
    state = { ...state, counters: { ...state.counters, task: n } };
    patchFinding(id, { task: ref, ...(assignee ? { assignedTo: assignee, assigneeEmail: email } : {}) }, 'Demo Admin raised a remediation task', `${ref} · ${priority} priority · due ${due} (prototype)`);
    return ref;
  },
  bulk(ids, patch, label) { ids.forEach((id) => patchFinding(id, patch(state.findings.find((f) => f.id === id)), label)); },
  addComment(id, text) {
    set({ ...state, findings: state.findings.map((f) => (f.id === id ? { ...f, comments: [...f.comments, { id: `c-${Date.now()}`, text, at: nowIso(), by: 'Demo Admin (local)' }] } : f)) });
  },
  recordRetest(id, result, notes, moveTo) {
    const f = state.findings.find((x) => x.id === id);
    set({ ...state, findings: state.findings.map((x) => (x.id === id ? { ...x, retests: [{ id: `r-${Date.now()}`, result, notes, at: nowIso() }, ...x.retests] } : x)) });
    if (moveTo && moveTo !== f.status) patchFinding(id, { status: moveTo, ...(moveTo === 'remediated' ? { remediatedAt: todayIso() } : {}) }, 'Demo Admin recorded a retest', notes || undefined);
  },
  setPolicy(policy) { set({ ...state, policy }); },
  importRows(rows) {
    let id = Math.max(...state.findings.map((f) => f.id), 30);
    const created = rows.map((r) => ({ ...r, id: (id += 1), createdAt: todayIso(), updatedAt: todayIso(), comments: [], retests: [], history: [event('Demo Admin imported this finding', 'Imported in the prototype.')] }));
    set({ ...state, findings: [...created, ...state.findings] });
  },
};

export function useVulnStore() {
  return useSyncExternalStore(vulnStore.subscribe, vulnStore.get, vulnStore.get);
}
