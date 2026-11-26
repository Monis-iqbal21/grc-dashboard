/*
 * Incidents prototype data. Source of truth: docs/audits/INCIDENTS_PRODUCTION_AUDIT.md.
 * Production has NO incidents, so every record below is fictional demo data (flagged `demo: true`)
 * and only lives in local React state. Option lists are copied from production.
 */

/** "Now" for deadline maths, pinned so reporting clocks in screenshots stay reproducible. */
export const DEMO_NOW = '2026-11-27T10:00:00Z';

export const severities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
export const statuses = [
  { value: 'OPEN', label: 'OPEN' },
  { value: 'IN_PROGRESS', label: 'IN PROGRESS' },
  { value: 'RESOLVED', label: 'RESOLVED' },
  { value: 'CLOSED', label: 'CLOSED' },
];

/** Production form note: CRITICAL → 3-day clock, HIGH → 7-day clock (verified wording). */
export const reportingClockDays = { CRITICAL: 3, HIGH: 7 };
export const reportingNote = (sev) => `${sev} incidents automatically open a post-incident audit investigation and start a regulatory reporting deadline clock (${reportingClockDays[sev]} days) — missing it becomes a compliance breach.`;

/** Linked Risk options exactly as production lists them (from the audited Risk Register). */
export const riskOptions = [
  { id: 37, ref: 'R-004', label: 'R-004 · Dummy - Data centre power failure (score 4)' },
  { id: 36, ref: 'R-003', label: 'R-003 · Dummy - Regulatory reporting deadline missed (score 6)' },
  { id: 35, ref: 'R-002', label: 'R-002 · Dummy - Key supplier insolvency (score 8)' },
  { id: 34, ref: 'R-001', label: 'R-001 · Dummy - Ransomware disrupts core banking (score 15)' },
];

/** Affected Asset options as production lists them (24, newest first). */
export const assetOptions = [
  ['AST-2026-0024', 'Loan Origination System', 'medium'], ['AST-2026-0023', 'Treasury Management System', 'high'],
  ['AST-2026-0022', 'DR Site — Islamabad', 'critical'], ['AST-2026-0021', 'Karachi Data Centre', 'critical'],
  ['AST-2026-0020', 'Backup Vault', 'high'], ['AST-2026-0019', 'Statement Archive (S3)', 'high'],
  ['AST-2026-0018', 'Executive Laptop Fleet', 'medium'], ['AST-2026-0017', 'Teller Workstations', 'medium'],
  ['AST-2026-0016', 'Hardware Security Module', 'critical'], ['AST-2026-0015', 'Web Application Firewall', 'high'],
  ['AST-2026-0014', 'Edge Router — HQ', 'medium'], ['AST-2026-0013', 'Core Switch', 'high'],
  ['AST-2026-0012', 'SIEM Platform', 'high'], ['AST-2026-0011', 'Active Directory Server', 'high'],
  ['AST-2026-0010', 'AML Monitoring System', 'high'], ['AST-2026-0009', 'SWIFT Interface Server', 'critical'],
  ['AST-2026-0008', 'Card Management System', 'high'], ['AST-2026-0007', 'ATM Switch', 'critical'],
  ['AST-2026-0006', 'Mobile Banking App Backend', 'critical'], ['AST-2026-0005', 'Internet Banking Portal', 'critical'],
  ['AST-2026-0004', 'Core Banking Database', 'critical'], ['AST-2026-0003', 'Branch Firewall', 'medium'],
  ['AST-2026-0002', 'Customer CRM', 'high'], ['AST-2026-0001', 'Core Banking Server', 'critical'],
].map(([ref, name, criticality]) => ({ ref, name, criticality, label: `${ref} · ${name} (${criticality})` }));

export const vendorOptions = ['Dummy Vendor - Managed SOC Partners', 'Dummy Vendor - Office Supplies Inc', 'Dummy Vendor - Payroll Services Co', 'Dummy Vendor - Cloud Hosting Ltd'];

