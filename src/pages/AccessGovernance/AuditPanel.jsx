import { useMemo, useState } from 'react';
import {
  ArrowDown, ArrowUp, ArrowUpDown, Building2, ChevronDown, ChevronLeft, ChevronRight, ClipboardCheck, Download, FileClock, Fingerprint,
  KeyRound, Search, SearchX, ShieldAlert, ShieldCheck, ShieldOff, UserCheck, UserMinus, UserPlus, UserX, X,
} from 'lucide-react';
import { EmptyState } from './GovUi.jsx';
import { PAGE_SIZE, auditFacets, cx, filterEvents, formatDate, formatTime, plural, sortEvents } from './govModel.js';

const EMPTY = { q: '', blocked: false, action: '', actor: '', from: '', to: '' };

function actionIcon(action) {
  if (/blocked/i.test(action)) return ShieldAlert;
  if (/rule disabled/i.test(action)) return ShieldOff;
  if (/rule enabled/i.test(action)) return ShieldCheck;
  if (/review/i.test(action)) return ClipboardCheck;
  if (/unit/i.test(action)) return Building2;
  if (/password/i.test(action)) return KeyRound;
  if (/revoked/i.test(action)) return UserMinus;
  if (/deactivated/i.test(action)) return UserX;
  if (/reactivated|assigned/i.test(action)) return UserCheck;
  if (/created/i.test(action)) return UserPlus;
  return FileClock;
}
function actionTone(action) {
  if (/blocked|rule disabled|unit removed/i.test(action)) return 'danger';
  if (/revoked|deactivated|password/i.test(action)) return 'warn';
  return 'neutral';
}

function SortHeader({ label, col, sort, onSort }) {
  const active = sort.key === col;
  const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className={cx('gov-sort', active && 'is-active')} onClick={() => onSort(col)}>
        {label}<Icon size={13} aria-hidden="true" />
      </button>
    </th>
  );
}

