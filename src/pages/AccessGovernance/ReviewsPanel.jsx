import { useState } from 'react';
import { ClipboardCheck, Plus, SearchX } from 'lucide-react';
import { CampaignStatus, EmptyState } from './GovUi.jsx';
import { campaignStatus, cx, decided, dueText, plural, progressPct, scopeSummary, formatDate, radioGroupKeys } from './govModel.js';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'completed', label: 'Completed' },
];

export function Progress({ campaign, compact }) {
  const pct = progressPct(campaign);
  const certified = campaign.total ? (campaign.certified / campaign.total) * 100 : 0;
  const revoked = campaign.total ? (campaign.revoked / campaign.total) * 100 : 0;
  return (
    <div className={cx('gov-progress', compact && 'gov-progress--compact')}>
      <div className="gov-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`${campaign.name} progress`} aria-valuetext={`${decided(campaign)} of ${campaign.total} accounts decided`}>
        <span className="gov-progress-cert" style={{ width: `${certified}%` }} />
        <span className="gov-progress-rev" style={{ width: `${revoked}%` }} />
      </div>
      <span className="gov-progress-text"><strong>{decided(campaign)}</strong> of {campaign.total}</span>
    </div>
  );
}

export function ReviewsPanel({ campaigns, units, onLaunch, onOpen }) {
  const [filter, setFilter] = useState('all');
  const withStatus = campaigns.map((c) => ({ ...c, status: campaignStatus(c) }));
  const openCount = withStatus.filter((c) => c.status !== 'completed').length;
  const rows = withStatus
    .filter((c) => filter === 'all' || (filter === 'open' ? c.status !== 'completed' : c.status === 'completed'))
    .sort((a, b) => (a.status === 'completed') - (b.status === 'completed') || a.dueDate.localeCompare(b.dueDate));
  const count = { all: campaigns.length, open: openCount, completed: campaigns.length - openCount };

  if (!campaigns.length) {
    return (
      <EmptyState icon={ClipboardCheck} title="No access reviews yet"
        actions={<button type="button" className="gov-button gov-button--primary" onClick={onLaunch}><Plus size={15} aria-hidden="true" />Launch campaign</button>}>
        A review campaign asks managers or role owners to confirm that each person still needs their access. Most teams review privileged roles every quarter and everyone once a year.
      </EmptyState>
    );
  }

  return (
    <>
      <div className="gov-toolbar">
        <div className="gov-seg" onKeyDown={radioGroupKeys} role="radiogroup" aria-label="Show campaigns">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" role="radio" aria-checked={filter === f.key} tabIndex={filter === f.key ? 0 : -1} className={cx(filter === f.key && 'is-active')} onClick={() => setFilter(f.key)}>
              {f.label}<span className="gov-seg-count">{count[f.key]}</span>
            </button>
          ))}
        </div>
        <button type="button" className="gov-button gov-button--primary gov-toolbar-end" onClick={onLaunch}><Plus size={15} aria-hidden="true" />Launch campaign</button>
      </div>
      {!rows.length ? (
        <EmptyState icon={SearchX} tone="filter" title={filter === 'open' ? 'No open campaigns' : 'No completed campaigns'} actions={<button type="button" className="gov-button" onClick={() => setFilter('all')}>Show all campaigns</button>}>
          {filter === 'open' ? 'Every campaign has finished.' : 'No campaign has finished yet.'}
        </EmptyState>
      ) : (
        <div className="gov-table-wrap">
          <table className="gov-table gov-table--reviews">
            <caption className="gov-sr-only">Access review campaigns</caption>
            <thead>
              <tr>
                <th scope="col">Campaign</th>
                <th scope="col">Scope</th>
                <th scope="col">Reviewers</th>
                <th scope="col">Due</th>
                <th scope="col">Progress</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td data-label="Campaign" className="gov-cell-primary">
                    <button type="button" className="gov-row-link" onClick={() => onOpen(c.id)}>{c.name}</button>
                    <span className="gov-sub">Created {formatDate(c.createdAt)}</span>
                  </td>
                  <td data-label="Scope">{scopeSummary(c.scope, units)}</td>
                  <td data-label="Reviewers">
                    <span className="gov-reviewers">
                      <span className="gov-avatars" aria-hidden="true">{c.reviewers.slice(0, 3).map((r) => <span key={r}>{r.split(' ').map((p) => p[0]).join('').slice(0, 2)}</span>)}</span>
                      <span>{c.reviewerMode === 'managers' ? 'Line managers' : c.reviewerMode === 'owners' ? 'Role owners' : plural(c.reviewers.length, 'reviewer')}</span>
                    </span>
                  </td>
                  <td data-label="Due">
                    <span className="gov-stack">
                      <span className="gov-due">{formatDate(c.dueDate)}</span>
                      <span className={cx('gov-sub', c.status === 'overdue' && 'is-overdue')}>{dueText(c)}</span>
                    </span>
                  </td>
                  <td data-label="Progress"><Progress campaign={c} compact /></td>
                  <td data-label="Status"><CampaignStatus status={c.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
