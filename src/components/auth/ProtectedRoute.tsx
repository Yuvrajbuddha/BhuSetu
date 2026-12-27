import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { UserRole } from '../../types/bhusetu';
import { useAuth } from '../../context/AuthContext';
import { UnauthorizedPage } from '../../pages/UnauthorizedPage';

export const ProtectedRoute: React.FC<{
  allowedRoles?: UserRole[];
  requiredPermission?: string;
  children: React.ReactNode;
}> = ({ allowedRoles, requiredPermission, children }) => {
  const { isAuthenticated, user, hasPermission } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <UnauthorizedPage attemptedPath={location.pathname} allowedRoles={allowedRoles} />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <UnauthorizedPage attemptedPath={location.pathname} allowedRoles={allowedRoles} />;
  }

  return <>{children}</>;
};
