import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, ClipboardCheck, FileClock, Info, ShieldCheck } from 'lucide-react';
import { currentActor, governanceDatasets, sodCatalogue, unitKinds } from '../../data/accessGovernanceData.js';
import { Toast } from './GovUi.jsx';
import { UnitsPanel } from './UnitsPanel.jsx';
import { RemoveUnitDialog, UnitForm } from './UnitDialogs.jsx';
import { SodPanel } from './SodPanel.jsx';
import { RuleChangeDialog } from './RuleChangeDialog.jsx';
import { ReviewsPanel } from './ReviewsPanel.jsx';
import { CampaignDetail, CampaignForm } from './CampaignDialogs.jsx';
import { AuditPanel } from './AuditPanel.jsx';
import { VerifyDialog } from './VerifyDialog.jsx';
import { exportAudit, exportRules } from './govExport.js';
import { TABS, campaignStatus, cx, formatDate, nowIso, plural, radioGroupKeys, sodStats, unitTree } from './govModel.js';
import './AccessGovernance.css';

function Overview({ units, stats, campaigns, events }) {
  const open = campaigns.filter((c) => campaignStatus(c) !== 'completed');
  const overdue = open.filter((c) => campaignStatus(c) === 'overdue').length;
  const blocked = events.filter((e) => e.blocked).length;
  const kinds = unitKinds.filter((k) => units.some((u) => u.kind === k.value)).length;
  const latest = events.reduce((max, e) => (e.at > max ? e.at : max), '');
  const items = [
    { key: 'units', icon: Building2, label: 'Organisation units', value: units.length, hint: units.length ? `${plural(kinds, 'kind')} in use` : 'None created yet' },
    { key: 'sod', icon: ShieldCheck, label: 'SoD rules enforced', value: <>{stats.enforced}<small>/{stats.total}</small></>, hint: stats.off ? `${stats.off} switched off` : 'All rules on', tone: stats.offBlock ? 'danger' : stats.off ? 'warn' : null },
    { key: 'reviews', icon: ClipboardCheck, label: 'Open access reviews', value: open.length, hint: overdue ? `${overdue} overdue` : open.length ? 'All on schedule' : 'None running', tone: overdue ? 'warn' : null },
    { key: 'audit', icon: FileClock, label: 'Audit events', value: events.length, hint: blocked ? `${plural(blocked, 'blocked attempt')}` : latest ? `Latest ${formatDate(latest)}` : 'Nothing recorded', tone: blocked ? 'warn' : null },
  ];
  return (
    <dl className="gov-overview" aria-label="Access governance overview">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.key} className={cx('gov-stat', item.tone && `is-${item.tone}`)}>
            <dt><Icon size={14} aria-hidden="true" />{item.label}</dt>
            <dd><strong>{item.value}</strong><span>{item.hint}</span></dd>
          </div>
        );
      })}
    </dl>
  );
}

