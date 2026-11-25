/*
 * Risk Register — audited production snapshot (docs/audits/RISKS_PRODUCTION_AUDIT.md, 25 Nov 2026).
 *
 * Only values observed in production are filled in. Anything the audit did not see is `null`
 * and is rendered as "Not recorded" — never guessed. R-001 and R-004 detail pages were opened
 * in the audit; R-002 and R-003 were seen only in the register and Priority Feed.
 */

/** Option lists exactly as offered by the production New/Edit Risk form. */
export const riskCategories = ['Cyber', 'Operational', 'Compliance', 'Strategic', 'Financial', 'Reputational', 'Third party'];
export const riskTreatments = [
  { value: 'Accept', hint: 'Consciously carry the risk within a governance decision.' },
  { value: 'Mitigate', hint: 'Reduce the risk by applying controls and treatment actions.' },
  { value: 'Transfer', hint: null },
  { value: 'Avoid', hint: null },
];
export const riskStatuses = ['Open', 'Reopened', 'Mitigating', 'Accepted', 'Closed'];
export const controlEffectiveness = ['Not assessed', 'Effective', 'Partially effective', 'Ineffective'];
export const riskHandlers = ['Demo Admin · CISO', 'Maizah Kaleem · VIEWER', 'Nimra Khan · VIEWER'];
export const evidenceTypes = ['Policy / Procedure', 'Screenshot', 'Report', 'Log / System Extract', 'Approval / Sign-off', 'Certificate', 'Record / Register', 'Contract / Agreement'];
export const evidenceSensitivity = ['Public', 'Internal', 'Confidential', 'Restricted'];
export const evidenceReviewers = ['Maizah Kaleem', 'Nimra Khan'];

/** The 14 Group by options shown in production, in production order. */
export const groupByOptions = [
  { value: '', label: 'No grouping' },
  { value: 'rating', label: 'Risk rating' },
  { value: 'appetite', label: 'Appetite' },
  { value: 'category', label: 'Category' },
  { value: 'type', label: 'Type' },
  { value: 'assetCriticality', label: 'Linked asset criticality' },
  { value: 'controlEffectiveness', label: 'Control effectiveness' },
  { value: 'owner', label: 'Owner' },
  { value: 'department', label: 'Department' },
  { value: 'businessUnit', label: 'Business unit' },
  { value: 'domain', label: 'Domain' },
  { value: 'status', label: 'Status' },
  { value: 'treatment', label: 'Treatment' },
  { value: 'raisedFromIncident', label: 'Raised from incident' },
];

/** Severity labels seen in production. Only these score → label pairs are verified. */
export const verifiedBands = {
  1: 'Low', // slider mark "1 Low"
  4: 'Low', // R-004
  6: 'Medium', // R-003
  8: 'Medium', // R-002, slider mark "8 Medium"
  9: 'Medium', // New Risk default 3 × 3
  12: 'Medium', // appetite threshold "12 · Medium"
  15: 'High', // R-001, slider mark "15 High"
  20: 'Critical', // slider mark "20 Critical"
};

/** Risk Appetite settings as observed: global and every category at 12, slider range 1–25. */
export const appetiteDefaults = {
  global: 12,
  categories: Object.fromEntries(riskCategories.map((c) => [c, 12])),
};

const blank = {
  handler: null, ownerAccount: null, department: null, businessUnit: null,
  riskType: null, domain: null, source: null, dateIdentified: null,
  asset: null, linkedVendors: null, controlEffectiveness: null, rationale: null,
  mitigationPlan: null, targetLikelihood: null, targetImpact: null, appetiteThreshold: null,
  reviewDate: null, nextReview: null, targetCompletion: null, kri: null, tags: [],
  raisedFromIncident: null, controls: [], incidents: [], evidence: [], comments: [],
};

const NOTE_R001 = 'Recorded in production but inconsistent: two “Created” entries (11 Aug and 3 Nov 2026), and the breach event is dated before the record’s stated creation on 3 Nov 2026. Shown as captured, not corrected.';
const NOTE_R004 = 'Recorded in production but inconsistent: two “Created” entries, and a “Breach detected” event this risk’s own score (4, threshold 12) cannot produce. Shown as captured, not corrected.';

export const auditedRisks = [
  {
    ...blank,
    id: 'R-004', detailAudited: true, productionPath: '/risks/37', title: 'Dummy - Data centre power failure', category: 'Operational', owner: 'Dummy Risk Owner',
    likelihood: 1, impact: 4, status: 'Accepted', treatment: 'Accept',
    description: 'Dummy risk for demonstration. Not a real risk.',
    createdBy: 'Demo Admin', createdAt: '2026-11-03', updatedAt: null,
    history: {
      verified: true, note: NOTE_R004,
      events: [
        { label: 'Created', at: '2026-11-03T03:54:32', by: 'nvector_demo', flag: 'duplicate' },
        { label: 'Breach detected', at: '2026-09-27T21:26:40', by: 'system', flag: 'unsupported' },
        { label: 'Created', at: '2026-08-11T07:42:25', by: 'nvector_demo', flag: 'duplicate' },
      ],
    },
  },
  {
    ...blank,
    id: 'R-003', detailAudited: false, productionPath: null, title: 'Dummy - Regulatory reporting deadline missed', category: 'Compliance', owner: 'Dummy Risk Owner',
    likelihood: 2, impact: 3, status: 'Open', treatment: null,
    description: null, createdBy: null, createdAt: null, updatedAt: null,
    history: { verified: false, events: [] },
  },
  {
    ...blank,
    id: 'R-002', detailAudited: false, productionPath: null, title: 'Dummy - Key supplier insolvency', category: 'Third party', owner: 'Dummy Risk Owner',
    likelihood: 2, impact: 4, status: 'Mitigating', treatment: null,
    description: null, createdBy: null, createdAt: null, updatedAt: null,
    history: { verified: false, events: [] },
  },
  {
    ...blank,
    id: 'R-001', detailAudited: true, productionPath: '/risks/34', title: 'Dummy - Ransomware disrupts core banking', category: 'Cyber', owner: 'Dummy Risk Owner',
    likelihood: 3, impact: 5, status: 'Open', treatment: 'Mitigate',
    description: 'Dummy risk for demonstration. Not a real risk.',
    createdBy: 'Demo Admin', createdAt: '2026-11-03', updatedAt: '2026-11-03T03:54:19',
    history: {
      verified: true, note: NOTE_R001,
      events: [
        { label: 'Created', at: '2026-11-03T03:54:19', by: 'nvector_demo', flag: 'duplicate' },
        { label: 'Breach detected', at: '2026-09-27T21:26:40', by: 'system', flag: 'predates' },
        { label: 'Created', at: '2026-08-11T07:42:22', by: 'nvector_demo', flag: 'duplicate' },
      ],
    },
  },
];

/** Columns the production CSV import requires (from the Import dialog text). */
export const importRequiredColumns = ['title', 'category', 'owner', 'likelihood', 'impact', 'treatment', 'status'];
export const importOptionalColumns = ['description', 'handler', 'department', 'business_unit', 'risk_type', 'domain', 'source', 'review_date', 'tags'];
