import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { BhuSetuProvider, useBhuSetu } from './context/BhuSetuContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ToastContainer } from './components/shared/Primitives';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { UnauthorizedPage } from './pages/UnauthorizedPage';

// Route-level code splitting for faster initial load
const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const CitizenPortalPage = lazy(() =>
  import('./pages/CitizenPortalPage').then((m) => ({ default: m.CitizenPortalPage }))
);
const DashboardHome = lazy(() =>
  import('./pages/app/DashboardHome').then((m) => ({ default: m.DashboardHome }))
);
const GisMapPage = lazy(() =>
  import('./pages/app/GisMapPage').then((m) => ({ default: m.GisMapPage }))
);
const LandRecordsPage = lazy(() =>
  import('./pages/app/LandRecordsPage').then((m) => ({ default: m.LandRecordsPage }))
);
const ProjectsPage = lazy(() =>
  import('./pages/app/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const ProjectDetailPage = lazy(() =>
  import('./pages/app/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);
const WorkflowTrackingPage = lazy(() =>
  import('./pages/app/WorkflowTrackingPage').then((m) => ({ default: m.WorkflowTrackingPage }))
);
const VerificationPage = lazy(() =>
  import('./pages/app/VerificationPage').then((m) => ({ default: m.VerificationPage }))
);
const CompensationPage = lazy(() =>
  import('./pages/app/CompensationPage').then((m) => ({ default: m.CompensationPage }))
);
const DocumentsPage = lazy(() =>
  import('./pages/app/DocumentsPage').then((m) => ({ default: m.DocumentsPage }))
);
const GrievancesPage = lazy(() =>
  import('./pages/app/GrievancesPage').then((m) => ({ default: m.GrievancesPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/app/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const ReportsPage = lazy(() =>
  import('./pages/app/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const UsersPage = lazy(() =>
  import('./pages/app/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/app/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/app/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const AuditTrailPage = lazy(() =>
  import('./pages/app/AuditTrailPage').then((m) => ({ default: m.AuditTrailPage }))
);
const IntelligencePage = lazy(() =>
  import('./pages/app/IntelligencePage').then((m) => ({ default: m.IntelligencePage }))
);

const RouteLoadingFallback: React.FC = () => (
  <div
    className="min-h-[50vh] w-full flex flex-col items-center justify-center gap-3 px-6 py-16 text-center"
    role="status"
    aria-live="polite"
  >
    <div className="w-7 h-7 rounded-full border-2 border-[#0F6B5C]/25 dark:border-[#2EA68F]/25 border-t-[#0F6B5C] dark:border-t-[#2EA68F] animate-spin" />
    <p className="text-[13px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Loading module…</p>
  </div>
);

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
};

// Keeps BhuSetuContext data-scoping role aligned with the verified AuthContext user role
const AuthRoleSync: React.FC = () => {
  const { user } = useAuth();
  const { role, setRole } = useBhuSetu();
  useEffect(() => {
    if (user && user.role !== role) {
      setRole(user.role, false);
    }
  }, [user, role, setRole]);
  return null;
};

const AppShell: React.FC = () => {
  const { toasts, dismissToast } = useBhuSetu();
  return (
    <>
      <ScrollToTop />
      <AuthRoleSync />
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login/:portalSlug" element={<LoginPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route
            path="/citizen"
            element={
              <ProtectedRoute allowedRoles={['citizen', 'admin', 'state_admin', 'officer']}>
                <CitizenPortalPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardHome />} />
            <Route path="records" element={<LandRecordsPage />} />
            <Route path="map" element={<GisMapPage />} />
            <Route
              path="projects"
              element={
                <ProtectedRoute allowedRoles={['admin', 'state_admin', 'officer', 'agency']}>
                  <ProjectsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="projects/:projectId"
              element={
                <ProtectedRoute allowedRoles={['admin', 'state_admin', 'officer', 'agency']}>
                  <ProjectDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="workflow"
              element={
                <ProtectedRoute allowedRoles={['admin', 'state_admin', 'officer', 'agency']}>
                  <WorkflowTrackingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="verification"
              element={
                <ProtectedRoute allowedRoles={['admin', 'state_admin', 'officer']}>
                  <VerificationPage />
                </ProtectedRoute>
              }
            />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route
              path="compensation"
              element={
                <ProtectedRoute allowedRoles={['admin', 'state_admin', 'officer', 'citizen']}>
                  <CompensationPage />
                </ProtectedRoute>
              }
            />
            <Route path="documents" element={<DocumentsPage />} />
            <Route
              path="grievances"
              element={
                <ProtectedRoute allowedRoles={['admin', 'state_admin', 'officer', 'citizen']}>
                  <GrievancesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="reports"
              element={
                <ProtectedRoute allowedRoles={['admin', 'state_admin', 'officer', 'agency']}>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <UsersPage />
                </ProtectedRoute>
              }
            />
            <Route path="audit" element={<AuditTrailPage />} />
            <Route
              path="intelligence"
              element={
                <ProtectedRoute allowedRoles={['admin', 'state_admin', 'officer', 'agency']}>
                  <IntelligencePage />
                </ProtectedRoute>
              }
            />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export const App: React.FC = () => (
  <MotionConfig reducedMotion="user">
    <ThemeProvider>
      <AuthProvider>
        <BhuSetuProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </BhuSetuProvider>
      </AuthProvider>
    </ThemeProvider>
  </MotionConfig>
);

export default App;
