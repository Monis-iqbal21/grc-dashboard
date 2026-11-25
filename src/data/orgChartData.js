// Organisation Hierarchy prototype data (local only).
//
// Two datasets:
//  • "snapshot" mirrors the production audit (docs/audits/ORG_CHART_PRODUCTION_AUDIT.md,
//    25 Nov 2026): 34 Position boxes, 5 levels, 1 root, 0 vacant, no codes,
//    locations or emails, and job titles only on the 18 bottom-level boxes.
//    Every holder is a typed name with no platform account, as observed.
//  • "demo" is clearly synthetic. It exists only to demonstrate the other box
//    types, vacant and archived boxes, linked teams and account holders.

export const boxTypes = [
  { value: 'unit', label: 'Unit', plural: 'Units' },
  { value: 'division', label: 'Division', plural: 'Divisions' },
  { value: 'department', label: 'Department', plural: 'Departments' },
  { value: 'team', label: 'Team', plural: 'Teams' },
  { value: 'position', label: 'Position', plural: 'Positions' },
];

// Active platform users offered by the production "Held by" field.
export const platformUsers = [
  { id: 'u12', name: 'Nimra Khan' },
  { id: 'u13', name: 'Maizah Kaleem' },
  { id: 'u2', name: 'Demo Admin' },
];

// Teams offered by the production "Linked team" field.
export const orgTeams = [
  { id: 't-grc', name: 'GRC Core' },
  { id: 't-infra', name: 'Infrastructure' },
  { id: 't-secops', name: 'Security Operations' },
  { id: 't-tprm', name: 'Third-Party Risk' },
];

const blank = { code: '', location: '', email: '', description: '', teamId: '', holderUserId: '', archived: false };

/** Builds flat records from a compact nested outline. */
function flatten(outline, prefix) {
  const records = [];
  let counter = 0;
  const walk = (items, parentId) => {
    items.forEach(([fields, children = []]) => {
      counter += 1;
      const id = `${prefix}-${String(counter).padStart(2, '0')}`;
      records.push({ ...blank, kind: 'position', ...fields, id, parentId });
      walk(children, id);
    });
  };
  walk(outline, null);
  return records;
}

// Position boxes in production use the person's name as the box name and as
// the typed holder name; the title lives in the description.
const p = (name, description = '') => ({ name, holderName: name, description });

const snapshotOutline = [
  [p('Sarah Ahmed'), [
    [p('Adnan Qureshi'), [
      [p('Rehan Malik'), [
        [p('Kashif Iqbal'), [
          [p('Nida Aslam', 'Branch Operations Officer')],
          [p('Rabia Yousuf', 'Trade Finance Officer')],
          [p('Waleed Khan', 'Settlements Officer')],
        ]],
      ]],
    ]],
    [p('Layla Hassan'), [
      [p('Nadia Iqbal'), [
        [p('Hana Saeed'), [
          [p('Kamran Aziz', 'Threat Analyst')],
          [p('Usman Khan', 'Vulnerability Analyst')],
        ]],
        [p('Tariq Mahmood'), [
          [p('Ali Hassan', 'SOC Analyst')],
          [p('Ayesha Noor', 'Incident Responder')],
          [p('Zeeshan Ali', 'SOC Analyst')],
        ]],
      ]],
    ]],
    [p('Omar Farouk'), [
      [p('Yusuf Khan'), [
        [p('Aisha Malik'), [
          [p('Hamza Sheikh', 'IT Auditor')],
          [p('Sana Iqbal', 'Compliance Officer')],
          [p('Zainab Ali', 'Compliance Analyst')],
        ]],
        [p('Bilal Raza'), [
          [p('Ahmed Raza', 'Operational Risk Analyst')],
          [p('Fatima Noor', 'Risk Analyst')],
          [p('Mariam Shah', 'Credit Risk Analyst')],
        ]],
      ]],
    ]],
    [p('Zara Sheikh'), [
      [p('Faisal Ahmed'), [
        [p('Maria Yusuf'), [
          [p('Bilal Ahmed', 'Application Support Engineer')],
          [p('Hina Malik', 'Database Administrator')],
        ]],
        [p('Usman Tariq'), [
          [p('Ali Raza', 'Systems Administrator')],
          [p('Sadia Khan', 'Network Engineer')],
        ]],
      ]],
    ]],
  ]],
];

