import { Link } from 'react-router-dom';
import { ArrowRightLeft, ChevronDown, CircleDashed, Info, Save, UsersRound } from 'lucide-react';
import { NOT_PAIRED, chartBoxOptions, structureGroups } from '../../data/orgStructureData.js';
import './OrgStructure.css';

/**
 * Org structure — design-only reproduction of production `/admin/structure`.
 * Nothing on this page saves, maps or switches anything.
 */
export default function OrgStructure() {
  const remaining = structureGroups.filter((group) => group.chartBox === NOT_PAIRED).length;

  return (
    <div className="ost-page">
      <header className="ost-head">
        <h2 className="ost-title">Org structure</h2>
        <p className="ost-subtitle">The org chart is the one structure access follows. Until you switch over, access keeps following departments and teams exactly as now.</p>
      </header>

      <section className="ost-card" aria-labelledby="ost-card-title">
        <div className="ost-card-head">
          <h3 id="ost-card-title">Switch access over to the org chart</h3>
          <p>
            Pair every department with a Department box, every business unit with a Division box and every team with a Team box.{' '}
            Add any missing boxes on the <Link to="/org-hierarchy" className="ost-link">org chart</Link> first.
          </p>
        </div>

        <div className="ost-table-wrap">
          <table className="ost-table">
            <caption className="ost-sr-only">Departments, business units and teams to pair with org chart boxes</caption>
            <thead>
              <tr>
                <th scope="col">Type</th>
                <th scope="col">Name</th>
                <th scope="col">Chart box</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {structureGroups.map((group) => (
                <tr key={group.id}>
                  <td data-label="Type">
                    <span className="ost-type"><UsersRound size={13} aria-hidden="true" />{group.type}</span>
                  </td>
                  <th scope="row" data-label="Name" className="ost-name">{group.name}</th>
                  <td data-label="Chart box">
                    <span className="ost-select">
                      <select aria-label={`Chart box for ${group.name}`} aria-describedby={`ost-status-${group.id}`} defaultValue={group.chartBox}>
                        {chartBoxOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                      <ChevronDown size={14} aria-hidden="true" />
                    </span>
                  </td>
                  <td data-label="Status">
                    <span className="ost-status" id={`ost-status-${group.id}`}><CircleDashed size={13} aria-hidden="true" />{group.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ost-actions">
          {/* Design-only: these buttons mirror production's state and deliberately do nothing. */}
          <button type="button" className="ost-button" aria-describedby="ost-preview-note">
            <Save size={15} aria-hidden="true" />Save pairs
          </button>
          <button type="button" className="ost-button ost-button--primary" disabled title={`${remaining} still to pair`}>
            <ArrowRightLeft size={15} aria-hidden="true" />Switch over…
          </button>
          <span className="ost-remaining" role="status">{remaining} still to pair</span>
        </div>
      </section>

      <p className="ost-local-note" id="ost-preview-note">
        <Info size={13} aria-hidden="true" />
        Design preview of the production page. Save pairs and Switch over do not run in this prototype, and nothing is sent to production.
      </p>
    </div>
  );
}
