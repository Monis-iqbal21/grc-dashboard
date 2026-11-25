// Approvals prototype data.
// The four requests below mirror the production snapshot recorded in
// docs/audits/APPROVALS_PRODUCTION_AUDIT.md (24 Nov 2026). They are dummy
// records held in local state only; nothing here talks to production.

// All day-based values (overdue, "88d", "expiring 30") are calculated against
// this date so the prototype keeps matching the audited snapshot.
export const APPROVALS_TODAY = '2026-11-24';

export const currentApprovalUser = { id: 'u:demo-admin', name: 'Demo Admin' };

export const approvalStatuses = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'expired', label: 'Expired' },
  { value: 'draft', label: 'Draft' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const subjectTypes = [
  { value: 'policy', label: 'Policy', module: { label: 'Policies', path: '/policies' } },
  { value: 'risk', label: 'Risk', module: { label: 'Risk Register', path: '/risks' } },
  { value: 'exception', label: 'Exception', module: { label: 'Exceptions', path: '/exceptions' } },
  { value: 'vendor', label: 'Vendor', module: { label: 'Vendors', path: '/vendors' } },
  { value: 'control', label: 'Control', module: { label: 'Controls Library', path: '/controls' } },
  { value: 'procedure', label: 'Procedure', module: { label: 'Procedures', path: '/procedures' } },
  { value: 'finding', label: 'Finding', module: { label: 'CAPA & Findings', path: '/capa-findings' } },
];

// Policy records were listed in the production subject picker. The four risk
// references were visible, but their names were truncated there, so they are
// completed here for the demo. All other types are clearly synthetic.
export const approvalSubjects = {
  policy: [
    { id: 'pol-003', ref: 'POL-003', label: 'Access Control Policy' },
    { id: 'pol-001', ref: 'POL-001', label: 'Asset Management Policy' },
    { id: 'pol-004', ref: 'POL-004', label: 'Asset Management Policy v2' },
    { id: 'pol-002', ref: 'POL-002', label: 'Audit Control Policy' },
  ],
  risk: [
    { id: 'r-001', ref: 'R-001', label: 'Dummy - Ransomware disruption' },
    { id: 'r-002', ref: 'R-002', label: 'Dummy - Key supplier insolvency' },
    { id: 'r-003', ref: 'R-003', label: 'Dummy - Regulatory reporting breach' },
    { id: 'r-004', ref: 'R-004', label: 'Dummy - Data centre power outage' },
  ],
  exception: [
    { id: 'exc-demo-1', ref: 'EXC-901', label: 'Demo - Legacy VPN without MFA', demo: true },
    { id: 'exc-demo-2', ref: 'EXC-902', label: 'Demo - Extended patch window for core banking', demo: true },
  ],
  vendor: [
    { id: 'ven-demo-1', ref: 'VEN-901', label: 'Demo - Cloud backup provider', demo: true },
    { id: 'ven-demo-2', ref: 'VEN-902', label: 'Demo - Payroll outsourcing partner', demo: true },
  ],
  control: [
    { id: 'ctl-demo-1', ref: 'CTL-901', label: 'Demo - Quarterly access review', demo: true },
    { id: 'ctl-demo-2', ref: 'CTL-902', label: 'Demo - Encryption of data at rest', demo: true },
  ],
  procedure: [
    { id: 'prc-demo-1', ref: 'PRC-901', label: 'Demo - Incident escalation runbook', demo: true },
  ],
  finding: [
    { id: 'fnd-demo-1', ref: 'FND-901', label: 'Demo - Stale privileged accounts', demo: true },
    { id: 'fnd-demo-2', ref: 'FND-902', label: 'Demo - Missing DR test evidence', demo: true },
  ],
};

// Assignee options exactly as offered by the production form. The requester
// is filtered out of the people list (segregation of duties).
export const assigneeRoles = [
  { value: 'r:approver', name: 'Approver' },
  { value: 'r:ciso', name: 'CISO / Executive' },
  { value: 'r:compliance-manager', name: 'Compliance Manager' },
  { value: 'r:organisation-owner', name: 'Organisation Owner' },
];

export const assigneePeople = [
  { value: 'u:13', name: 'Maizah Kaleem' },
  { value: 'u:12', name: 'Nimra Khan' },
  { value: currentApprovalUser.id, name: currentApprovalUser.name },
];

export const validityOptions = [
  { value: 90, label: '3 months' },
  { value: 180, label: '6 months' },
  { value: 365, label: '12 months' },
  { value: 0, label: 'No expiry' },
];

const person = (id, name) => ({ kind: 'person', id, name });
const role = (id, name) => ({ kind: 'role', id, name });

export const initialApprovals = [
  {
    id: 'apr-004',
    ref: 'APR-004',
    title: 'rerweer',
    description: '',
    subject: { type: 'policy', ref: 'POL-004', label: 'Asset Management Policy v2' },
    createdBy: 'Demo Admin',
    createdAt: '2026-11-22T22:41:00',
    updatedAt: '2026-11-22T22:59:58',
    status: 'approved',
    routingOrder: 'sequential',
    quorum: 'all',
    validityDays: 90,
    validFrom: '2026-11-22',
    validUntil: '2027-02-20',
    dueDate: '2026-11-19',
    steps: [
      { id: 'apr-004-1', role: 'reviewer', assignee: person('u:12', 'Nimra Khan'), decision: 'approved', decidedBy: 'Nimra Khan', decidedAt: '2026-11-22T22:59:39', signature: 'r', comment: 'r' },
      { id: 'apr-004-2', role: 'approver', assignee: person('u:13', 'Maizah Kaleem'), decision: 'approved', decidedBy: 'Maizah Kaleem', decidedAt: '2026-11-22T22:59:58', signature: 'r', comment: 'r' },
    ],
  },
  {
    id: 'apr-003',
    ref: 'APR-003',
    title: 'Asset Managament policy approval v4',
    description: 'gfdgf',
    subject: { type: 'policy', ref: 'POL-004', label: 'Asset Management Policy v2' },
    createdBy: 'Demo Admin',
    createdAt: '2026-11-22T22:47:00',
    updatedAt: '2026-11-22T22:47:00',
    status: 'pending',
    routingOrder: 'sequential',
    quorum: 'all',
    validityDays: 90,
    validFrom: '',
    validUntil: '',
    dueDate: '2026-11-23',
    steps: [
      { id: 'apr-003-1', role: 'approver', assignee: person('u:13', 'Maizah Kaleem'), decision: 'pending' },
      { id: 'apr-003-2', role: 'reviewer', assignee: person('u:12', 'Nimra Khan'), decision: 'pending' },
    ],
  },
  {
    id: 'apr-002',
    ref: 'APR-002',
    title: 'Asset Managament policy approval v3',
    description: '',
    subject: { type: 'policy', ref: 'POL-002', label: 'Audit Control Policy' },
    createdBy: 'Demo Admin',
    createdAt: '2026-11-22T22:20:00',
    updatedAt: '2026-11-22T22:30:26',
    status: 'approved',
    routingOrder: 'sequential',
    quorum: 'any',
    validityDays: 90,
    validFrom: '2026-11-22',
    validUntil: '2027-02-20',
    dueDate: '',
    steps: [
      { id: 'apr-002-1', role: 'approver', assignee: person('u:12', 'Nimra Khan'), decision: 'approved', decidedBy: 'Nimra Khan', decidedAt: '2026-11-22T22:28:17', signature: 'nimra khan', comment: 'i approved' },
      { id: 'apr-002-2', role: 'reviewer', assignee: person('u:13', 'Maizah Kaleem'), decision: 'approved', decidedBy: 'Maizah Kaleem', decidedAt: '2026-11-22T22:30:26', signature: 'Maizah Kaleem', comment: 'i reviewed this doc' },
    ],
  },
  {
    id: 'apr-001',
    ref: 'APR-001',
    title: 'Asset Managament policy approval v2',
    description: 'changes according to new company sturcture',
    subject: { type: 'policy', ref: 'POL-004', label: 'Asset Management Policy v2' },
    createdBy: 'Demo Admin',
    createdAt: '2026-11-15T21:30:00',
    updatedAt: '2026-11-15T22:44:40',
    status: 'approved',
    routingOrder: 'sequential',
    quorum: 'all',
    validityDays: 180,
    validFrom: '2026-11-15',
    validUntil: '2027-05-14',
    dueDate: '2026-11-16',
    steps: [
      { id: 'apr-001-1', role: 'approver', assignee: role('r:compliance-manager', 'Compliance Manager'), decision: 'approved', decidedBy: 'Nimra Khan', decidedAs: 'Compliance Manager', decidedAt: '2026-11-15T22:44:40', signature: 'Nimra Khan', comment: 'I approved this policy till next 3 months' },
      { id: 'apr-001-2', role: 'reviewer', assignee: person(currentApprovalUser.id, currentApprovalUser.name), decision: 'pending' },
    ],
  },
];

export const approvalSearchFields = [
  { key: 'approver', label: 'Approver', type: 'text', display: 'text' },
  { key: 'created', label: 'Created', type: 'date', display: 'datetime' },
  { key: 'created_by', label: 'Raised by', type: 'text', display: 'text' },
  { key: 'decision', label: 'Step decision', type: 'enum', display: 'pending, approved, rejected', values: ['pending', 'approved', 'rejected'] },
  { key: 'description', label: 'Description', type: 'text', display: 'text' },
  { key: 'due_date', label: 'Due', type: 'date', display: 'date' },
  { key: 'ref', label: 'Reference', type: 'ref', display: 'ref' },
  { key: 'signed', label: 'Signed', type: 'date', display: 'datetime' },
  { key: 'status', label: 'Status', type: 'enum', display: 'draft, pending, approved, rejected…', values: ['draft', 'pending', 'approved', 'rejected', 'expired', 'cancelled'] },
  { key: 'step_role', label: 'Step role', type: 'enum', display: 'approver, reviewer', values: ['approver', 'reviewer'] },
  { key: 'subject_ref', label: 'Subject reference', type: 'ref', display: 'ref' },
  { key: 'subject_type', label: 'Subject type', type: 'enum', display: 'text', values: ['policy', 'risk', 'exception', 'vendor', 'control', 'procedure', 'finding'] },
  { key: 'title', label: 'Title', type: 'text', display: 'text' },
  { key: 'updated', label: 'Last updated', type: 'date', display: 'datetime' },
  { key: 'valid_from', label: 'Valid from', type: 'date', display: 'date' },
  { key: 'valid_until', label: 'Valid until', type: 'date', display: 'date' },
  { key: 'validity', label: 'Days until expiry', type: 'number', display: 'number' },
  { key: 'validity_days', label: 'Validity (days)', type: 'number', display: 'number' },
];

// Help dialog content, worded as in production.
export const approvalSearchHelp = {
  examples: ['status = "pending" and due_date overdue', 'subject_type = "policy"', 'valid_until expiring 30'],
  symbols: [
    [':', 'contains (partial text)', 'owner : "khan"'],
    ['=', 'equals exactly', 'status = "OPEN"'],
    ['!=', 'is not', 'status != "CLOSED"'],
    ['in ( … )', 'is any of these (an OR)', 'severity in ("CRITICAL", "HIGH")'],
    ['> >= < <=', 'greater / less than', 'impact >= 4'],
    ['between a..b', 'in a range', 'impact between 3..5'],
    ['has', 'list contains', 'tags has "PCI"'],
    ['is empty / is set', 'blank / not blank', 'review_date is empty'],
  ],
  dates: [
    ['overdue', 'A due or review date already in the past'],
    ['today / yesterday', 'Dated today / yesterday'],
    ['last 30d / last 3m', 'Within the last 30 days / 3 months'],
    ['next 7d', 'Coming up in the next 7 days'],
    ['this_week / this_month / this_quarter / this_year', 'In the current period'],
    ['expiring 30', 'Expiring within the next 30 days'],
  ],
  combining: [
    ['category = "cyber" and status = "OPEN"', 'Both must be true'],
    ['severity = "CRITICAL" or severity = "HIGH"', 'Either one'],
    ['not status = "CLOSED"', 'Everything except closed'],
    ['(status = "OPEN" or status = "MITIGATING") and impact >= 4', "Brackets group the 'or'"],
  ],
};

export const approvalExportColumns = [
  { key: 'ref', label: 'Ref', required: true },
  { key: 'title', label: 'Title' },
  { key: 'status', label: 'Status' },
  { key: 'subject_type', label: 'Subject type' },
  { key: 'subject_ref', label: 'Subject ref' },
  { key: 'due_date', label: 'Due date' },
  { key: 'waiting_on', label: 'Waiting on' },
  { key: 'approval_chain', label: 'Approval chain', hint: 'Every step in order, with what each approver decided.' },
  { key: 'valid_from', label: 'Valid from' },
  { key: 'valid_until', label: 'Valid until' },
  { key: 'validity_days', label: 'Validity days' },
  { key: 'description', label: 'Description' },
  { key: 'created_by', label: 'Created by' },
  { key: 'created_at', label: 'Created at' },
  { key: 'updated_at', label: 'Updated at' },
];
