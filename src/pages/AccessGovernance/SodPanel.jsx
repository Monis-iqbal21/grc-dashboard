import { useState } from 'react';
import { Ban, Download, PackageCheck, ShieldCheck } from 'lucide-react';
import { permissionLabels, sodCatalogue } from '../../data/accessGovernanceData.js';
import { EmptyState, MenuButton, SeverityBadge } from './GovUi.jsx';
import { cx, plural, radioGroupKeys } from './govModel.js';

export function PermissionChip({ permission }) {
  return (
    <span className="gov-perm">
      <span className="gov-perm-name">{permissionLabels[permission] ?? permission}</span>
      <code>{permission}</code>
    </span>
  );
}

/** The two permissions one person must not hold together, joined by a "not with" bridge. */
export function ConflictPair({ permissions, severity = 'block', off = false }) {
  const [a, b] = permissions;
  return (
    <div className={cx('gov-pair', `gov-pair--${severity}`, off && 'is-off')} role="group" aria-label={`${permissionLabels[a] ?? a} must not be combined with ${permissionLabels[b] ?? b}`}>
      <PermissionChip permission={a} />
      <span className="gov-pair-bridge" aria-hidden="true"><span /><Ban size={14} /><span /></span>
      <PermissionChip permission={b} />
    </div>
  );
}

const FILTERS = [
  { key: 'all', label: 'All rules' },
  { key: 'on', label: 'Enforced' },
  { key: 'off', label: 'Off' },
];

export function SodPanel({ ruleState, stats, onToggle, onExport }) {
  const [filter, setFilter] = useState('all');
  const rules = sodCatalogue.filter((rule) => filter === 'all' || (filter === 'on' ? ruleState[rule.id] : !ruleState[rule.id]));
  const count = { all: sodCatalogue.length, on: stats.enforced, off: stats.off };

  return (
    <>
      <div className="gov-toolbar">
        <div className="gov-seg" onKeyDown={radioGroupKeys} role="radiogroup" aria-label="Show rules">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" role="radio" aria-checked={filter === f.key} tabIndex={filter === f.key ? 0 : -1} className={cx(filter === f.key && 'is-active')} onClick={() => setFilter(f.key)}>
              {f.label}<span className="gov-seg-count">{count[f.key]}</span>
            </button>
          ))}
        </div>
        <p className="gov-toolbar-text">
          {stats.enforced} of {stats.total} enforced: {plural(stats.block, 'blocking rule')} and {plural(stats.warn, 'warning rule')}
        </p>
        <MenuButton className="gov-toolbar-end" label="Export rules" icon={Download} onSelect={onExport}
          items={[{ value: 'csv', label: 'CSV', hint: 'One row per rule, opens in Excel' }, { value: 'json', label: 'JSON', hint: 'For scripts and change records' }]} />
      </div>

      <p className="gov-panel-note">
        <PackageCheck size={14} aria-hidden="true" />
        <span>These rules ship with NVector and cannot be edited here. <strong>Block</strong> stops one person from holding both permissions; <strong>Warn</strong> allows it but flags the assignment. Every change asks for a reason and is recorded in the access audit trail.</span>
      </p>

      {!rules.length ? (
        <EmptyState icon={ShieldCheck} tone="filter" title={filter === 'off' ? 'Every rule is enforced' : 'No rules are enforced'} actions={<button type="button" className="gov-button" onClick={() => setFilter('all')}>Show all rules</button>}>
          {filter === 'off' ? 'Nothing is switched off, so every conflicting assignment is checked.' : 'All eight rules are switched off. Conflicting permissions are not being checked.'}
        </EmptyState>
      ) : (
        <ul className="gov-rules" aria-label="Segregation of duties rules">
          {rules.map((rule) => {
            const on = Boolean(ruleState[rule.id]);
            const stateId = `rule-state-${rule.id}`;
            return (
              <li key={rule.id} className={cx('gov-rule', `gov-rule--${rule.severity}`, !on && 'is-off')}>
                <div className="gov-rule-main">
                  <div className="gov-rule-head">
                    <span className="gov-rule-code">{rule.id}</span>
                    <h3 className="gov-rule-name">{rule.name}</h3>
                    <SeverityBadge severity={rule.severity} />
                    <span className="gov-shipped" title="Built into NVector; ships with every organisation">Shipped</span>
                  </div>
                  <p className="gov-rule-desc">{rule.description}</p>
                  <ConflictPair permissions={rule.permissions} severity={rule.severity} off={!on} />
                </div>
                <div className="gov-rule-side">
                  <span className={cx('gov-rule-state', on ? 'is-on' : 'is-off')} id={stateId}>{on ? 'Enforced' : 'Off'}</span>
                  <button type="button" role="switch" aria-checked={on} className="gov-switch" aria-label={`${rule.id}: ${rule.name}`} aria-describedby={stateId} onClick={() => onToggle(rule.id)}>
                    <span className="gov-switch-thumb" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
