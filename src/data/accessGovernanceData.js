/*
 * Access Governance mock data.
 *
 * Two datasets, kept apart on purpose:
 *  - `snapshot` reproduces what the read-only production audit observed on 25 Nov 2026
 *    (docs/audits/GOVERNANCE_PRODUCTION_AUDIT.md): no organisation units, the eight
 *    shipped SoD rules (all enabled), no access-review campaigns and the 17 audit events.
 *    Target usernames match the accounts already present in src/data/usersData.js.
 *  - `demo` is synthetic. Every id starts with `demo-` and every name is invented, so it
 *    can show the states production had no data for (units, campaigns, blocked attempts).
 */

export const unitKinds = [
  { value: 'department', label: 'Department', plural: 'Departments', hint: 'A functional team such as IT Security or Finance.' },
  { value: 'business_unit', label: 'Business Unit', plural: 'Business Units', hint: 'A line of business or legal entity.' },
  { value: 'asset_group', label: 'Asset Group', plural: 'Asset Groups', hint: 'A set of systems or data, such as payment servers.' },
];

/** The eight rules shipped with NVector, as observed in production. Text is unchanged. */
export const sodCatalogue = [
  { id: 'SOD-01', name: 'Create and approve the same risk', severity: 'block', description: 'A person must not approve their own risk assessment.', permissions: ['risk.approve_treatment', 'risk.create'], domain: 'Risk' },
  { id: 'SOD-02', name: 'Author and publish the same policy', severity: 'block', description: 'Self-publishing bypasses review.', permissions: ['policies.create', 'policies.publish'], domain: 'Policies' },
  { id: 'SOD-03', name: 'Edit and approve the same live policy', severity: 'block', description: 'Editing and approving the same live policy.', permissions: ['policies.approve', 'policies.edit_published'], domain: 'Policies' },
  { id: 'SOD-04', name: 'Create users and grant admin roles', severity: 'block', description: 'Stops one rogue or compromised account creating admin accounts for itself.', permissions: ['users.assign_role_admin_level', 'users.create'], domain: 'Users and roles' },
  { id: 'SOD-05', name: 'Audit visibility combined with control over access itself', severity: 'warn', description: 'Whoever controls the audit evidence should not also control the permissions that evidence covers.', permissions: ['admin.roles.edit', 'audit.export'], domain: 'Users and roles' },
  { id: 'SOD-06', name: 'Vulnerability risk acceptance at operational level', severity: 'warn', description: 'Risk acceptance should require manager-or-above authority, not the operational staff who edit the finding.', permissions: ['vuln.accept_risk', 'vuln.edit'], domain: 'Vulnerabilities' },
  { id: 'SOD-07', name: 'Handle and delete the same incident', severity: 'warn', description: 'The person handling an incident should not be able to erase it.', permissions: ['incidents.delete', 'incidents.edit'], domain: 'Incidents' },
  { id: 'SOD-08', name: 'Score and accept the same risk', severity: 'block', description: 'Scoring and formally accepting the same risk.', permissions: ['risk.accept_risk', 'risk.assess'], domain: 'Risk' },
];

/** Readable names for the permission keys used by the rules. Keys stay visible as secondary text. */
export const permissionLabels = {
  'risk.approve_treatment': 'Approve risk treatment',
  'risk.create': 'Create risks',
  'policies.create': 'Create policies',
  'policies.publish': 'Publish policies',
  'policies.approve': 'Approve policies',
  'policies.edit_published': 'Edit published policies',
  'users.assign_role_admin_level': 'Assign admin-level roles',
  'users.create': 'Create users',
  'admin.roles.edit': 'Edit roles',
  'audit.export': 'Export audit evidence',
  'vuln.accept_risk': 'Accept vulnerability risk',
  'vuln.edit': 'Edit vulnerabilities',
  'incidents.delete': 'Delete incidents',
  'incidents.edit': 'Edit incidents',
  'risk.accept_risk': 'Accept risks',
  'risk.assess': 'Score risks',
};

export const currentActor = 'Demo Admin';

// dd/mm/yyyy, hh:mm:ss exactly as shown in production, converted to local ISO strings.
const at = (stamp) => {
  const [date, time] = stamp.split(', ');
  const [d, m, y] = date.split('/');
  return `${y}-${m}-${d}T${time}`;
};