/** Group by options in production order (value = production key). */
export const groupOptions = [
  ['', 'No grouping'], ['linked_asset', 'Affected asset'], ['affected_system', 'Affected system'], ['closed', 'Closed'],
  ['created', 'Created'], ['domain', 'Domain'], ['linked_control', 'Failed control'], ['updated', 'Last updated'],
  ['linked_risk', 'Linked risk'], ['logged', 'Logged'], ['reporting_breached', 'Missed reporting deadline'], ['owner', 'Owner'],
  ['ref', 'Reference'], ['is_reportable', 'Regulator-reportable'], ['reported', 'Reported'], ['reporting_deadline', 'Reporting deadline'],
  ['resolved', 'Resolved'], ['severity', 'Severity'], ['status', 'Status'],
];

/** Export columns (33) in production order. */
export const exportColumns = [
  'Incident ID', 'Title', 'Description', 'Severity', 'Domain', 'Affected system', 'Owner', 'Status', 'Logged at', 'Resolved at',
  'Closed at', 'Detected', 'Contained', 'Recovered', 'Minutes to contain', 'Minutes to recover', 'Is reportable', 'Reporting deadline',
  'Reported at', 'Reporting breached', 'Regulator reference', 'Records affected', 'Downtime (minutes)', 'Estimated cost', 'Lessons learned',
  'Linked risk', 'Linked control', 'Linked asset', 'Linked vendors', 'Likelihood before incident', 'Created by', 'Created at', 'Updated at',
];

const blank = {
  demo: true, description: '', domain: '', affectedSystem: '', owner: '', linkedRisk: null, linkedAsset: null, vendors: [], tags: [],
  resolvedAt: null, closedAt: null, detectedAt: null, containedAt: null, recoveredAt: null, reportedAt: null, regulatorRef: '',
  recordsAffected: null, downtimeMinutes: null, estimatedCost: null, lessonsLearned: '', linkedControl: null, createdBy: 'Demo Admin',
  notes: [],
};

/**
 * Fictional demo incidents. Every value is invented for the prototype; owners are roles, not people.
 * Lifecycle timestamps use fields that exist in production's export (Detected, Contained, Recovered…),
 * whose entry UI was not observable.
 */
