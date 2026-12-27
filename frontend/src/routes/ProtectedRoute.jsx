import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { FullPageLoader } from '../components/common/LoadingSpinner';
import { getHomePathForRole } from '../utils/roleConfig';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, loading, role } = useAuth();
  const location = useLocation();

  // Wait for session verification before rendering protected content or redirecting
  if (loading) {
    return <FullPageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    // Avoid redirect loops if role somehow already matches unauthorized path
    if (location.pathname === '/unauthorized') {
      return null;
    }
    return (
      <Navigate
        to="/unauthorized"
        state={{ homePath: getHomePathForRole(role) }}
        replace
      />
    );
  }

  return children || <Outlet />;
}
