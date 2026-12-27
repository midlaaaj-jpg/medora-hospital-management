import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  RefreshCw,
  Users,
} from 'lucide-react';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';
import ErrorAlert from '../../components/common/ErrorAlert';
import Button from '../../components/common/Button';
import PageHeader from '../../components/common/PageHeader';
import AppointmentTable from '../../components/common/AppointmentTable';
import { useAuth } from '../../hooks/useAuth';
import { fetchDoctorDashboard } from '../../api/dashboardApi';
import { parseApiError } from '../../utils/errors';
import { formatTodayLabel, getUserDisplayName } from '../../utils/format';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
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
    fetchDoctorDashboard()
      .then((response) => {
        if (active) setData(response?.data || {});
      })
      .catch((err) => {
        if (active) {
          setError(parseApiError(err, 'Failed to load doctor dashboard.').message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const handleAppointmentClick = (appointment) => {
    navigate(`/doctor/appointments?appointment=${appointment.id}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, Dr. ${getUserDisplayName(user)}`}
        subtitle={`${formatTodayLabel()} · Your clinical schedule overview`}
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

      {/* KPI Cards matching DoctorDashboardAPIView */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Today's Appointments"
          value={data?.today_appointments}
          icon={CalendarCheck2}
          helper="Excluding cancelled"
          loading={loading}
          tone="mint"
        />
        <StatCard
          label="Upcoming Appointments"
          value={data?.upcoming_appointments}
          icon={CalendarClock}
          helper="Pending or confirmed"
          loading={loading}
          tone="mint"
        />
        <StatCard
          label="Total Patients"
          value={data?.total_patients}
          icon={Users}
          helper="Patients with non-cancelled appointments"
          loading={loading}
          tone="white"
        />
      </section>

      {/* Today's Appointment Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] px-5 py-4 dark:border-[#30434D]">
          <div>
            <h3 className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
              Today&apos;s Appointments
            </h3>
            <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
              Active appointments scheduled with you today
            </p>
          </div>
          <Link
            to="/doctor/appointments"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#4295A1] hover:underline dark:text-[#80C5CD]"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <AppointmentTable
          appointments={data?.today_appointment_list || []}
          loading={loading}
          variant="doctor"
          emptyTitle="No appointments today"
          emptyDescription="You have no active appointments scheduled for today."
          onRowClick={handleAppointmentClick}
        />
      </Card>

      {/* Upcoming Appointment Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] px-5 py-4 dark:border-[#30434D]">
          <div>
            <h3 className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]">
              Upcoming Appointments
            </h3>
            <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
              Next 5 pending or confirmed visits
            </p>
          </div>
          <Link
            to="/doctor/appointments"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#4295A1] hover:underline dark:text-[#80C5CD]"
          >
            Manage
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <AppointmentTable
          appointments={data?.upcoming_appointment_list || []}
          loading={loading}
          variant="doctor"
          emptyTitle="No upcoming appointments"
          emptyDescription="Future pending or confirmed appointments will appear here."
          onRowClick={handleAppointmentClick}
        />
      </Card>
    </div>
  );
}
