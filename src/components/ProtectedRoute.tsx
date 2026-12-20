import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({
  children,
  requireOnboarding = true,
  requireAdmin = false,
}: {
  children: React.ReactNode;
  requireOnboarding?: boolean;
  requireAdmin?: boolean;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF4DE]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#FFDDDD] border-t-[#B8325D]" />
          <p className="text-sm text-[#6E5A5C]">Loading your space...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  if (requireOnboarding && !user.onboardingComplete && user.role !== 'admin') {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}
