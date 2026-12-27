import { Suspense, useState } from 'react';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Navbar from '../components/layout/Navbar';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { useAuth } from '../hooks/useAuth';
import { ROLE_NAV_ITEMS } from '../utils/roleConfig';

function resolvePageTitle(pathname, role) {
  const items = ROLE_NAV_ITEMS[role] || [];
  const exact = items.find((item) => item.to === pathname);
  if (exact) return exact.label;
  const matched = items.find(
    (item) => !item.end && pathname.startsWith(item.to)
  );
  return matched?.label || 'Dashboard';
}

export default function DashboardLayout() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const pageTitle = resolvePageTitle(location.pathname, role);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setConfirmLogoutOpen(false);
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F7FAFA] dark:bg-[#101A20]">
      <Sidebar
        role={role}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={() => setConfirmLogoutOpen(true)}
        loggingOut={loggingOut}
      />

      <div className="flex min-h-screen flex-col lg:pl-[256px]">
        <Navbar
          user={user}
          pageTitle={pageTitle}
          onMenuClick={() => setSidebarOpen(true)}
          onLogout={() => setConfirmLogoutOpen(true)}
          loggingOut={loggingOut}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1280px]">
            <Suspense fallback={<div className="flex justify-center py-16"><LoadingSpinner label="Loading page..." /></div>}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      <ConfirmDialog
        open={confirmLogoutOpen}
        title="Sign out of Medora?"
        description="You will need to sign in again with your username and password to access your workspace."
        confirmLabel={loggingOut ? 'Signing out...' : 'Sign Out'}
        cancelLabel="Stay Signed In"
        variant="primary"
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setConfirmLogoutOpen(false)}
      />
    </div>
  );
}
