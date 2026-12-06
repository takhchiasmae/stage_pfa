import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';

const ProtectedRoute = ({ allowedRoles = null, requireAdmin = false }) => {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const role = user?.role || 'reader';

  // Si requireAdmin est vrai et que l'utilisateur n'est pas admin -> 403
  if (requireAdmin && role !== 'admin') {
    return <Navigate to="/403" replace />;
  }

  // Si des rôles spécifiques sont requis et que le rôle de l'utilisateur n'en fait pas partie -> 403
  if (allowedRoles && !allowedRoles.includes(role) && role !== 'admin') {
    return <Navigate to="/403" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