const snapshotEvents = [
  ['22/11/2026, 22:23:30', 'Role assigned', 'maizah_k', 'erwe'],
  ['22/11/2026, 22:22:40', 'Assignment revoked', 'maizah_k', 'gf'],
  ['22/11/2026, 22:21:43', 'Assignment revoked', 'maizah_k', 'rt'],
  ['22/11/2026, 22:15:49', 'Password reset forced', 'maizah_k', 'app'],
  ['15/11/2026, 22:36:39', 'Password reset forced', 'Khan_nimra592', 't'],
  ['15/11/2026, 22:02:34', 'Password reset forced', 'Khan_nimra592', 'h'],
  ['15/11/2026, 18:49:37', 'Role assigned', 'Khan_nimra592', 'test'],
  ['15/11/2026, 18:48:26', 'Assignment revoked', 'Khan_nimra592', 'gt'],
  ['13/11/2026, 22:59:15', 'Password reset forced', 'Khan_nimra592', 's'],
  ['13/11/2026, 22:51:47', 'Password reset forced', 'Khan_nimra592', 'd'],
  ['06/09/2026, 17:28:13', 'User created', 'maizah_k', 'Test case run'],
  ['06/09/2026, 16:03:09', 'Password reset forced', 'Khan_nimra592', 'user has forgotten her password'],
  ['06/09/2026, 16:02:35', 'User reactivated', 'Khan_nimra592', 'usr has returned'],
  ['06/09/2026, 16:02:15', 'User deactivated', 'Khan_nimra592', 'user has returned'],
  ['06/09/2026, 16:02:03', 'User reactivated', 'Khan_nimra592', 'user has returned'],
  ['06/09/2026, 16:01:28', 'User deactivated', 'Khan_nimra592', 'user has been left'],
  ['05/09/2026, 20:37:48', 'User created', 'Khan_nimra592', 'for Security purpose'],
].map(([stamp, action, target, why], i) => ({ id: `evt-${String(17 - i).padStart(2, '0')}`, at: at(stamp), who: currentActor, action, target, why, blocked: false }));

const demoUnits = [
  { id: 'demo-u-tech', name: 'Technology', kind: 'business_unit', parentId: null, members: 64 },
  { id: 'demo-u-itsec', name: 'IT Security', kind: 'department', parentId: 'demo-u-tech', members: 14 },
  { id: 'demo-u-infra', name: 'Infrastructure', kind: 'department', parentId: 'demo-u-tech', members: 22 },
  { id: 'demo-u-prod-servers', name: 'Production servers', kind: 'asset_group', parentId: 'demo-u-infra', members: 9 },
  { id: 'demo-u-finance', name: 'Finance & Treasury', kind: 'business_unit', parentId: null, members: 38 },
  { id: 'demo-u-payments', name: 'Payments', kind: 'department', parentId: 'demo-u-finance', members: 17 },
  { id: 'demo-u-card-data', name: 'Cardholder data environment', kind: 'asset_group', parentId: 'demo-u-payments', members: 6 },
  { id: 'demo-u-risk', name: 'Risk & Compliance', kind: 'department', parentId: null, members: 11 },
];

const demoPeople = ['Hana Ruiz', 'Tomasz Weller', 'Ifeoma Adeyemi', 'Grace Lindqvist', 'Rafael Moreau'];

const demoCampaigns = [
  { id: 'demo-c-q4-priv', name: 'Q4 privileged access review', scope: { type: 'roles', ids: ['system-organisation-owner', 'system-user-administrator', 'system-ciso-executive'] }, reviewerMode: 'people', reviewers: ['Hana Ruiz', 'Tomasz Weller'], dueDate: '2026-12-12', createdAt: '2026-11-10T09:15:00', createdBy: 'Demo Admin', reminder: 'weekly', total: 18, certified: 9, revoked: 2, completedAt: null, instructions: 'Revoke anything not used in the last 90 days.' },
  { id: 'demo-c-payments', name: 'Payments access recertification', scope: { type: 'units', ids: ['demo-u-payments', 'demo-u-card-data'] }, reviewerMode: 'managers', reviewers: ['Ifeoma Adeyemi'], dueDate: '2026-11-20', createdAt: '2026-10-28T14:02:00', createdBy: 'Demo Admin', reminder: 'twice_weekly', total: 23, certified: 15, revoked: 1, completedAt: null, instructions: '' },
  { id: 'demo-c-annual', name: 'Annual all-staff access review', scope: { type: 'all', ids: [] }, reviewerMode: 'managers', reviewers: ['Grace Lindqvist', 'Rafael Moreau', 'Hana Ruiz'], dueDate: '2026-08-31', createdAt: '2026-07-01T08:30:00', createdBy: 'Demo Admin', reminder: 'weekly', total: 113, certified: 104, revoked: 9, completedAt: '2026-08-29T17:40:00', instructions: '' },
  { id: 'demo-c-infra', name: 'Infrastructure admin review', scope: { type: 'units', ids: ['demo-u-infra'] }, reviewerMode: 'owners', reviewers: ['Tomasz Weller'], dueDate: '2026-12-19', createdAt: '2026-11-24T11:00:00', createdBy: 'Demo Admin', reminder: 'none', total: 22, certified: 0, revoked: 0, completedAt: null, instructions: '' },
];

