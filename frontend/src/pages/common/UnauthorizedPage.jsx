import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import ThemeToggle from '../../components/common/ThemeToggle';
import { useAuth } from '../../hooks/useAuth';
import { getHomePathForRole } from '../../utils/roleConfig';

export default function UnauthorizedPage() {
  const { isAuthenticated, role } = useAuth();
  const target = isAuthenticated ? getHomePathForRole(role) : '/login';

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#F7FAFA] px-4 py-12 dark:bg-[#101A20]">
      <div className="fixed top-5 right-5">
        <ThemeToggle />
      </div>

      <Card padding="lg" className="w-full max-w-md text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
          <ShieldAlert className="h-7 w-7" strokeWidth={1.8} />
        </div>
        <h1 className="mt-5 font-display text-2xl font-semibold text-[#222222] dark:text-[#F1F5F9]">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm text-[#71717A] dark:text-[#94A3B8]">
          Your account role does not have permission to view this page.
        </p>
        <div className="mt-6">
          <Link to={target}>
            <Button shape="pill" fullWidth>
              Return to {isAuthenticated ? 'Dashboard' : 'Sign In'}
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
