import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { BhuSetuProvider, useBhuSetu } from './context/BhuSetuContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ToastContainer } from './components/shared/Primitives';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { CitizenPortalPage } from './pages/CitizenPortalPage';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { DashboardHome } from './pages/app/DashboardHome';
import { GisMapPage } from './pages/app/GisMapPage';
import { LandRecordsPage } from './pages/app/LandRecordsPage';
import { ProjectsPage } from './pages/app/ProjectsPage';
import { ProjectDetailPage } from './pages/app/ProjectDetailPage';
import { VerificationPage } from './pages/app/VerificationPage';
import { CompensationPage } from './pages/app/CompensationPage';
import { DocumentsPage } from './pages/app/DocumentsPage';
import { GrievancesPage } from './pages/app/GrievancesPage';
import { NotificationsPage } from './pages/app/NotificationsPage';
import { ReportsPage } from './pages/app/ReportsPage';
import { UsersPage } from './pages/app/UsersPage';
import { SettingsPage } from './pages/app/SettingsPage';
import { ProfilePage } from './pages/app/ProfilePage';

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
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export const App: React.FC = () => (
  <MotionConfig reducedMotion="user">
    <AuthProvider>
      <BhuSetuProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </BhuSetuProvider>
    </AuthProvider>
  </MotionConfig>
);

export default App;