const demoEvents = [
  ['2026-11-24T11:00:12', 'Demo Admin', 'Access review launched', 'Infrastructure admin review', 'Quarterly review of admin access on infrastructure.'],
  ['2026-11-23T16:41:05', 'Tomasz Weller', 'Self-elevation blocked', 'Tomasz Weller', 'Tried to assign the Organisation Owner role to own account.', true],
  ['2026-11-21T10:12:44', 'Demo Admin', 'SoD rule disabled', 'SOD-07', 'Incident team is a single analyst until the January hire; compensating weekly review agreed.'],
  ['2026-11-19T09:30:18', 'Hana Ruiz', 'Role assigned', 'ifeoma.a (demo)', 'Covering the payments approver role during annual leave.'],
  ['2026-11-18T15:03:51', 'Rafael Moreau', 'Self-elevation blocked', 'Rafael Moreau', 'Tried to add policies.publish to a role that already holds policies.create.', true],
  ['2026-11-14T13:22:09', 'Demo Admin', 'Assignment revoked', 'grace.l (demo)', 'Moved to Risk & Compliance; Payments access no longer needed.'],
  ['2026-11-12T08:47:30', 'Demo Admin', 'SoD rule disabled', 'SOD-05', 'Audit export is temporarily held by the access admin while the auditor account is provisioned.'],
  ['2026-11-10T09:15:02', 'Demo Admin', 'Access review launched', 'Q4 privileged access review', 'Quarterly privileged access certification.'],
  ['2026-11-04T17:55:16', 'Demo Admin', 'Org unit created', 'Cardholder data environment', 'Separates PCI-scoped systems for tighter scoping.'],
  ['2026-10-30T12:08:37', 'Hana Ruiz', 'Password reset forced', 'tomasz.w (demo)', 'Credentials appeared in a phishing simulation report.'],
  ['2026-10-28T14:02:41', 'Demo Admin', 'Access review launched', 'Payments access recertification', 'Pre-audit recertification for the payments estate.'],
  ['2026-10-22T09:01:00', 'Grace Lindqvist', 'User deactivated', 'contractor-07 (demo)', 'Contract ended on 21 October.'],
  ['2026-10-15T11:36:20', 'Demo Admin', 'User created', 'rafael.m (demo)', 'New starter in Infrastructure.'],
  ['2026-10-02T10:20:55', 'Ifeoma Adeyemi', 'Self-elevation blocked', 'Ifeoma Adeyemi', 'Tried to approve a risk treatment on a risk the same account created.', true],
  ['2026-09-18T16:10:03', 'Demo Admin', 'Role assigned', 'hana.r (demo)', 'Promoted to Security Lead.'],
  ['2026-08-29T17:40:11', 'Demo Admin', 'Access review completed', 'Annual all-staff access review', '104 certified, 9 revoked.'],
  ['2026-07-01T08:30:44', 'Demo Admin', 'Access review launched', 'Annual all-staff access review', 'Annual recertification required by the access control policy.'],
  ['2026-06-14T09:44:29', 'Demo Admin', 'Org unit created', 'Technology', 'Initial access scoping set-up.'],
].map(([when, who, action, target, why, blocked = false], i, list) => ({ id: `demo-e-${String(list.length - i).padStart(2, '0')}`, at: when, who, action, target, why, blocked }));

export const governanceDatasets = {
  snapshot: {
    label: 'Audited snapshot',
    note: 'Matches the production page as audited on 25 Nov 2026: no units, 8 shipped rules (all on), no review campaigns, 17 audit events.',
    units: [],
    ruleState: Object.fromEntries(sodCatalogue.map((rule) => [rule.id, true])),
    campaigns: [],
    events: snapshotEvents,
    people: [currentActor],
  },
  demo: {
    label: 'Extended demo',
    note: 'Synthetic records invented for this prototype. None of these units, people, campaigns or events exist in production.',
    units: demoUnits,
    ruleState: { ...Object.fromEntries(sodCatalogue.map((rule) => [rule.id, true])), 'SOD-05': false, 'SOD-07': false },
    campaigns: demoCampaigns,
    events: demoEvents,
    people: [currentActor, ...demoPeople],
  },
};

export const reminderOptions = [
  { value: 'none', label: 'No reminders' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'twice_weekly', label: 'Twice a week' },
];

export const reviewerModes = [
  { value: 'managers', label: 'Line managers', hint: 'Each person’s manager confirms their access.' },
  { value: 'owners', label: 'Role owners', hint: 'Whoever owns each role confirms who holds it.' },
  { value: 'people', label: 'Named reviewers', hint: 'Pick the people who review every account in scope.' },
];
