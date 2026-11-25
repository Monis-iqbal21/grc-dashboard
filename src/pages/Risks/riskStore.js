import { useSyncExternalStore } from 'react';
import { appetiteDefaults, auditedRisks } from '../../data/risksData.js';
import { nowIso } from './riskModel.js';

/*
 * In-memory store shared by the register and detail routes so a change made on one page shows on
 * the other. Nothing is persisted: a page refresh restores the audited snapshot. No network calls.
 */
const initial = () => ({ risks: auditedRisks.map((r) => ({ ...r, localEvents: [] })), appetite: structuredClone(appetiteDefaults) });
let state = initial();
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const set = (next) => { state = next; emit(); };

export const riskStore = {
  subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
  get: () => state,

  /** Records a prototype-only event; kept apart from the audited production history. */
  addRisk(risk) {
    set({ ...state, risks: [{ ...risk, localEvents: [{ label: 'Created in prototype', at: nowIso(), by: 'Demo Admin (local)' }] }, ...state.risks] });
  },
  updateRisk(id, patch, eventLabel) {
    set({ ...state, risks: state.risks.map((r) => (r.id === id ? { ...r, ...patch, localEvents: eventLabel ? [{ label: eventLabel, at: nowIso(), by: 'Demo Admin (local)' }, ...r.localEvents] : r.localEvents } : r)) });
  },
  deleteRisk(id) { set({ ...state, risks: state.risks.filter((r) => r.id !== id) }); },
  addComment(id, text) {
    set({ ...state, risks: state.risks.map((r) => (r.id === id ? { ...r, comments: [...r.comments, { id: `c-${Date.now()}`, text, at: nowIso(), by: 'Demo Admin (local)' }] } : r)) });
  },
  setAppetite(appetite) { set({ ...state, appetite }); },
  importRisks(rows) {
    const stamp = nowIso();
    set({ ...state, risks: [...rows.map((r) => ({ ...r, localEvents: [{ label: 'Imported in prototype', at: stamp, by: 'Demo Admin (local)' }] })), ...state.risks] });
  },
};

export function useRiskStore() {
  return useSyncExternalStore(riskStore.subscribe, riskStore.get, riskStore.get);
}
