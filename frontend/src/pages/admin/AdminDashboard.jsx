import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  CalendarDays,
  RefreshCw,
  Stethoscope,
  Users,
} from 'lucide-react';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';
import ErrorAlert from '../../components/common/ErrorAlert';
import Button from '../../components/common/Button';
import PageHeader from '../../components/common/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { fetchAdminDashboard } from '../../api/dashboardApi';
import { parseApiError } from '../../utils/errors';
import { formatTodayLabel, getUserDisplayName } from '../../utils/format';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const loadDashboard = useCallback(() => {
    setLoading(true);
    setError('');
    setRefreshTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminDashboard()
      .then((response) => {
        if (active) setData(response?.data || {});
      })
      .catch((err) => {
        if (active) {
          setError(parseApiError(err, 'Failed to load admin dashboard metrics.').message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const quickLinks = [
    {
      title: 'Doctors',
      description: 'Register doctors and review profiles.',
      to: '/admin/doctors',
      icon: Stethoscope,
    },
    {
      title: 'Patients',
      description: 'View active and inactive patient records.',
      to: '/admin/patients',
      icon: Users,
    },
    {
      title: 'Departments',
      description: 'Manage hospital departments and status.',
      to: '/admin/departments',
      icon: Building2,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${getUserDisplayName(user)}`}
        subtitle={`${formatTodayLabel()} · Hospital-wide overview`}
        actions={
          <Button
            variant="outline"
            size="sm"
            leftIcon={RefreshCw}
            onClick={loadDashboard}
            loading={loading}
          >
            Refresh
          </Button>
        }
      />

      {error && <ErrorAlert variant="error" message={error} onRetry={loadDashboard} />}

      {/* KPI Cards matching backend AdminDashboardAPIView */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active Patients"
          value={data?.total_patients}
          icon={Users}
          helper="Registered & active"
          loading={loading}
          tone="mint"
        />
        <StatCard
          label="Active Doctors"
          value={data?.total_doctors}
          icon={Stethoscope}
          helper="Across departments"
          loading={loading}
          tone="mint"
        />
        <StatCard
          label="Total Appointments"
          value={data?.total_appointments}
          icon={CalendarDays}
          helper="All-time bookings"
          loading={loading}
          tone="white"
        />
        <StatCard
          label="Today's Appointments"
          value={data?.today_appointments}
          icon={CalendarCheck2}
          helper="Scheduled for today"
          loading={loading}
          tone="white"
        />
      </section>

      {/* Quick Navigation Cards */}
      <section>
        <h3 className="mb-3 font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
          Management Workspace
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {quickLinks.map(({ title, description, to, icon: Icon }) => (
            <Link key={to} to={to} className="group block">
              <Card className="h-full hover:border-[#4295A1]/60 dark:hover:border-[#80C5CD]/50">
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DBEFED] text-[#4295A1] dark:bg-[#263640] dark:text-[#80C5CD]">
                    <Icon className="h-5 w-5" strokeWidth={1.8} />
                  </div>
                  <ArrowRight
                    className="h-4 w-4 text-[#71717A] transition-transform group-hover:translate-x-0.5 group-hover:text-[#4295A1] dark:text-[#94A3B8] dark:group-hover:text-[#80C5CD]"
                    strokeWidth={1.8}
                  />
                </div>
                <h4 className="mt-4 font-display text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
                  {title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[#71717A] dark:text-[#94A3B8]">
                  {description}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
