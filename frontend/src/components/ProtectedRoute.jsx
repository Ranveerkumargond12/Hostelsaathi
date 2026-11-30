import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath, isAdminUser } from '../utils/authorization';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#E6E6FA] border-t-[#FF4B2B] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const allowed = allowedRoles.length === 0 || (
    allowedRoles.includes(user.role) && (user.role !== 'admin' || isAdminUser(user))
  );
  if (!allowed) {
    return <Navigate to={getDashboardPath(user)} replace />;
  }

  return children;
}
