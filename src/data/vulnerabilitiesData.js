/*
 * Vulnerabilities prototype data, taken from the read-only production audit
 * (docs/audits/VULNERABILITIES_PRODUCTION_AUDIT.md, revision 2). Local state only; nothing here
 * talks to production. Assignee names are replaced with a dummy owner.
 */

/** Production computed SLA against 25 Nov 2026; pinning "today" keeps the audited values reproducible. */
export const AUDIT_TODAY = '2026-11-25';

export const severities = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
  { value: 'info', label: 'Informational' },
];

export const statuses = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'pending_retest', label: 'Pending Retest' },
  { value: 'remediated', label: 'Remediated' },
  { value: 'risk_accepted', label: 'Risk Accepted' },
  { value: 'false_positive', label: 'False Positive' },
  { value: 'reopened', label: 'Reopened' },
];
export const closedStatuses = ['remediated', 'risk_accepted', 'false_positive'];

export const exposures = [
  { value: 'internet-facing', label: 'Internet-facing', hint: 'Reachable from outside the network' },
  { value: 'internal', label: 'Internal', hint: 'Reachable from inside the network' },
  { value: 'isolated', label: 'Isolated', hint: 'Segmented or air-gapped — materially harder to reach' },
  { value: 'unknown', label: 'Unknown', hint: 'Nobody has established this yet' },
];

export const criticalities = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export const sources = [
  { value: 'manual', label: 'Manual entry' },
  { value: 'csv', label: 'Generic CSV' },
  { value: 'tenable', label: 'Tenable' },
  { value: 'qualys', label: 'Qualys' },
  { value: 'rapid7', label: 'Rapid7' },
];

export const retestResults = [
  { value: 'passed', label: 'Passed — no longer present', hint: 'Moves the finding to Remediated.', moveTo: 'remediated' },
  { value: 'failed', label: 'Failed — still present', hint: 'Reopens the finding.', moveTo: 'reopened' },
  { value: 'inconclusive', label: 'Inconclusive', hint: 'Recorded without changing the status.', moveTo: null },
];

/**
 * Priority factors exactly as production displayed them. Values production never showed are
 * absent on purpose: the prototype marks such findings "Unverified" rather than guessing.
 */
export const priorityFactors = {
  severityBase: { critical: 100, high: 70, medium: 40 },
  exposure: { internal: 1, 'internet-facing': 1.6 },
  criticality: { high: 1.25, medium: 1, low: 0.8 },
  exploitNone: 1,
};

/** Production "house defaults" (calendar days from first seen). */
export const slaDefaults = { critical: 7, high: 30, medium: 60, low: 90, info: 180 };

/** Asset inventory as offered by production's asset datalist. Only three refs/criticalities were audited. */
export const inventoryAssets = [
  'Old Reporting Server', 'Legacy Cheque Scanner', 'Loan Origination System', 'Treasury Management System',
  'DR Site — Islamabad', 'Karachi Data Centre', 'Backup Vault', 'Statement Archive (S3)', 'Executive Laptop Fleet',
  'Teller Workstations', 'Hardware Security Module', 'Web Application Firewall', 'Edge Router — HQ', 'Core Switch',
  'SIEM Platform', 'Active Directory Server', 'AML Monitoring System', 'SWIFT Interface Server', 'Card Management System',
  'ATM Switch', 'Mobile Banking App Backend', 'Internet Banking Portal', 'Core Banking Database', 'Branch Firewall',
  'Customer CRM', 'Core Banking Server',
].map((name) => ({ name, ...({
  'Treasury Management System': { id: 23, ref: 'AST-2026-0023', criticality: 'high' },
  'Loan Origination System': { id: 24, ref: 'AST-2026-0024', criticality: 'medium' },
  'Old Reporting Server': { id: 26, ref: 'AST-2026-0026', criticality: 'low' },
}[name] ?? { id: null, ref: null, criticality: null }) }));

const base = {
  epss: null, kev: false, source: 'manual', findingId: '', scannerId: '', cvssVector: '', businessUnit: '', reportedAs: '',
  assetCriticality: null, assignedTo: '', assigneeEmail: '', remediationNotes: '', tags: [], falsePositiveReason: '',
  dueManual: null, remediatedAt: null, exception: null, risk: null, comments: [], retests: [],
  description: 'Dummy finding for demonstration. Not a real vulnerability.',
  history: [{ id: 'h1', label: 'Demo Admin added this finding', note: 'Added by hand.', at: '2026-11-03T03:54:00' }],
};

