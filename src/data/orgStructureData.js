/*
 * Org Structure — static snapshot of production `/admin/structure` as audited on 25 Nov 2026
 * (docs/audits/STRUCTURE_PRODUCTION_AUDIT.md). Four legacy teams, none paired, and the only
 * chart-box option offered is "Not paired" because the production org chart has no Team boxes.
 */

export const NOT_PAIRED = 'Not paired';

export const structureGroups = [
  { id: 'team-grc-core', type: 'Team', name: 'GRC Core', chartBox: NOT_PAIRED, status: 'Needs a team box' },
  { id: 'team-infrastructure', type: 'Team', name: 'Infrastructure', chartBox: NOT_PAIRED, status: 'Needs a team box' },
  { id: 'team-security-operations', type: 'Team', name: 'Security Operations', chartBox: NOT_PAIRED, status: 'Needs a team box' },
  { id: 'team-third-party-risk', type: 'Team', name: 'Third-Party Risk', chartBox: NOT_PAIRED, status: 'Needs a team box' },
];

/** The only option the production dropdowns offer. */
export const chartBoxOptions = [NOT_PAIRED];