export const demoIncidents = [
  { ...blank, id: 108, ref: 'INC-008', title: 'Demo - Ransomware note found on teller workstation', severity: 'CRITICAL', status: 'IN_PROGRESS', domain: 'Endpoint', affectedSystem: 'Branch operations', owner: 'SOC lead (demo)', linkedRisk: 'R-001', linkedAsset: 'AST-2026-0017', vendors: ['Dummy Vendor - Managed SOC Partners'], tags: ['ransomware'], description: 'Demo record. A ransom note appeared on one teller workstation at a demo branch; the device was isolated from the network.', loggedAt: '2026-11-26T08:20:00Z', detectedAt: '2026-11-26T07:55:00Z', containedAt: '2026-11-26T09:10:00Z', updatedAt: '2026-11-27T07:30:00Z' },
  { ...blank, id: 107, ref: 'INC-007', title: 'Demo - Card management API returning other customers’ masked PANs', severity: 'HIGH', status: 'OPEN', domain: 'Application', affectedSystem: 'Card services', owner: 'Application security (demo)', linkedAsset: 'AST-2026-0008', tags: ['data-exposure'], description: 'Demo record. A caching fault served masked card numbers to the wrong session for 40 minutes.', loggedAt: '2026-11-24T15:05:00Z', detectedAt: '2026-11-24T14:40:00Z', updatedAt: '2026-11-25T09:00:00Z', recordsAffected: 212 },
  { ...blank, id: 106, ref: 'INC-006', title: 'Demo - Data centre UPS failover did not trigger', severity: 'HIGH', status: 'RESOLVED', domain: 'Infrastructure', affectedSystem: 'Core Banking', owner: 'IT operations manager (demo)', linkedRisk: 'R-004', linkedAsset: 'AST-2026-0021', loggedAt: '2026-11-12T02:10:00Z', detectedAt: '2026-11-12T01:52:00Z', containedAt: '2026-11-12T02:40:00Z', recoveredAt: '2026-11-12T04:05:00Z', resolvedAt: '2026-11-13T11:00:00Z', reportedAt: '2026-11-15T10:00:00Z', regulatorRef: 'DEMO-REG-0412', downtimeMinutes: 133, updatedAt: '2026-11-15T10:00:00Z', description: 'Demo record. Mains power dipped and the UPS failed to switch over, taking demo core banking offline.' },
  { ...blank, id: 105, ref: 'INC-005', title: 'Demo - Phishing campaign targeting treasury staff', severity: 'MEDIUM', status: 'IN_PROGRESS', domain: 'Email', affectedSystem: 'Mail gateway', owner: 'SOC lead (demo)', linkedAsset: 'AST-2026-0023', tags: ['phishing'], loggedAt: '2026-11-25T11:30:00Z', detectedAt: '2026-11-25T11:02:00Z', updatedAt: '2026-11-26T16:00:00Z', description: 'Demo record. Eleven demo mailboxes received a credential-harvesting link; two users clicked, none entered credentials.' },
  { ...blank, id: 104, ref: 'INC-004', title: 'Demo - Payroll provider reported a breach on their side', severity: 'HIGH', status: 'OPEN', domain: 'Third party', affectedSystem: 'Payroll', owner: 'Vendor risk (demo)', linkedRisk: 'R-002', vendors: ['Dummy Vendor - Payroll Services Co'], loggedAt: '2026-11-18T09:00:00Z', detectedAt: '2026-11-18T08:30:00Z', updatedAt: '2026-11-20T12:00:00Z', description: 'Demo record. The demo payroll vendor notified a compromise of their file-transfer server.' },
  { ...blank, id: 103, ref: 'INC-003', title: 'Demo - Monthly regulatory return submitted late', severity: 'LOW', status: 'CLOSED', domain: 'Compliance', affectedSystem: 'Regulatory reporting', owner: 'Compliance officer (demo)', linkedRisk: 'R-003', loggedAt: '2026-11-03T13:00:00Z', resolvedAt: '2026-11-04T10:00:00Z', closedAt: '2026-11-06T09:00:00Z', updatedAt: '2026-11-06T09:00:00Z', lessonsLearned: 'Demo: add a second preparer to the reporting calendar.', description: 'Demo record. The return went in one day late because the only preparer was on leave.' },
  { ...blank, id: 102, ref: 'INC-002', title: 'Demo - Unauthorised USB device on SWIFT interface server', severity: 'CRITICAL', status: 'RESOLVED', domain: 'Endpoint', affectedSystem: 'Payments', owner: 'SOC lead (demo)', linkedRisk: 'R-001', linkedAsset: 'AST-2026-0009', loggedAt: '2026-11-08T06:45:00Z', detectedAt: '2026-11-08T06:30:00Z', containedAt: '2026-11-08T06:50:00Z', recoveredAt: '2026-11-08T08:00:00Z', resolvedAt: '2026-11-09T15:00:00Z', updatedAt: '2026-11-12T10:00:00Z', description: 'Demo record. Endpoint control flagged a USB storage device; investigation found no data copied. Never reported to the regulator.' },
  { ...blank, id: 101, ref: 'INC-001', title: 'Demo - WAF rule update blocked mobile logins', severity: 'MEDIUM', status: 'CLOSED', domain: 'Network', affectedSystem: 'Mobile Banking', owner: 'Network team (demo)', linkedAsset: 'AST-2026-0015', vendors: ['Dummy Vendor - Cloud Hosting Ltd'], loggedAt: '2026-10-29T19:10:00Z', detectedAt: '2026-10-29T18:58:00Z', containedAt: '2026-10-29T19:25:00Z', recoveredAt: '2026-10-29T19:40:00Z', resolvedAt: '2026-10-29T20:00:00Z', closedAt: '2026-10-31T09:00:00Z', downtimeMinutes: 42, updatedAt: '2026-10-31T09:00:00Z', description: 'Demo record. A rule change rejected the mobile app’s login request header for 42 minutes.' },
].map((i) => ({ ...i, createdAt: i.loggedAt }));
