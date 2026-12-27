import { ArrowLeft, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { getHomePathForRole } from '../../utils/roleConfig';

export default function ModulePlaceholder({
  title,
  description,
  endpoint,
  icon: Icon = Layers,
}) {
  const { role } = useAuth();

  return (
    <div className="space-y-6">
      <Card padding="lg" className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#CCE5E7] bg-[#DBEFED] text-[#4295A1] dark:border-[#30434D] dark:bg-[#263640] dark:text-[#80C5CD]">
            <Icon className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <div>
            <span className="inline-flex items-center rounded-full border border-[#CCE5E7] bg-[#DBEFED]/60 px-2.5 py-0.5 text-[11px] font-medium text-[#28636C] dark:border-[#30434D] dark:bg-[#263640] dark:text-[#80C5CD]">
              Module ready for implementation
            </span>
            <h2 className="mt-2 font-display text-xl font-semibold text-[#222222] dark:text-[#F1F5F9]">
              {title}
            </h2>
            <p className="mt-1 max-w-xl text-sm text-[#71717A] dark:text-[#94A3B8]">
              {description ||
                'This module route and role-based access guard are configured and ready to be built next.'}
            </p>
            {endpoint && (
              <p className="mt-2 text-xs text-[#71717A] dark:text-[#94A3B8]">
                Backend API:{' '}
                <code className="rounded-md bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-[11px] text-[#222222] dark:bg-[#263640] dark:text-[#80C5CD]">
                  {endpoint}
                </code>
              </p>
            )}
          </div>
        </div>

        <Link to={getHomePathForRole(role)} className="shrink-0">
          <Button variant="outline" size="sm" leftIcon={ArrowLeft}>
            Back to Dashboard
          </Button>
        </Link>
      </Card>
    </div>
  );
}
