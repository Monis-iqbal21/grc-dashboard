import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import AppShell from './components/layout/AppShell.jsx';
import Dashboard from './pages/Dashboard/Dashboard.jsx';
import CisoDashboard from './pages/CisoDashboard/CisoDashboard.jsx';
import Policies from './pages/Policies/Policies.jsx';
import PolicyLibrary from './pages/PolicyLibrary/PolicyLibrary.jsx';
import Procedures from './pages/Procedures/Procedures.jsx';
import Tasks from './pages/Tasks/Tasks.jsx';
import Approvals from './pages/Approvals/Approvals.jsx';
import OrgChart from './pages/OrgChart/OrgChart.jsx';
import AccessGovernance from './pages/AccessGovernance/AccessGovernance.jsx';
import OrgStructure from './pages/OrgStructure/OrgStructure.jsx';
import RiskRegister from './pages/Risks/RiskRegister.jsx';
import RiskDetail from './pages/Risks/RiskDetail.jsx';
import Vulnerabilities from './pages/Vulnerabilities/Vulnerabilities.jsx';
import VulnDetail from './pages/Vulnerabilities/VulnDetail.jsx';
import Incidents from './pages/Incidents/Incidents.jsx';
import IncidentDetail from './pages/Incidents/IncidentDetail.jsx';
import Reports from './pages/Reports/Reports.jsx';
import AuditTrail from './pages/AuditTrail/AuditTrail.jsx';
import Teams from './pages/Teams/Teams.jsx';
import Users from './pages/Users/Users.jsx';
import RolesPermissions from './pages/RolesPermissions/RolesPermissions.jsx';
import Settings from './pages/Settings/Settings.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import { allNavigationItems } from './data/navigation.js';

function PageRoutes() {
  const location = useLocation();
  useEffect(() => {
    const page = allNavigationItems.find((item) => item.path === location.pathname || location.pathname.startsWith(`${item.path}/`));
    const pageLabel = page?.label || (location.pathname.startsWith('/procedures') ? 'Procedures' : location.pathname === '/audit' ? 'Audit Trail' : location.pathname === '/admin/teams' ? 'Teams' : location.pathname === '/settings' ? 'Settings' : 'Dashboard');
    document.title = `${pageLabel} | NVector`;
  }, [location.pathname]);
  return <Routes><Route element={<AppShell />}>
    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    {allNavigationItems.map((item) => <Route key={item.path} path={item.path} element={item.path === '/dashboard' ? <Dashboard /> : item.path === '/ciso' ? <CisoDashboard /> : item.path === '/policies' ? <Policies /> : item.path === '/policy-library' ? <PolicyLibrary /> : item.path === '/tasks' ? <Tasks /> : item.path === '/approvals' ? <Approvals /> : item.path === '/org-hierarchy' ? <OrgChart /> : item.path === '/access-governance' ? <AccessGovernance /> : item.path === '/org-structure' ? <OrgStructure /> : item.path === '/risks' ? <RiskRegister /> : item.path === '/vulnerabilities' ? <Vulnerabilities /> : item.path === '/incidents' ? <Incidents /> : item.path === '/reports' ? <Reports /> : item.path === '/audit-trail' ? <AuditTrail /> : item.path === '/teams' ? <Teams /> : item.path === '/users' ? <Users /> : item.path === '/roles-permissions' ? <RolesPermissions /> : <PlaceholderPage title={item.label} />} />)}
    <Route path="/risks/:riskId" element={<RiskDetail />} />
    <Route path="/vulnerabilities/:id" element={<VulnDetail />} />
    <Route path="/incidents/:id" element={<IncidentDetail />} />
    <Route path="/settings" element={<Settings />} />
    <Route path="/audit" element={<AuditTrail />} />
    <Route path="/admin/teams" element={<Navigate to="/teams" replace />} />
    <Route path="/admin/roles" element={<Navigate to="/roles-permissions" replace />} />
    <Route path="/admin/org-chart" element={<Navigate to="/org-hierarchy" replace />} />
    <Route path="/admin/governance" element={<Navigate to="/access-governance" replace />} />
    <Route path="/admin/structure" element={<Navigate to="/org-structure" replace />} />
    <Route path="/procedures/*" element={<Procedures />} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Route></Routes>;
}

export default function App() { return <PageRoutes />; }