export const auditedFindings = [
  { ...base, id: 29, ref: 'VUL-002', title: 'Dummy - Missing security patches on treasury host', cve: 'CVE-2023-0002', severity: 'critical', cvss: 9.1, asset: 'Treasury Management System', exposure: 'internal', ip: '10.0.0.2', port: '3389', service: 'rdp', status: 'in_progress', task: 'TASK-007', firstSeen: '2026-11-03', lastSeen: '2026-11-03', createdAt: '2026-11-03', updatedAt: '2026-11-22' },
  { ...base, id: 28, ref: 'VUL-001', title: 'Dummy - Outdated TLS configuration on loan portal', cve: 'CVE-2023-0001', severity: 'high', cvss: 7.5, asset: 'Loan Origination System', exposure: 'internet-facing', ip: '10.0.0.1', port: '443', service: 'https', status: 'in_progress', assignedTo: 'Dummy Remediation Owner', task: 'TASK-008', firstSeen: '2026-11-03', lastSeen: '2026-11-03', createdAt: '2026-11-03', updatedAt: '2026-11-22' },
  { ...base, id: 30, ref: 'VUL-003', title: 'Dummy - Default credentials on reporting server', cve: '', severity: 'medium', cvss: 5.3, asset: 'Old Reporting Server', exposure: 'internal', ip: '10.0.0.3', port: '8080', service: 'http', status: 'open', task: null, firstSeen: '2026-11-03', lastSeen: '2026-11-03', createdAt: '2026-11-03', updatedAt: '2026-11-03' },
];

/** Production Group by options, in production order (value: field key). */
export const groupOptions = [
  ['', 'No grouping'], ['asset', 'Asset'], ['asset_criticality', 'Asset criticality'], ['assigned_to', 'Assigned to'],
  ['business_unit', 'Business unit'], ['created', 'Created'], ['cvss_vector', 'CVSS vector'], ['exposure', 'Exposure'],
  ['finding_id', 'Finding id'], ['first_seen', 'First seen'], ['ip', 'IP address'], ['kev', 'Known exploited'],
  ['last_seen', 'Last seen'], ['updated', 'Last updated'], ['port', 'Port'], ['remediated_at', 'Remediated'],
  ['due_date', 'Remediation due'], ['source', 'Scanner'], ['scanner_id', 'Scanner id'], ['service', 'Service'],
  ['severity', 'Severity'], ['status', 'Status'],
];

/** Export column picker (36, production order). */
export const exportColumns = [
  'Ref', 'Title', 'Severity', 'Status', 'Exposure', 'Tags', 'CVE', 'CVSS score', 'CVSS vector', 'Kev', 'Epss', 'Priority score',
  'Asset', 'Asset label', 'Asset criticality', 'IP address', 'Port', 'Service', 'Business unit', 'Assigned to', 'Assigned to email',
  'First seen', 'Last seen', 'Due date', 'Remediated at', 'Source', 'External ID', 'Scanner ID', 'Linked task', 'Linked exception',
  'Linked risk', 'False positive reason', 'Description', 'Remediation notes', 'Created at', 'Updated at',
];

/** Import column requirements (26, production wording). */
export const importColumns = [
  ['Finding ID', false, "Free text / your scanner's unique ID"], ['Title', true, 'Free text'],
  ['Severity', true, 'critical | high | medium | low | info'], ['Asset', true, 'Host / asset name'],
  ['Asset criticality', false, 'critical | high | medium | low'],
  ['Status', false, 'open | in_progress | pending_retest | remediated | risk_accepted | false_positive | reopened'],
  ['Exposure', false, 'internet-facing | internal | isolated | unknown'], ['CVE', false, 'CVE-YYYY-NNNN (semicolon-separate multiples)'],
  ['CVSS', false, 'Number 0.0 - 10.0'], ['CVSS vector', false, 'CVSS vector string'], ['KEV', false, 'yes | no'],
  ['EPSS', false, 'Number 0.0 - 1.0'], ['IP address', false, 'IPv4 or IPv6 address'], ['Port', false, 'Number or text'],
  ['Service', false, 'Free text'], ['Scanner ID', false, 'Free text (plugin / QID)'], ['Assigned to', false, 'Full name'],
  ['Assignee email', false, 'valid email'], ['First seen', false, 'YYYY-MM-DD'], ['Last seen', false, 'YYYY-MM-DD'],
  ['Due date', false, 'YYYY-MM-DD'], ['Tags', false, 'tag1;tag2;tag3'], ['Business unit', false, 'Free text'],
  ['Description', false, 'Free text'], ['Remediation notes', false, 'Free text'], ['False-positive reason', false, 'Free text'],
];

/** Production's organisation tag list was empty for the audited findings; new tags are typed freely. */
export const orgTags = [];