export function AuditPanel({ events, verification, onVerify, onExport }) {
  const [f, setFilters] = useState(EMPTY);
  const [sort, setSort] = useState({ key: 'at', dir: 'desc' });
  const [page, setPage] = useState(1);
  const facets = useMemo(() => auditFacets(events), [events]);
  const filtered = useMemo(() => filterEvents(events, f), [events, f]);
  const sorted = useMemo(() => sortEvents(filtered, sort.key, sort.dir), [filtered, sort]);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const setF = (next) => { setFilters(next); setPage(1); };
  const set = (key, value) => setF((prev) => ({ ...prev, [key]: value }));
  const onSort = (key) => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'at' ? 'desc' : 'asc' }));
  const chips = [
    f.q.trim() && { key: 'q', label: `Search: “${f.q.trim()}”` },
    f.blocked && { key: 'blocked', label: 'Blocked self-elevation only' },
    f.action && { key: 'action', label: `Action: ${f.action}` },
    f.actor && { key: 'actor', label: `Who: ${f.actor}` },
    (f.from || f.to) && { key: 'dates', label: `Date: ${f.from ? formatDate(f.from) : 'start'} – ${f.to ? formatDate(f.to) : 'today'}` },
  ].filter(Boolean);
  const clearChip = (key) => setF((prev) => (key === 'dates' ? { ...prev, from: '', to: '' } : { ...prev, [key]: EMPTY[key] }));
  const onlySearch = chips.length === 1 && chips[0].key === 'q';
  const blockedCount = events.filter((e) => e.blocked).length;
  const dateError = f.from && f.to && f.from > f.to;

  return (
    <>
      <div className="gov-toolbar gov-toolbar--audit">
        <div className="gov-search">
          <Search size={15} aria-hidden="true" />
          <input type="search" aria-label="Search who, action, target and reason" placeholder="Search who, action, target or reason…" value={f.q}
            onChange={(e) => set('q', e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape' && f.q) { e.preventDefault(); set('q', ''); } }} />
          {f.q && <button type="button" className="gov-icon-button" aria-label="Clear search" onClick={() => set('q', '')}><X size={14} aria-hidden="true" /></button>}
        </div>
        <span className="gov-select">
          <select aria-label="Filter by action" value={f.action} onChange={(e) => set('action', e.target.value)}>
            <option value="">All actions</option>
            {facets.actions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </span>
        <span className="gov-select">
          <select aria-label="Filter by who made the change" value={f.actor} onChange={(e) => set('actor', e.target.value)}>
            <option value="">Anyone</option>
            {facets.actors.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </span>
        <fieldset className={cx('gov-dates', dateError && 'has-error')}>
          <legend className="gov-sr-only">Date range</legend>
          <label><span>From</span><input type="date" value={f.from} max={f.to || undefined} onChange={(e) => set('from', e.target.value)} aria-invalid={dateError ? 'true' : 'false'} aria-describedby={dateError ? 'audit-date-error' : undefined} /></label>
          <label><span>To</span><input type="date" value={f.to} min={f.from || undefined} onChange={(e) => set('to', e.target.value)} aria-invalid={dateError ? 'true' : 'false'} aria-describedby={dateError ? 'audit-date-error' : undefined} /></label>
        </fieldset>
        <label className={cx('gov-toggle-chip', f.blocked && 'is-on')}>
          <input type="checkbox" checked={f.blocked} onChange={(e) => set('blocked', e.target.checked)} />
          <ShieldAlert size={14} aria-hidden="true" />Blocked self-elevation attempts only
          <span className="gov-seg-count">{blockedCount}</span>
        </label>
        <div className="gov-toolbar-end gov-toolbar-actions">
          <button type="button" className="gov-button" onClick={onVerify}><Fingerprint size={15} aria-hidden="true" />Verify tamper-evidence</button>
          <button type="button" className="gov-button" onClick={() => onExport(chips.length ? sorted : sortEvents(events, 'at', 'desc'))} disabled={!events.length || (chips.length > 0 && !sorted.length)}
            title={chips.length ? 'Exports only the events that match the current filters, in the current sort order.' : 'Exports every event in the trail, newest first.'}>
            <Download size={15} aria-hidden="true" />{chips.length ? `Export ${sorted.length} filtered (CSV)` : `Export all ${events.length} (CSV)`}
          </button>
        </div>
      </div>

      <div className="gov-filterbar" aria-live="polite">
        <span className="gov-count">{chips.length ? `${filtered.length} of ${plural(events.length, 'event')}` : plural(events.length, 'event')}</span>
        {chips.map((chip) => (
          <span key={chip.key} className="gov-chip">{chip.label}<button type="button" aria-label={`Remove filter ${chip.label}`} onClick={() => clearChip(chip.key)}><X size={12} aria-hidden="true" /></button></span>
        ))}
        {chips.length > 1 && <button type="button" className="gov-link" onClick={() => setF(EMPTY)}>Clear all</button>}
        {dateError && <span className="gov-field-error" id="audit-date-error">The start date is after the end date.</span>}
        {verification && <span className="gov-verified"><Fingerprint size={13} aria-hidden="true" />Checked locally at {formatTime(verification.at)}: {verification.ok ? 'chain intact' : 'mismatch'} (demo)</span>}
      </div>

      {!events.length ? (
        <EmptyState icon={FileClock} title="No access changes recorded yet">
          Role assignments, revocations, password resets and account changes appear here as they happen, along with who made them and why.
        </EmptyState>
      ) : !filtered.length ? (
        onlySearch ? (
          <EmptyState icon={SearchX} tone="filter" title={`No events mention “${f.q.trim()}”`} actions={<button type="button" className="gov-button" onClick={() => set('q', '')}>Clear search</button>}>
            Search looks at who made the change, the action, the target and the reason. Check the spelling or try part of a username.
          </EmptyState>
        ) : (
          <EmptyState icon={SearchX} tone="filter" title={f.blocked && chips.length === 1 ? 'No blocked self-elevation attempts' : 'No events match these filters'}
            actions={<button type="button" className="gov-button" onClick={() => setF(EMPTY)}>{f.blocked && chips.length === 1 ? 'Show all events' : 'Clear filters'}</button>}>
            {f.blocked && chips.length === 1
              ? `Nobody has tried to give themselves conflicting access. The trail still holds ${plural(events.length, 'other event')}.`
              : `${plural(events.length, 'event')} exist, but none match all ${chips.length} filters. Remove a filter to widen the results.`}
          </EmptyState>
        )
      ) : (
        <>
          <div className="gov-table-wrap">
            <table className="gov-table gov-table--audit">
              <caption className="gov-sr-only">Access audit trail, {sort.key === 'at' ? 'by time' : `by ${sort.key}`}, page {current} of {pages}</caption>
              <thead>
                <tr>
                  <SortHeader label="When" col="at" sort={sort} onSort={onSort} />
                  <SortHeader label="Who" col="who" sort={sort} onSort={onSort} />
                  <SortHeader label="Action" col="action" sort={sort} onSort={onSort} />
                  <SortHeader label="Target" col="target" sort={sort} onSort={onSort} />
                  <th scope="col">Why</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => {
                  const Icon = actionIcon(e.action);
                  const thin = e.why.trim().length < 5;
                  return (
                    <tr key={e.id} className={cx(e.blocked && 'is-blocked', e.local && 'is-new')}>
                      <td data-label="When" className="gov-when"><span>{formatDate(e.at)}</span><span className="gov-sub">{formatTime(e.at)}</span></td>
                      <td data-label="Who"><span className="gov-who"><span className="gov-avatar" aria-hidden="true">{e.who.split(' ').map((p) => p[0]).join('').slice(0, 2)}</span>{e.who}</span></td>
                      <td data-label="Action">
                        <span className={cx('gov-action', `gov-action--${actionTone(e.action)}`)}><Icon size={13} aria-hidden="true" />{e.action}</span>
                        {e.local && <span className="gov-new-tag">This session</span>}
                      </td>
                      <td data-label="Target" className="gov-target">{e.target}</td>
                      <td data-label="Why" className="gov-why">
                        {e.why || <span className="gov-muted">No reason given</span>}
                        {e.why && thin && <span className="gov-thin" title="Reasons this short are hard to rely on as audit evidence.">Short reason</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <nav className="gov-pager" aria-label="Audit trail pages">
            <span>Showing {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, sorted.length)} of {sorted.length}</span>
            <div>
              <button type="button" className="gov-button gov-button--sm" onClick={() => setPage(current - 1)} disabled={current === 1}><ChevronLeft size={14} aria-hidden="true" />Previous</button>
              <span aria-current="page">Page {current} of {pages}</span>
              <button type="button" className="gov-button gov-button--sm" onClick={() => setPage(current + 1)} disabled={current === pages}>Next<ChevronRight size={14} aria-hidden="true" /></button>
            </div>
          </nav>
        </>
      )}
    </>
  );
}
