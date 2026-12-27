import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { FullPageLoader } from '../components/common/LoadingSpinner';
import { getHomePathForRole } from '../utils/roleConfig';

export default function GuestRoute({ children }) {
  const { isAuthenticated, loading, role } = useAuth();

  if (loading) {
    return <FullPageLoader />;
  }

  if (isAuthenticated) {
    return <Navigate to={getHomePathForRole(role)} replace />;
  }

  return children || <Outlet />;
}