// Synthetic demonstration structure. Every name here is invented.
const box = (kind, name, extra = {}) => ({ kind, name, holderName: '', ...extra });
const demoOutline = [
  [box('unit', 'Demo Bank — Head Office', { code: 'HQ', location: 'Karachi HQ', holderUserId: 'u2', description: 'Synthetic example organisation for the prototype.' }), [
    [box('division', 'Technology & Security', { code: 'TECH', location: 'Karachi HQ', holderName: 'Demo Director (Tech)' }), [
      [box('department', 'Information Security', { code: 'INFOSEC', holderUserId: 'u12', email: 'infosec@demo.invalid', description: 'Owns the security programme and control testing.' }), [
        [box('team', 'Security Operations', { code: 'SOC', teamId: 't-secops', location: 'Lahore Ops Centre', holderName: 'Demo SOC Lead' }), [
          [box('position', 'SOC Analyst (Tier 1)', { holderName: 'Demo Analyst A', description: 'Monitors alerts and triages incidents.' })],
          [box('position', 'SOC Analyst (Tier 2)', { description: 'Open requisition.' })],
          [box('position', 'Threat Hunter', { holderName: 'Demo Analyst B' })],
        ]],
        [box('team', 'GRC Core', { code: 'GRC', teamId: 't-grc', holderUserId: 'u13' }), [
          [box('position', 'Policy Manager', { holderName: 'Demo Policy Lead' })],
          [box('position', 'Control Tester', {})],
        ]],
      ]],
      [box('department', 'IT Infrastructure', { code: 'INFRA', location: 'Karachi HQ', holderName: 'Demo Infra Head' }), [
        [box('team', 'Infrastructure', { code: 'NET', teamId: 't-infra', holderName: 'Demo Network Lead' }), [
          [box('position', 'Network Engineer', { holderName: 'Demo Engineer A' })],
          [box('position', 'Systems Administrator', { holderName: 'Demo Engineer B' })],
        ]],
        [box('team', 'Legacy Mainframe Support', { code: 'MF', archived: true, holderName: 'Demo Former Lead', description: 'Retired after the 2026 core migration.' })],
      ]],
    ]],
    [box('division', 'Risk & Compliance', { code: 'RISK', holderName: 'Demo Chief Risk Officer' }), [
      [box('department', 'Third-Party Risk', { code: 'TPRM', location: 'Islamabad', holderName: 'Demo TPRM Head' }), [
        [box('team', 'Third-Party Risk', { teamId: 't-tprm', holderName: 'Demo Vendor Lead' }), [
          [box('position', 'Vendor Risk Analyst', { holderName: 'Demo Analyst C' })],
          [box('position', 'Vendor Risk Analyst', {})],
        ]],
      ]],
      [box('department', 'Compliance', { code: 'COMP', holderName: 'Demo Compliance Head' }), [
        [box('position', 'Regulatory Reporting Lead', { holderName: 'Demo Analyst D' })],
        [box('position', 'Compliance Officer', {})],
      ]],
    ]],
  ]],
];

export const orgDatasets = {
  snapshot: {
    label: 'Audited snapshot',
    note: 'Mirrors the 34 boxes observed in production on 25 Nov 2026.',
    records: flatten(snapshotOutline, 'box'),
  },
  demo: {
    label: 'Extended demo',
    note: 'Synthetic structure that shows every box type, vacant and archived boxes, and linked teams.',
    records: flatten(demoOutline, 'demo'),
  },
};