export default function AccessGovernance() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === searchParams.get('tab')) ? searchParams.get('tab') : 'units';
  const [dataset, setDataset] = useState('snapshot');
  const [units, setUnits] = useState(() => governanceDatasets.snapshot.units);
  const [ruleState, setRuleState] = useState(() => governanceDatasets.snapshot.ruleState);
  const [campaigns, setCampaigns] = useState(() => governanceDatasets.snapshot.campaigns);
  const [events, setEvents] = useState(() => governanceDatasets.snapshot.events);
  const [verification, setVerification] = useState(null);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const tabRefs = useRef({});
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const notify = useCallback((message, tone = 'success') => {
    setToast({ message, tone });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 6000);
  }, []);
  const log = useCallback((action, target, why) => {
    setEvents((list) => [{ id: `local-${Date.now()}-${list.length}`, at: nowIso(), who: currentActor, action, target, why, blocked: false, local: true }, ...list]);
  }, []);

  const stats = useMemo(() => sodStats(ruleState), [ruleState]);
  const openReviews = campaigns.filter((c) => campaignStatus(c) !== 'completed').length;
  const counts = { units: units.length, sod: `${stats.enforced}/${stats.total}`, reviews: openReviews, audit: events.length };

  // Tabs live in the URL (?tab=) and push history, so refresh keeps the tab and Back returns to the previous one.
  const selectTab = (key, focus) => {
    if (key !== tab) {
      const next = new URLSearchParams(window.location.search);
      if (key === 'units') next.delete('tab'); else next.set('tab', key);
      setSearchParams(next);
    }
    if (focus) tabRefs.current[key]?.focus();
  };
  useEffect(() => { tabRefs.current[tab]?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [tab]);
  const onTabKey = (event) => {
    // Read the position from the focused tab: the URL-driven `tab` can lag one render behind fast key presses.
    const focused = TABS.findIndex((t) => tabRefs.current[t.key] === document.activeElement);
    const i = focused >= 0 ? focused : TABS.findIndex((t) => t.key === tab);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    selectTab(TABS[(to + TABS.length) % TABS.length].key, true);
  };

  const switchDataset = (key) => {
    if (key === dataset) return;
    const d = governanceDatasets[key];
    setDataset(key);
    setUnits(d.units);
    setRuleState(d.ruleState);
    setCampaigns(d.campaigns);
    setEvents(d.events);
    setVerification(null);
    notify(`Showing the ${d.label.toLowerCase()}. Local changes to the previous data were discarded.`, 'info');
  };

  /* ---------- Units ---------- */
  const saveUnit = (data) => {
    const editing = modal?.id;
    const tree = unitTree(units);
    if (editing) {
      const before = tree.byId.get(editing);
      setUnits((list) => list.map((u) => (u.id === editing ? { ...u, ...data } : u)));
      log('Org unit updated', data.name, before.name !== data.name ? `Renamed from ${before.name}.` : 'Kind or parent changed.');
      notify(`Saved changes to ${data.name}.`);
    } else {
      setUnits((list) => [...list, { id: `local-u-${Date.now()}`, ...data }]);
      const parent = data.parentId ? tree.byId.get(data.parentId)?.name : null;
      log('Org unit created', data.name, parent ? `Created under ${parent}.` : 'Created at the top level.');
      notify(`Created ${data.name}${parent ? ` under ${parent}` : ''}. Roles can now be scoped to it.`);
    }
    setModal(null);
  };
  const removeUnit = (id) => {
    const unit = units.find((u) => u.id === id);
    setUnits((list) => list.filter((u) => u.id !== id).map((u) => (u.parentId === id ? { ...u, parentId: unit.parentId } : u)));
    log('Org unit removed', unit.name, 'Removed from access scoping.');
    notify(`Removed ${unit.name}.`);
    setModal(null);
  };

  /* ---------- SoD ---------- */
  const confirmRule = (reason) => {
    const id = modal.id;
    const on = !ruleState[id];
    setRuleState((s) => ({ ...s, [id]: on }));
    log(on ? 'SoD rule enabled' : 'SoD rule disabled', id, reason);
    notify(`${id} is now ${on ? 'enforced' : 'off'}. The change and your reason were added to the access audit trail.`);
    setModal(null);
  };
  const runRuleExport = (format) => notify(`Downloaded ${exportRules(ruleState, format)}.`);

  /* ---------- Reviews ---------- */
  const launchCampaign = (data) => {
    const id = `local-c-${Date.now()}`;
    setCampaigns((list) => [{ id, createdAt: nowIso(), createdBy: currentActor, certified: 0, revoked: 0, completedAt: null, ...data }, ...list]);
    log('Access review launched', data.name, `${plural(data.total, 'account')} in scope, due ${formatDate(data.dueDate)}.`);
    notify(`Launched “${data.name}”. It is due ${formatDate(data.dueDate)}.`);
    setModal(null);
  };
  const remind = (id) => {
    const c = campaigns.find((x) => x.id === id);
    log('Review reminder logged', c.name, `${plural(c.total - c.certified - c.revoked, 'decision')} still pending. Recorded locally; no message was sent.`);
    notify(`Reminder recorded in the access audit trail for “${c.name}”. No email or notification was sent.`, 'info');
  };

  const ds = governanceDatasets[dataset];
  const panelProps = (key) => ({ role: 'tabpanel', id: `gov-panel-${key}`, 'aria-labelledby': `gov-tab-${key}`, className: 'gov-panel' });
  const campaign = modal?.type === 'campaign' ? campaigns.find((c) => c.id === modal.id) : null;

  return (
    <div className="gov-page">
      <header className="gov-head">
        <div className="gov-head-text">
          <h2 className="gov-title">Access Governance</h2>
          <p className="gov-subtitle">Set where roles apply, keep conflicting permissions apart, recertify who has access and trace every change.</p>
        </div>
        <div className="gov-dataset">
          <span id="gov-dataset-label">Sample data</span>
          <div className="gov-seg gov-seg--sm" role="radiogroup" aria-labelledby="gov-dataset-label" onKeyDown={radioGroupKeys}>
            {Object.entries(governanceDatasets).map(([key, value]) => (
              <button key={key} type="button" role="radio" aria-checked={dataset === key} tabIndex={dataset === key ? 0 : -1} className={cx(dataset === key && 'is-active')} title={value.note} onClick={() => switchDataset(key)}>{value.label}</button>
            ))}
          </div>
        </div>
      </header>

      <Overview units={units} stats={stats} campaigns={campaigns} events={events} />

      <section className="gov-workspace" aria-label="Access governance workspace">
        <div className="gov-tabs-scroll">
          <div className="gov-tabs" role="tablist" aria-label="Access governance areas" onKeyDown={onTabKey}>
            {TABS.map((t) => (
              <button key={t.key} ref={(el) => { tabRefs.current[t.key] = el; }} type="button" role="tab" id={`gov-tab-${t.key}`} aria-controls={`gov-panel-${t.key}`}
                aria-selected={tab === t.key} tabIndex={tab === t.key ? 0 : -1} className={cx('gov-tab', tab === t.key && 'is-active')} onClick={() => selectTab(t.key)}>
                {t.label}<span className="gov-tab-count">{counts[t.key]}</span>
              </button>
            ))}
          </div>
        </div>

        {tab === 'units' && (
          <div {...panelProps('units')}>
            <UnitsPanel units={units} onCreate={() => setModal({ type: 'unit' })} onEdit={(id) => setModal({ type: 'unit', id })} onRemove={(id) => setModal({ type: 'remove-unit', id })} />
          </div>
        )}
        {tab === 'sod' && (
          <div {...panelProps('sod')}>
            <SodPanel ruleState={ruleState} stats={stats} onToggle={(id) => setModal({ type: 'rule', id })} onExport={runRuleExport} />
          </div>
        )}
        {tab === 'reviews' && (
          <div {...panelProps('reviews')}>
            <ReviewsPanel campaigns={campaigns} units={units} onLaunch={() => setModal({ type: 'launch' })} onOpen={(id) => setModal({ type: 'campaign', id })} />
          </div>
        )}
        {tab === 'audit' && (
          <div {...panelProps('audit')}>
            <AuditPanel events={events} verification={verification} onVerify={() => setModal({ type: 'verify' })} onExport={(list) => notify(`Downloaded ${exportAudit(list)} with ${plural(list.length, 'event')}.`)} />
          </div>
        )}
      </section>

      <p className="gov-local-note"><Info size={13} aria-hidden="true" />{ds.note} Your changes are temporary: they last while you stay on this page (including switching tabs), and are lost if you leave Access Governance, refresh, or switch sample data. Nothing is sent to production.</p>

      {modal?.type === 'unit' && <UnitForm units={units} unit={modal.id ? units.find((u) => u.id === modal.id) : null} onClose={() => setModal(null)} onSave={saveUnit} />}
      {modal?.type === 'remove-unit' && <RemoveUnitDialog units={units} id={modal.id} onClose={() => setModal(null)} onConfirm={() => removeUnit(modal.id)} />}
      {modal?.type === 'rule' && sodCatalogue.some((r) => r.id === modal.id) && <RuleChangeDialog ruleId={modal.id} enabled={Boolean(ruleState[modal.id])} onClose={() => setModal(null)} onConfirm={confirmRule} />}
      {modal?.type === 'launch' && <CampaignForm units={units} people={ds.people} onClose={() => setModal(null)} onLaunch={launchCampaign} />}
      {campaign && <CampaignDetail campaign={campaign} units={units} isDemo={!campaign.id.startsWith('local-')} onClose={() => setModal(null)} onRemind={() => remind(campaign.id)} />}
      {modal?.type === 'verify' && <VerifyDialog events={events} onClose={() => setModal(null)} onDone={(r) => setVerification(r)} />}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
