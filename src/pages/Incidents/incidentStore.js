import { useSyncExternalStore } from 'react';
import { demoIncidents } from '../../data/incidentsData.js';
import { nowIso } from './incidentModel.js';

/*
 * Local store. Production has no incidents, so the prototype starts EMPTY (the faithful production
 * state). "Load demo data" adds fictional records; "Show production state" removes them again.
 * Records the reviewer logs are kept separate from demo records. Nothing leaves the browser tab.
 */
let state = { incidents: [], demoLoaded: false };
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const set = (next) => { state = next; emit(); };
const note = (text, kind = 'note') => ({ id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text, kind, at: nowIso(), by: 'Demo Admin (local)' });

export const incidentStore = {
  subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
  get: () => state,
  loadDemo() { if (!state.demoLoaded) set({ incidents: [...state.incidents.filter((i) => !i.demo), ...structuredClone(demoIncidents)], demoLoaded: true }); },
  clearDemo() { set({ incidents: state.incidents.filter((i) => !i.demo), demoLoaded: false }); },
  create(incident) {
    const id = Math.max(200, ...state.incidents.map((i) => i.id)) + 1;
    const at = nowIso();
    set({ ...state, incidents: [{ ...incident, id, demo: false, loggedAt: at, createdAt: at, updatedAt: at, createdBy: 'Demo Admin (local)', notes: [note('Incident logged in the prototype.', 'event')] }, ...state.incidents] });
    return id;
  },
  update(id, patch, eventText) {
    set({ ...state, incidents: state.incidents.map((i) => (i.id === id ? { ...i, ...patch, updatedAt: nowIso(), notes: eventText ? [note(eventText, 'event'), ...i.notes] : i.notes } : i)) });
  },
  addNote(id, text) { set({ ...state, incidents: state.incidents.map((i) => (i.id === id ? { ...i, notes: [note(text), ...i.notes] } : i)) }); },
};

export function useIncidentStore() {
  return useSyncExternalStore(incidentStore.subscribe, incidentStore.get, incidentStore.get);
}
