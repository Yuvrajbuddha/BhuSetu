import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { BhuSetuProvider, useBhuSetu } from './context/BhuSetuContext';
import { ToastContainer } from './components/shared/Primitives';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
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

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
};

const AppShell: React.FC = () => {
  const { toasts, dismissToast } = useBhuSetu();
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/citizen" element={<CitizenPortalPage />} />
        <Route path="/app" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="records" element={<LandRecordsPage />} />
          <Route path="map" element={<GisMapPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:projectId" element={<ProjectDetailPage />} />
          <Route path="verification" element={<VerificationPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="compensation" element={<CompensationPage />} />
          <Route path="documents" element={<DocumentsPage />} />
          <Route path="grievances" element={<GrievancesPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="users" element={<UsersPage />} />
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
    <BhuSetuProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </BhuSetuProvider>
  </MotionConfig>
);

export default App;
