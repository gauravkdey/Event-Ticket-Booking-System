import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Redirects signed-out visitors to the login page; `admin` also keeps normal users out. */
export function ProtectedRoute({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <p role="status" className="p-10 text-center text-ink-soft">Loading your account…</p>;
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return <>{children}</>;
}
