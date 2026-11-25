import { ChevronRight, Mail, MapPin, Pencil, Plus, Trash2, UserRoundCheck, UserRoundPen, UsersRound } from 'lucide-react';
import { ancestorsOf, cx, holderOf, statusOf, teamName } from './orgModel.js';
import { OrgModal, StatusBadge, TypeBadge, TypeIcon } from './OrgUi.jsx';

function Fact({ label, children, icon }) {
  return (
    <div className="org-fact">
      <dt>{icon}{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function OrgDetail({ index, id, onClose, onSelect, onEdit, onAddReport, onRemove }) {
  const record = index.byId.get(id);
  const holder = holderOf(record);
  const parent = record.parentId ? index.byId.get(record.parentId) : null;
  const path = ancestorsOf(index, id).map((ancestorId) => index.byId.get(ancestorId));
  const reports = (index.children.get(id) ?? []).map((childId) => index.byId.get(childId));
  const team = teamName(record.teamId);
  const sameAsBox = holder && holder.name === record.name;
  const nothingRecorded = !record.code && !record.location && !record.email;

  return (
    <OrgModal
      variant="drawer"
      eyebrow={<><TypeBadge kind={record.kind} /><StatusBadge status={statusOf(record)} /></>}
      title={record.name}
      description={record.archived
        ? 'This box is archived. It stays on the chart for reference.'
        : holder ? (sameAsBox ? (record.description || 'Position held by the person named in the box.') : `Held by ${holder.name}`) : 'Vacant: nobody is named for this box yet.'}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="org-button org-button--danger-text" onClick={() => onRemove(id)}><Trash2 size={15} aria-hidden="true" /> Remove</button>
          <span className="org-spacer" />
          {!record.archived && <button type="button" className="org-button" onClick={() => onAddReport(id)}><Plus size={15} aria-hidden="true" /> Add a report</button>}
          <button type="button" className="org-button org-button--primary" data-autofocus onClick={() => onEdit(id)}><Pencil size={15} aria-hidden="true" /> Edit</button>
        </>
      )}
    >
      <div className="org-detail">
        <nav className="org-path" aria-label="Reporting line">
          <ol>
            {path.length === 0 && <li className="org-path-top">Top of the chart</li>}
            {path.map((ancestor) => (
              <li key={ancestor.id}>
                <button type="button" onClick={() => onSelect(ancestor.id)}>
                  <TypeIcon kind={ancestor.kind} size={13} />{ancestor.name}
                </button>
                <ChevronRight size={13} aria-hidden="true" />
              </li>
            ))}
            <li aria-current="true" className="org-path-current"><TypeIcon kind={record.kind} size={13} />{record.name}</li>
          </ol>
        </nav>

        <section className="org-detail-section" aria-labelledby="org-detail-facts">
          <h3 id="org-detail-facts">Details</h3>
          <dl className="org-facts">
            <Fact label="Held by" icon={<UserRoundPen size={14} aria-hidden="true" />}>
              {holder ? (
                <span className="org-fact-holder">
                  {holder.name}
                  <span className={cx('org-account', holder.account && 'is-linked')}>
                    {holder.account ? <><UserRoundCheck size={12} aria-hidden="true" /> Platform account</> : 'Typed name, no platform account'}
                  </span>
                </span>
              ) : <span className="org-muted">Vacant</span>}
            </Fact>
            <Fact label="Reports to" icon={<ChevronRight size={14} aria-hidden="true" />}>
              {parent ? <button type="button" className="org-link" onClick={() => onSelect(parent.id)}>{parent.name}</button> : <span className="org-muted">Top of the chart</span>}
            </Fact>
            {record.code && <Fact label="Code">{record.code}</Fact>}
            {record.location && <Fact label="Location" icon={<MapPin size={14} aria-hidden="true" />}>{record.location}</Fact>}
            {record.email && <Fact label="Email" icon={<Mail size={14} aria-hidden="true" />}><a className="org-link" href={`mailto:${record.email}`}>{record.email}</a></Fact>}
            {record.kind === 'team' && <Fact label="Linked team" icon={<UsersRound size={14} aria-hidden="true" />}>{team || <span className="org-muted">Not linked to a Teams record</span>}</Fact>}
          </dl>
          {nothingRecorded && <p className="org-detail-note">No code, location or email is recorded for this box.</p>}
          {record.description && !sameAsBox && <p className="org-detail-description">{record.description}</p>}
        </section>

        <section className="org-detail-section" aria-labelledby="org-detail-reports">
          <h3 id="org-detail-reports">Direct reports <span className="org-count">{reports.length}</span></h3>
          {reports.length ? (
            <ul className="org-reports">
              {reports.map((child) => {
                const childHolder = holderOf(child);
                const sub = child.archived ? 'Archived' : childHolder ? (childHolder.name === child.name ? child.description || 'Position' : childHolder.name) : 'Vacant';
                const count = index.children.get(child.id)?.length ?? 0;
                return (
                  <li key={child.id}>
                    <button type="button" className={cx('org-report', `org-report--${child.kind}`, !childHolder && !child.archived && 'is-vacant', child.archived && 'is-archived')} onClick={() => onSelect(child.id)}>
                      <span className="org-report-icon"><TypeIcon kind={child.kind} size={15} /></span>
                      <span className="org-report-text"><strong>{child.name}</strong><span>{sub}</span></span>
                      {count > 0 && <span className="org-report-count">{count} report{count === 1 ? '' : 's'}</span>}
                      <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="org-detail-note">Nobody reports into this box yet.{!record.archived && <> <button type="button" className="org-link" onClick={() => onAddReport(id)}>Add a report</button></>}</p>
          )}
        </section>
      </div>
    </OrgModal>
  );
}
